/* The visitor's hand in the scene: it moves the arm (grab.ts), throws the box's infinity (toss.ts),
   and shakes it out of the arm's jaws. */
import * as THREE from "three";
import type { URDFRobot } from "urdf-loader";

import { GRAB, TOSS } from "../config.ts";
import { jawTip } from "../gripper.ts";
import type { InfinityShape } from "../lucyInfinity.ts";
import { clamp } from "../math.ts";
import type { So101PickDemo } from "../so101PickDemo.ts";
import { createGrab } from "./grab.ts";
import type { Payload } from "./parts.ts";
import type { createPointer } from "./pointer.ts";
import { rayFrom, toScreen, type Rect } from "./screen.ts";
import { createToss } from "./toss.ts";

type HandScene = {
    camera: THREE.Camera;
    drawRect: () => Rect;
    pointer: ReturnType<typeof createPointer>;
    so101: URDFRobot;
    boxPick: So101PickDemo;
    boxPayload: Payload;
    boxInfinity: THREE.Vector3;
    shape: InfinityShape;
    /* The arm is on screen, and not following a taught path. */
    canGrab: () => boolean;
    /* The box on screen, while the arm is in it. */
    box: () => Rect | null;
    onLogoHome: () => void;
    /* The infinity just left the jaws. */
    onShaken: () => void;
    wake: () => void;
};

const ARM_LINKS = ["base_link", "shoulder_link", "upper_arm_link", "lower_arm_link", "wrist_link"];

export function createHand(s: HandScene) {
    const { camera, so101, boxPick, boxInfinity } = s;
    const logo = s.boxPayload.group;
    const grab = createGrab(so101, () => into());
    const toss = createToss(logo, boxInfinity, s.shape, s.onLogoHome);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -boxInfinity.z);
    const logoAt = new THREE.Vector3();
    const logoSpeed = new THREE.Vector3(); // while the arm holds it
    let bounds: ReturnType<typeof boundsOf> | null = null; // the box's edges this frame
    let cursor: { x: number; y: number } | null = null; // dragging the arm
    let pressed: THREE.Vector3 | null = null; // on the infinity, until the mouse moves

    const rayAt = (x: number, y: number) => rayFrom(x, y, camera, s.drawRect()).ray;
    const onPlane = (x: number, y: number) => rayAt(x, y).intersectPlane(plane, new THREE.Vector3()) ?? boxInfinity.clone();
    const canToss = () => s.canGrab() && s.box() !== null;
    /* Where a point shows on the plane the infinity is thrown in, so what looks like a hit is one. */
    const seen = (point: THREE.Vector3) => {
        const share = (boxInfinity.z - camera.position.z) / (point.z - camera.position.z);
        const { x, y } = point.clone().sub(camera.position).multiplyScalar(share).add(camera.position);
        return new THREE.Vector2(x, y);
    };
    /* The arm's joints, base to jaws. */
    const armPoints = () => [
        ...ARM_LINKS.map((name) => so101.links[name].getWorldPosition(new THREE.Vector3())),
        boxPick.gripPoint(),
        jawTip(so101),
    ];
    const boundsOf = (box: Rect) => {
        const { y } = toScreen(boxInfinity, camera, s.drawRect());
        return {
            left: onPlane(box.left, y).x,
            right: onPlane(box.left + box.width, y).x,
            top: onPlane(box.left + box.width / 2, box.top).y,
        };
    };

    /* How deep the arm, and the infinity it holds, are into the floor, the box's edges or the arm's own base. */
    const into = () => {
        const points = armPoints();
        const column = new THREE.Line3(points[0], points[2]);
        const [, , , elbow, wrist, , tip] = points;
        const middle = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, 0.5);
        const hand = [middle(elbow, wrist), wrist, middle(wrist, tip), tip];
        const free = points.slice(3).map((point) => ({ point, ...GRAB.clear }));
        if (boxPick.state.holding) free.push({ point: logo.getWorldPosition(new THREE.Vector3()), ...GRAB.clear, floor: s.shape.width / 2, edge: s.shape.width / 2 });
        return Math.max(
            0,
            ...hand.map((point) => GRAB.clear.base - column.closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point)),
            ...free.flatMap(({ point, floor, edge }) => {
                const { x, y } = seen(point);
                return [floor - point.y, ...(bounds ? [bounds.left + edge - x, x + edge - bounds.right, y + edge - bounds.top] : [])];
            }),
        );
    };

    /* The arm goes back to rest, still swinging. */
    const shakeOff = () => {
        const turned = logo.getWorldQuaternion(new THREE.Quaternion());
        const from = logo.getWorldPosition(new THREE.Vector3());
        grab.keepPose();
        boxPick.release();
        s.onShaken();
        toss.launch(from, turned, logoSpeed);
    };

    return {
        /* The arm is held, or still swinging. */
        get onArm() {
            return grab.busy;
        },
        /* The infinity is in hand, or away from its place. */
        get onLogo() {
            return toss.busy;
        },
        get logoOnScreen() {
            return toss.busy ? toScreen(logo.position, camera, s.drawRect()) : null;
        },
        /* Slides the infinity back now, then calls `then`. */
        returnLogo: toss.back,

        take(x: number, y: number) {
            cursor = null;
            if (canToss() && boxPick.idle && s.pointer.onBoxLogo(x, y)) {
                pressed = onPlane(x, y);
                return true;
            }
            const hit = s.canGrab() ? s.pointer.armAt(x, y) : null;
            return hit !== null && grab.take(hit.object, hit.point, camera.getWorldDirection(new THREE.Vector3()));
        },
        drag(x: number, y: number) {
            if (pressed) toss.take(pressed.x, pressed.y);
            pressed = null;
            if (toss.held) {
                const at = onPlane(x, y);
                toss.drag(at.x, at.y);
            } else {
                const box = s.box();
                cursor = box ? { x: clamp(x, box.left, box.left + box.width), y: clamp(y, box.top, box.top + box.height) } : { x, y };
            }
            s.wake();
        },
        release() {
            cursor = pressed = null;
            toss.release();
            if (grab.held && canToss() && boxPick.state.holding && logoSpeed.length() > TOSS.escape) shakeOff();
            grab.release();
            s.wake();
        },

        /* With the arm posed this frame. Both return true while something moves. */
        moveArm(dt: number) {
            if (!s.canGrab()) grab.release();
            const box = grab.busy ? s.box() : null;
            bounds = box && boundsOf(box);
            if (cursor) grab.drag(rayAt(cursor.x, cursor.y));
            return grab.step(dt);
        },
        moveLogo(dt: number) {
            const before = logoAt.clone();
            logo.getWorldPosition(logoAt);
            logoSpeed.lerp(logoAt.clone().sub(before).divideScalar(dt), 1 - Math.exp(-20 * dt));
            const box = s.box();
            if (!box || !canToss()) {
                toss.cancel();
                return false;
            }
            const arm = armPoints().map(seen);
            if (grab.busy && boxPick.idle) toss.nudge(arm);
            return toss.step(dt, boundsOf(box), arm);
        },
    };
}
