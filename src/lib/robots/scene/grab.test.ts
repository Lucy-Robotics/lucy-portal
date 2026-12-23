import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";

import { createGrab } from "./grab.ts";

class Hinge extends THREE.Object3D {
    axis = new THREE.Vector3(0, 0, 1);
    angle = 0;
    setJointValue(value: number) {
        this.angle = Math.min(1.5, Math.max(-1.5, value));
        this.quaternion.setFromAxisAngle(this.axis, this.angle);
    }
}

/* Upright, a joint every 10 cm, turning in the screen's plane (z). */
function fakeArm() {
    const robot = Object.assign(new THREE.Group(), { joints: {} as Record<string, Hinge> });
    const base = new THREE.Group();
    robot.add(base);
    let parent: THREE.Object3D = robot;
    for (const name of ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex"]) {
        const joint = new Hinge();
        if (name === "shoulder_pan") joint.axis.set(0, 1, 0);
        joint.position.y = 0.1;
        parent.add(joint);
        robot.joints[name] = joint;
        parent = joint;
    }
    const tip = new THREE.Group();
    tip.position.y = 0.1;
    parent.add(tip);
    robot.updateMatrixWorld(true);
    return { robot, base, tip, rest: () => Object.values(robot.joints).forEach((joint) => joint.setJointValue(0)) };
}

const DT = 1 / 60;
const FRONT = new THREE.Vector3(0, 0, 1);
const rayTo = (x: number, y: number) => new THREE.Ray(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
const at = (object: THREE.Object3D) => object.getWorldPosition(new THREE.Vector3());

function dragTo(x: number, y: number) {
    const arm = fakeArm();
    const grab = createGrab(arm.robot);
    assert.ok(grab.take(arm.tip, at(arm.tip), FRONT));
    grab.drag(rayTo(x, y));
    for (let t = 0; t < 1.5; t += DT) {
        arm.rest();
        grab.step(DT);
    }
    return { ...arm, grab };
}

test("the point grabbed follows the cursor", () => {
    const { tip } = dragTo(0.15, 0.38);
    assert.ok(at(tip).distanceTo(new THREE.Vector3(0.15, 0.38, 0)) < 0.01, `tip at ${at(tip).toArray()}`);
});

test("pulled out of reach, the arm stretches towards the cursor and stays still", () => {
    const { robot, tip, grab, rest } = dragTo(3, 0.5);
    const before = at(tip);
    rest();
    grab.step(DT);
    assert.ok(before.x > 0.2, `tip at ${before.toArray()}`);
    assert.ok(at(tip).distanceTo(before) < 0.002, "no shaking");
    for (const { angle } of Object.values(robot.joints)) assert.ok(Math.abs(angle) <= 1.5);
});

test("let go while moving, the arm swings on, then is back in its pose within three seconds", () => {
    const { robot, tip, rest } = fakeArm();
    const grab = createGrab(robot);
    grab.take(tip, at(tip), FRONT);
    for (let t = 0; t < 0.25; t += DT) {
        grab.drag(rayTo(0.8 * t, 0.42));
        rest();
        grab.step(DT);
    }
    const released = at(tip).x;
    grab.release();
    const path: number[] = [];
    for (let t = 0; t < 3; t += DT) {
        rest();
        grab.step(DT);
        path.push(at(tip).x);
    }
    assert.ok(path[0] - released < 0.03, "no jump");
    assert.ok(Math.max(...path) > released + 0.03, `swings on from ${released} to ${Math.max(...path)}`);
    assert.ok(Math.min(...path) > -0.01, `no wobble, but got to ${Math.min(...path)}`);
    assert.equal(grab.busy, false);
    assert.equal(at(tip).x, 0);
});

test("the base can't be moved", () => {
    const { robot, base } = fakeArm();
    assert.equal(createGrab(robot).take(base, new THREE.Vector3(), FRONT), false);
});

test("the arm can't be pulled into something solid, and still gets back", () => {
    const { robot, tip, rest } = fakeArm();
    const wall = 0.12;
    const grab = createGrab(robot, () => Math.max(0, at(tip).x - wall));
    grab.take(tip, at(tip), FRONT);
    grab.drag(rayTo(0.3, 0.3));
    for (let t = 0; t < 1; t += DT) {
        rest();
        grab.step(DT);
        assert.ok(at(tip).x < wall + 0.002, `tip at ${at(tip).x}`);
    }
    grab.release();
    for (let t = 0; t < 3; t += DT) {
        rest();
        grab.step(DT);
    }
    assert.equal(at(tip).x, 0);
});
