/* Playing with the box's infinity: it hangs from the hand that holds it, flies when let go, bounces on the
   floor, the box's edges and the arm, then slides back to its place. All in the plane it stands in (z = 0). */
import * as THREE from "three";

import { TOSS } from "../config.ts";
import { clamp, damp } from "../math.ts";

type Bounds = { left: number; right: number; top: number };
type Contact = { normal: THREE.Vector2; depth: number; moving: THREE.Vector2 };
type Phase = "home" | "held" | "loose" | "back";

const cross = (a: THREE.Vector2, b: THREE.Vector2) => a.x * b.y - a.y * b.x;
const STILL = new THREE.Vector2();
const UPRIGHT = new THREE.Quaternion();
const FACING = new THREE.Vector3(0, 0, 1);

/* `size` is the infinity's, `home` where its crossing stands. `onHome` is called once it has slid back. */
export function createToss(group: THREE.Object3D, home: THREE.Vector3, size: { width: number; height: number }, onHome: () => void = () => {}) {
    const radius = size.height / 2; // of its two loops, `reach` from the crossing
    const reach = size.width / 2 - radius;
    const inertia = TOSS.inertia * size.width ** 2; // for a mass of 1
    const at = new THREE.Vector2();
    const speed = new THREE.Vector2();
    const hand = new THREE.Vector2();
    const handGoal = new THREE.Vector2();
    const handSpeed = new THREE.Vector2();
    const handPull = new THREE.Vector2(); // its acceleration, smoothed
    const gripped = new THREE.Vector2(); // from the hand to the crossing, unturned
    const tilt = new THREE.Quaternion(); // out of the plane, as it left the jaws
    let depth = 0;
    let angle = 0;
    let spin = 0;
    let phase: Phase = "home";
    let quiet = 0; // seconds it has barely moved
    let time = 0; // seconds loose
    let next: (() => void) | null = null;
    let armBefore: THREE.Vector2[] = [];
    let inJaws = false; // still between the jaws it flew out of, which don't push it

    const loops = () => [-1, 1].map((side) => new THREE.Vector2(side * reach, 0).rotateAround(STILL, angle));

    const place = () => {
        group.position.set(at.x, at.y, home.z + depth);
        group.quaternion.setFromAxisAngle(FACING, angle).multiply(tilt);
    };
    const start = (to: Phase) => {
        if (phase === "home") {
            at.set(home.x, home.y);
            speed.set(0, 0);
            tilt.identity();
            angle = spin = depth = 0;
        }
        phase = to;
        quiet = time = 0;
        inJaws = false;
    };
    const settle = () => {
        phase = "home";
        group.position.copy(home);
        group.quaternion.identity();
    };

    const armContacts = (loop: THREE.Vector2, arm: THREE.Vector2[], armSpeeds = arm.map(() => STILL)) => {
        const found: Contact[] = [];
        for (let i = 1; i < arm.length; i++) {
            const along = arm[i].clone().sub(arm[i - 1]);
            const share = clamp(loop.clone().sub(arm[i - 1]).dot(along) / Math.max(along.lengthSq(), 1e-9), 0, 1);
            const away = loop.clone().sub(arm[i - 1]).addScaledVector(along, -share);
            found.push({
                depth: Math.min(radius + TOSS.armRadius - away.length(), TOSS.armPush),
                normal: away.lengthSq() > 1e-12 ? away.normalize() : new THREE.Vector2(0, 1),
                moving: armSpeeds[i - 1].clone().lerp(armSpeeds[i], share),
            });
        }
        return found.filter((contact) => contact.depth > 0);
    };
    /* What a loop centred at `loop` runs into. */
    const contacts = (loop: THREE.Vector2, bounds: Bounds, arm: THREE.Vector2[], armSpeeds?: THREE.Vector2[]) => {
        const edges: Contact[] = [
            { normal: new THREE.Vector2(0, 1), depth: radius - loop.y, moving: STILL },
            { normal: new THREE.Vector2(0, -1), depth: loop.y + radius - bounds.top, moving: STILL },
            { normal: new THREE.Vector2(1, 0), depth: bounds.left + radius - loop.x, moving: STILL },
            { normal: new THREE.Vector2(-1, 0), depth: loop.x + radius - bounds.right, moving: STILL },
        ];
        return [...edges.filter((contact) => contact.depth > 0), ...armContacts(loop, arm, armSpeeds)];
    };

    const bounce = (bounds: Bounds, arm: THREE.Vector2[], armSpeeds: THREE.Vector2[]) => {
        for (const loop of loops()) {
            for (const { normal, depth: into, moving } of contacts(loop.clone().add(at), bounds, arm, armSpeeds)) {
                at.addScaledVector(normal, into);
                const lever = loop.clone().addScaledVector(normal, -radius);
                const slip = new THREE.Vector2(-lever.y, lever.x).multiplyScalar(spin).add(speed).sub(moving);
                const closing = -slip.dot(normal);
                if (closing <= 0) continue;
                const push = (direction: THREE.Vector2, impulse: number) => {
                    speed.addScaledVector(direction, impulse);
                    spin += cross(lever, direction) * impulse / inertia;
                };
                const ease = (direction: THREE.Vector2) => 1 + cross(lever, direction) ** 2 / inertia;
                const hit = (1 + (closing > TOSS.softly ? TOSS.bounce : 0)) * closing / ease(normal);
                const side = new THREE.Vector2(-normal.y, normal.x);
                push(normal, hit);
                push(side, clamp(-slip.dot(side) / ease(side), -TOSS.friction * hit, TOSS.friction * hit));
            }
        }
        speed.clampLength(0, TOSS.maxSpeed);
        spin = clamp(spin, -TOSS.maxSpin, TOSS.maxSpin);
    };

    /* Hangs from the hand like a pendulum, and can't be pushed through anything. */
    const hang = (dt: number, bounds: Bounds, arm: THREE.Vector2[]) => {
        const before = hand.clone();
        const turned = angle;
        const goal = new THREE.Vector2(clamp(handGoal.x, bounds.left, bounds.right), clamp(handGoal.y, 0, bounds.top));
        hand.add(goal.sub(hand).multiplyScalar(1 - Math.exp(-TOSS.follow * dt)).clampLength(0, TOSS.maxSpeed * dt));
        const lever = gripped.clone().rotateAround(STILL, angle);
        const weight = new THREE.Vector2(0, -TOSS.gravity).sub(handPull);
        const pivoted = inertia + lever.lengthSq();
        spin = (spin + cross(lever, weight) / pivoted * dt) * Math.exp(-TOSS.swingDrag * dt);
        angle += spin * dt;
        const follow = () => at.copy(gripped).rotateAround(STILL, angle).add(hand);
        const from = at.clone();
        follow();
        for (let i = 0; i < 4; i++) {
            for (const side of [0, 1]) {
                const loop = loops()[side].add(at);
                for (const { normal, depth: into } of contacts(loop, bounds, arm)) {
                    const turn = cross(loop.clone().addScaledVector(normal, -radius).sub(hand), normal);
                    const push = into / (turn ** 2 / pivoted + TOSS.give);
                    hand.addScaledVector(normal, push * TOSS.give);
                    angle += push * turn / pivoted;
                    follow();
                }
            }
        }
        spin = clamp((angle - turned) / dt, -TOSS.maxSpin, TOSS.maxSpin);
        const moved = hand.clone().sub(before).divideScalar(dt);
        handPull.lerp(moved.clone().sub(handSpeed).divideScalar(dt).clampLength(0, TOSS.maxPull), 1 - Math.exp(-60 * dt));
        handSpeed.copy(moved);
        speed.lerp(at.clone().sub(from).divideScalar(dt), 1 - Math.exp(-30 * dt));
    };

    return {
        /* Away from its place, or in hand. */
        get busy() {
            return phase !== "home";
        },
        get held() {
            return phase === "held";
        },

        /* In hand, by its point at `x`, `y`. */
        take(x: number, y: number) {
            start("held");
            next = null;
            tilt.identity();
            depth = 0;
            hand.set(x, y);
            handGoal.copy(hand);
            handSpeed.set(0, 0);
            handPull.set(0, 0);
            gripped.copy(at).sub(hand).rotateAround(STILL, -angle);
        },
        drag(x: number, y: number) {
            handGoal.set(x, y);
        },
        release() {
            if (phase !== "held") return;
            speed.clampLength(0, TOSS.maxSpeed);
            start("loose");
        },

        /* Out of the arm's jaws, from where it is. */
        launch(position: THREE.Vector3, turned: THREE.Quaternion, velocity: THREE.Vector3) {
            start("loose");
            at.set(position.x, position.y);
            depth = position.z - home.z;
            tilt.copy(turned);
            speed.set(velocity.x, velocity.y).clampLength(0, TOSS.maxSpeed);
            spin = -speed.x * TOSS.launchSpin;
            inJaws = true;
            place();
        },

        /* Knocked off its place if the arm, moved by hand, runs into it. */
        nudge(arm: THREE.Vector2[]) {
            if (phase !== "home") return;
            if ([-reach, reach].some((x) => armContacts(new THREE.Vector2(home.x + x, home.y), arm).length)) start("loose");
        },

        /* Slides back now, then calls `then`. */
        back(then: () => void) {
            next = then;
            phase = "back";
        },
        /* At its place at once: no one sees it. */
        cancel() {
            next = null;
            if (phase !== "home") settle();
        },

        /* `arm` runs along the arm's joints, base to jaws. Returns true while it moves. */
        step(dt: number, bounds: Bounds, arm: THREE.Vector2[]) {
            const armSpeeds = arm.map((point, i) => (armBefore[i] ? point.clone().sub(armBefore[i]).divideScalar(dt).clampLength(0, TOSS.maxSpeed) : STILL));
            armBefore = arm.map((point) => point.clone());
            if (phase === "home") return false;
            const steps = Math.ceil(dt * 240);
            if (phase === "held") for (let i = 0; i < steps; i++) hang(dt / steps, bounds, arm);
            else if (phase === "loose") {
                if (inJaws) inJaws = loops().some((loop) => armContacts(loop.add(at), arm).length > 0);
                const solid = inJaws ? [] : arm;
                for (let i = 0; i < steps; i++) {
                    speed.y -= TOSS.gravity * dt / steps;
                    at.addScaledVector(speed, dt / steps);
                    angle += spin * dt / steps;
                    bounce(bounds, solid, armSpeeds);
                }
                depth = damp(depth, 0, 6, dt);
                tilt.slerp(UPRIGHT, 1 - Math.exp(-6 * dt));
                time += dt;
                quiet = speed.length() < 0.06 && Math.abs(spin) < 1 ? quiet + dt : 0;
                if (quiet > TOSS.rest || time > TOSS.longest) phase = "back";
            } else {
                // Half a turn looks the same, so it goes to the nearest upright.
                const upright = Math.round(angle / Math.PI) * Math.PI;
                at.set(damp(at.x, home.x, TOSS.back, dt), damp(at.y, home.y, TOSS.back, dt));
                angle = damp(angle, upright, TOSS.back, dt);
                depth = damp(depth, 0, TOSS.back, dt);
                tilt.slerp(UPRIGHT, 1 - Math.exp(-TOSS.back * dt));
                if (Math.hypot(at.x - home.x, at.y - home.y) < 5e-4 && Math.abs(angle - upright) < 0.01) {
                    settle();
                    const then = next ?? onHome;
                    next = null;
                    then();
                    return true;
                }
            }
            place();
            return true;
        },
    };
}
