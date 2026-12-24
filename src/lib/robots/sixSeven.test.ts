import assert from "node:assert/strict";
import test from "node:test";

import { RELAXED, SIX_SEVEN } from "./config.ts";
import { createSixSeven } from "./sixSeven.ts";

const DT = 1 / 60;

function setUp() {
    const joint = (angle = 0) => ({ angle, setJointValue(value: number) { this.angle = value; } });
    const joints = Object.fromEntries(["left", "right"].flatMap((side) =>
        ["shoulder_x", "shoulder_y", "shoulder_z", "elbow_x", "wrist_z"].map((name) => [`${side}_${name}_link_joint`, joint()])));
    return { joints, sixSeven: createSixSeven(joints) };
}

const spam = (sixSeven: ReturnType<typeof createSixSeven>, clicks: number, seconds: number) =>
    Array.from({ length: clicks }, (_, i) => sixSeven.press(1000 + (i * seconds * 1000) / clicks)).at(-1);

test("only enough clicks, fast enough, set it off", () => {
    assert.equal(spam(setUp().sixSeven, SIX_SEVEN.presses.mouse - 1, 1), false);
    assert.equal(spam(setUp().sixSeven, SIX_SEVEN.presses.mouse * 2, 12), false);
    assert.equal(spam(setUp().sixSeven, SIX_SEVEN.presses.mouse, 2.9), true);
});

/* Clicks `rate` times a second for `seconds`, and on until it stops; returns how many times the hands swapped. */
function play(rate: number, seconds: number) {
    const { joints, sixSeven } = setUp();
    spam(sixSeven, SIX_SEVEN.presses.mouse, 2);
    const left = joints.left_elbow_x_link_joint;
    const right = joints.right_elbow_x_link_joint;
    let last = left.angle;
    let swaps = 0;
    let higher = 0;
    let time = 0;
    let clicked = 0;
    for (; time < 30; time += DT) {
        const now = 2920 + time * 1000;
        if (time < seconds && time * rate >= clicked) {
            clicked++;
            sixSeven.press(now);
        }
        if (!sixSeven.update(DT, now)) break;
        assert.ok(Math.abs(left.angle - last) < 0.3, `jumped by ${left.angle - last}`);
        assert.ok(left.angle >= 0 && left.angle <= 1.5708, `elbow at ${left.angle}`);
        last = left.angle;
        const side = Math.sign(Math.round((left.angle - right.angle) * 5));
        if (side && side !== higher) swaps++;
        higher = side || higher;
    }
    return { joints, swaps, time };
}

test("it goes on as long as the clicks do, then comes to rest", () => {
    const { joints, time } = play(9, 10);
    assert.ok(time > 10 && time < 12, `stopped after ${time} s`);
    assert.equal(joints.left_elbow_x_link_joint.angle, 0);
    assert.equal(joints.left_wrist_z_link_joint.angle, RELAXED.wrist.left);
});

test("it stops when the clicks get too slow", () => {
    assert.ok(play(2, 10).time < 3);
});

test("the faster the clicks, the faster it goes", () => {
    const slow = play(6, 6).swaps;
    const fast = play(12, 6).swaps;
    assert.ok(fast > slow * 1.5, `${slow} then ${fast} swaps`);
});

test("a few quick taps set it off, not a few calm ones", () => {
    const tap = (gap: number) => {
        const { sixSeven } = setUp();
        for (let i = 0; i < SIX_SEVEN.presses.touch; i++) sixSeven.press(i * gap, true);
        return sixSeven.playing;
    };
    assert.equal(tap(150), true);
    assert.equal(tap(500), false);
});
