/* Moving the arm by hand: the point grabbed follows the cursor, the joints behind it give way
   within their limits, and once let go the arm swings on, then back. */
import * as THREE from "three";

import { GRAB } from "../config.ts";
import { clamp, damp, lerp, smoothstep, solveLinear } from "../math.ts";

type Joint = THREE.Object3D & { axis: THREE.Vector3; angle: number; setJointValue(value: number): unknown };
type Hold = { part: THREE.Object3D; local: THREE.Vector3; behind: string[]; plane: THREE.Plane; pulled: THREE.Vector3 };

/* `into` is how deep (m) the posed arm is into something solid: it never goes deeper by hand. */
export function createGrab(robot: THREE.Object3D & { joints: Record<string, unknown> }, into: () => number = () => 0) {
    const joints = robot.joints as Record<string, Joint>;
    const offsets = new Map<string, number>(); // radians, over the pose the arm would have
    const speeds = new Map<string, number>(); // of the offsets, radians per second
    let loose = 0; // seconds since let go
    let hold: Hold | null = null;
    let kept: Map<string, number> | null = null; // joint angles to swing from
    let cursor: THREE.Ray | null = null;

    const jointsBehind = (part: THREE.Object3D) => GRAB.joints.filter((name) => {
        for (let up = part.parent; up; up = up.parent) if (up === joints[name]) return true;
        return false;
    });

    /* One damped least squares step of the held point towards where it is pulled. */
    const pull = ({ part, local, behind, pulled }: Hold, rest: Map<string, number>) => {
        const point = part.localToWorld(local.clone());
        const miss = pulled.clone().sub(point);
        if (miss.length() < 1e-4) return;
        miss.clampLength(0, GRAB.step);
        const columns = behind.map((name) => {
            const pivot = new THREE.Vector3().setFromMatrixPosition(joints[name].matrixWorld);
            const axis = joints[name].axis.clone().transformDirection(joints[name].matrixWorld);
            return axis.cross(point.clone().sub(pivot)).toArray();
        });
        const damped = [0, 1, 2].map((r) => [0, 1, 2].map((c) =>
            columns.reduce((sum, column) => sum + column[r] * column[c], r === c ? GRAB.damping ** 2 : 0)));
        const force = solveLinear(damped, miss.toArray());
        behind.forEach((name, i) => {
            const joint = joints[name];
            joint.setJointValue(joint.angle + columns[i].reduce((sum, value, axis) => sum + value * force[axis], 0));
            offsets.set(name, joint.angle - rest.get(name)!);
        });
        robot.updateMatrixWorld(true);
    };

    const pose = (rest: Map<string, number>, moved: Map<string, number>) => {
        for (const name of GRAB.joints) {
            joints[name].setJointValue(rest.get(name)! + (moved.get(name) ?? 0));
            if (moved.has(name)) offsets.set(name, joints[name].angle - rest.get(name)!);
        }
        robot.updateMatrixWorld(true);
    };

    /* Joints that would push the arm deeper into something stay where they were. */
    const stopAtObstacles = (rest: Map<string, number>, before: Map<string, number>) => {
        if (into() <= 0) return;
        const wanted = new Map(offsets);
        const kept = new Map([...wanted.keys()].map((name) => [name, before.get(name) ?? 0]));
        pose(rest, kept);
        const allowed = into() + 1e-5;
        for (const [name, offset] of wanted) {
            const from = kept.get(name)!;
            pose(rest, kept.set(name, offset));
            if (into() <= allowed) continue;
            pose(rest, kept.set(name, from));
            speeds.set(name, 0);
        }
    };

    /* Each joint is a weight on a spring, let go at the speed it had. */
    const swing = (dt: number, rest: Map<string, number>) => {
        const { loose: soft, firm, time, friction } = GRAB.swing;
        loose += dt;
        const pull = lerp(soft, firm, smoothstep(loose, 0, time));
        for (const [name, offset] of offsets) {
            let speed = speeds.get(name) ?? 0;
            speed -= (pull * pull * offset + 2 * friction * pull * speed) * dt;
            const joint = joints[name];
            const goal = rest.get(name)! + offset + speed * dt;
            joint.setJointValue(goal);
            if (Math.abs(joint.angle - goal) > 1e-6) speed = 0; // at its stop
            speeds.set(name, speed);
            offsets.set(name, joint.angle - rest.get(name)!);
        }
        const still = [...offsets].every(([name, offset]) => Math.abs(offset) < 2e-3 && Math.abs(speeds.get(name) ?? 0) < 1e-2);
        if (still) {
            offsets.clear();
            speeds.clear();
        }
    };

    return {
        get held() {
            return hold !== null;
        },
        /* Held, or still swinging. */
        get busy() {
            return hold !== null || offsets.size > 0;
        },

        /* `point` (world) on `part`, dragged in the plane facing `towards`. False if no joint can move it. */
        take(part: THREE.Object3D, point: THREE.Vector3, towards: THREE.Vector3) {
            const behind = jointsBehind(part);
            if (!behind.length) return false;
            const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(towards, point);
            hold = { part, local: part.worldToLocal(point.clone()), behind, plane, pulled: point.clone() };
            cursor = null;
            return true;
        },

        drag(ray: THREE.Ray) {
            cursor = ray;
        },

        release() {
            if (hold) loose = 0;
            hold = null;
        },

        /* The pose under it is about to change: the arm swings to it from the one it has. */
        keepPose() {
            kept = new Map(GRAB.joints.map((name) => [name, joints[name].angle]));
            loose = 0;
        },

        /* With the arm posed this frame. Returns true while it still moves. */
        step(dt: number) {
            if (kept) {
                for (const [name, angle] of kept) offsets.set(name, angle - joints[name].angle);
                kept = null;
            }
            if (!hold && !offsets.size) return false;
            const before = new Map(offsets);
            const rest = new Map(GRAB.joints.map((name) => [name, joints[name].angle]));
            if (!hold) {
                swing(dt, rest);
                robot.updateMatrixWorld(true);
                // Not for long: it must get back to its pose.
                if (loose < GRAB.swing.time) stopAtObstacles(rest, before);
            } else pose(rest, new Map([...before].map(([name, offset]) => [name, offset * Math.exp(-GRAB.posture * dt)])));
            if (hold) {
                const goal = cursor?.intersectPlane(hold.plane, new THREE.Vector3());
                if (goal) {
                    goal.y = Math.max(goal.y, GRAB.floor);
                    hold.pulled.lerp(goal, 1 - Math.exp(-GRAB.follow * dt));
                }
                for (let i = 0; i < GRAB.iterations; i++) pull(hold, rest);
                stopAtObstacles(rest, before);
                const reached = new Map<string, number>();
                for (const [name, offset] of offsets) {
                    const from = before.get(name) ?? 0;
                    const speed = clamp((offset - from) / dt, -GRAB.maxSpeed, GRAB.maxSpeed);
                    speeds.set(name, damp(speeds.get(name) ?? 0, speed, 25, dt));
                    reached.set(name, from + speed * dt);
                }
                pose(rest, reached);
            }
            return !hold || GRAB.joints.some((name) => Math.abs((offsets.get(name) ?? 0) - (before.get(name) ?? 0)) > 1e-4);
        },
    };
}
