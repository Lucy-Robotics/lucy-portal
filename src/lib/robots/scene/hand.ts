/* The visitor's hand in the scene: it moves the arm (grab.ts). */
import * as THREE from "three";
import type { URDFRobot } from "urdf-loader";

import { GRAB } from "../config.ts";
import { jawTip } from "../gripper.ts";
import type { InfinityShape } from "../lucyInfinity.ts";
import type { So101PickDemo } from "../so101PickDemo.ts";
import { createGrab } from "./grab.ts";
import type { Payload } from "./parts.ts";
import type { createPointer } from "./pointer.ts";
import { rayFrom, type Rect } from "./screen.ts";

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
    wake: () => void;
};

const ARM_LINKS = ["base_link", "shoulder_link", "upper_arm_link", "lower_arm_link", "wrist_link"];

export function createHand(s: HandScene) {
    const { camera, so101, boxPick, boxInfinity } = s;
    const logo = s.boxPayload.group;
    const grab = createGrab(so101, () => into());
    let cursor: { x: number; y: number } | null = null; // dragging the arm

    const rayAt = (x: number, y: number) => rayFrom(x, y, camera, s.drawRect()).ray;
    /* Where a point shows on the plane the box's infinity stands in, so what looks like a hit is one. */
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

    /* How deep the arm, and the infinity it holds, are into the floor or the arm's own base. */
    const into = () => {
        const points = armPoints();
        const column = new THREE.Line3(points[0], points[2]);
        const [, , , elbow, wrist, , tip] = points;
        const middle = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, 0.5);
        const hand = [middle(elbow, wrist), wrist, middle(wrist, tip), tip];
        const free = points.slice(3).map((point) => ({ point, ...GRAB.clear }));
        if (boxPick.state.holding) free.push({ point: logo.getWorldPosition(new THREE.Vector3()), ...GRAB.clear, floor: s.shape.width / 2 });
        return Math.max(
            0,
            ...hand.map((point) => GRAB.clear.base - column.closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point)),
            ...free.map(({ point, floor }) => floor - seen(point).y),
        );
    };

    return {
        /* The arm is held, or still swinging. */
        get onArm() {
            return grab.busy;
        },

        take(x: number, y: number) {
            cursor = null;
            const hit = s.canGrab() ? s.pointer.armAt(x, y) : null;
            return hit !== null && grab.take(hit.object, hit.point, camera.getWorldDirection(new THREE.Vector3()));
        },
        drag(x: number, y: number) {
            cursor = { x, y };
            s.wake();
        },
        release() {
            cursor = null;
            grab.release();
            s.wake();
        },

        /* With the arm posed this frame. Returns true while it moves. */
        moveArm(dt: number) {
            if (!s.canGrab()) grab.release();
            if (cursor) grab.drag(rayAt(cursor.x, cursor.y));
            return grab.step(dt);
        },
    };
}
