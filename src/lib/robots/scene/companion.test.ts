import assert from "node:assert/strict";
import test from "node:test";

import { createCompanion } from "./companion.ts";

function fakeArm() {
    const names = ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex", "wrist_roll", "gripper"];
    const joints = Object.fromEntries(names.map((name) => {
        const joint = { angle: 0, setJointValue(value: number) { joint.angle = value; } };
        return [name, joint];
    }));
    return { so101: { joints }, rest: () => names.forEach((name) => (joints[name].angle = 0)), joints };
}

const jaws = { open: 0.5, closed: 0 };
const DT = 1 / 60;

test("a greeting cut short eases out instead of snapping back", () => {
    const { so101, rest, joints } = fakeArm();
    const companion = createCompanion(so101, false);
    companion.greet({ title: null, media: null, gesture: "drive" });
    let pan = 0;
    for (let t = 0; t < 0.55; t += DT) {
        rest();
        companion.step(DT, { free: true, jaws });
        pan = joints.shoulder_pan.angle;
    }
    assert.ok(pan > 0.3, `pan is ${pan}`);
    companion.greet({ title: null, media: null, gesture: "unknown" });
    rest();
    companion.step(DT, { free: true, jaws });
    assert.ok(Math.abs(joints.shoulder_pan.angle - pan) < 0.05, `jumped from ${pan} to ${joints.shoulder_pan.angle}`);
    for (let t = 0; t < 0.5; t += DT) {
        rest();
        companion.step(DT, { free: true, jaws });
    }
    assert.ok(Math.abs(joints.shoulder_pan.angle) < 1e-6);
});

test("holding the logo, the arm still gestures but keeps its jaws shut", () => {
    const { so101, rest, joints } = fakeArm();
    const companion = createCompanion(so101, false);
    companion.greet({ title: null, media: null, gesture: "poses" });
    let moved = 0;
    for (let t = 0; t < 2.6; t += DT) {
        rest();
        companion.step(DT, { free: true, holding: true, jaws });
        moved = Math.max(moved, Math.abs(joints.shoulder_lift.angle));
        assert.equal(joints.gripper.angle, 0);
    }
    assert.ok(moved > 0.2, `shoulder moved ${moved}`);
});

test("the knock taps three times, the last hardest, and not under reduced motion", () => {
    for (const reduce of [false, true]) {
        const { so101, rest } = fakeArm();
        const taps: number[] = [];
        const companion = createCompanion(so101, reduce, (strength) => taps.push(strength));
        companion.greet({ title: null, media: null, gesture: "knock" });
        assert.equal(companion.lookingAtViewer, true);
        assert.equal(companion.lookingAt, null);
        for (let t = 0; t < 5; t += DT) {
            rest();
            companion.step(DT, { free: true, jaws });
        }
        assert.deepEqual(taps, reduce ? [] : [0.45, 0.45, 1]);
        assert.equal(companion.lookingAtViewer, false);
    }
});

test("the dance moves smoothly, and eases out when stopped", () => {
    const { so101, rest, joints } = fakeArm();
    const companion = createCompanion(so101, false);
    companion.greet({ title: null, media: null, gesture: "dance" });
    const pose = () => ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex", "wrist_roll"].map((name) => joints[name].angle);
    let last = pose();
    let moved = 0;
    const step = () => {
        rest();
        companion.step(DT, { free: true, jaws });
        const now = pose();
        now.forEach((angle, i) => {
            assert.ok(Math.abs(angle - last[i]) < 0.05, `joint ${i} jumped by ${angle - last[i]}`);
            moved = Math.max(moved, Math.abs(angle));
        });
        last = now;
    };
    for (let t = 0; t < 5.4; t += DT) step();
    assert.ok(moved > 0.2, `moved ${moved}`);
    companion.stop("knock");
    assert.equal(companion.busy, true, "only stops the gesture named");
    companion.stop("dance");
    for (let t = 0; t < 0.5; t += DT) step();
    assert.equal(companion.busy, false);
    assert.ok(last.every((angle) => Math.abs(angle) < 1e-6), `ended at ${last}`);
});
