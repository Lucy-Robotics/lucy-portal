import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";

import { createToss } from "./toss.ts";

const DT = 1 / 60;
const BOUNDS = { left: -0.4, right: 0.4, top: 0.5 };
const HOME = new THREE.Vector3(-0.17, 0.02, 0);
const SIZE = { width: 0.09, height: 0.04 };

function setUp(onHome?: () => void) {
    const group = new THREE.Group();
    group.position.copy(HOME);
    return { group, toss: createToss(group, HOME, SIZE, onHome) };
}

/* Runs until it is back home; returns where it went. */
function play({ group, toss }: ReturnType<typeof setUp>, arm: THREE.Vector2[] = [], seconds = 12) {
    const path: THREE.Vector3[] = [];
    for (let t = 0; t < seconds && toss.busy; t += DT) {
        toss.step(DT, BOUNDS, arm);
        path.push(group.position.clone());
    }
    return path;
}

function thrown(vx: number, vy: number, onHome?: () => void) {
    const scene = setUp(onHome);
    scene.toss.take(HOME.x + 0.03, HOME.y);
    for (let t = 0; t < 0.2; t += DT) {
        scene.toss.drag(HOME.x + 0.03 + vx * t, HOME.y + vy * t);
        scene.toss.step(DT, BOUNDS, []);
    }
    scene.toss.release();
    return scene;
}

test("thrown, it flies on, stays in the box, then goes back to its place", () => {
    let home = 0;
    const scene = thrown(1.2, 1, () => home++);
    const released = scene.group.position.clone();
    const path = play(scene);
    assert.ok(Math.max(...path.map((p) => p.x)) > released.x + 0.1, "keeps the hand's speed");
    for (const { x, y } of path) {
        assert.ok(x > BOUNDS.left && x < BOUNDS.right && y > 0.01 && y < BOUNDS.top, `left the box at ${x}, ${y}`);
    }
    assert.equal(home, 1);
    assert.ok(scene.group.position.equals(HOME));
    assert.ok(scene.group.quaternion.equals(new THREE.Quaternion()));
});

test("thrown as hard as can be, it still stays in the box", () => {
    for (const { x, y } of play(thrown(-40, 30))) {
        assert.ok(x > BOUNDS.left && x < BOUNDS.right && y > 0 && y < BOUNDS.top, `left the box at ${x}, ${y}`);
    }
});

test("it bounces off the arm", () => {
    const post = [new THREE.Vector2(0.1, 0), new THREE.Vector2(0.1, 0.5)];
    const path = play(thrown(1.2, 0.6), post);
    assert.ok(Math.max(...path.map((p) => p.x)) < 0.1, "never past the arm");
});

test("held by one end, it hangs from the hand", () => {
    const { group, toss } = setUp();
    toss.take(HOME.x + 0.04, HOME.y);
    toss.drag(0, 0.3);
    for (let t = 0; t < 4; t += DT) toss.step(DT, BOUNDS, []);
    assert.ok(Math.abs(group.position.x) < 0.005 && Math.abs(group.position.y - 0.26) < 0.005, `at ${group.position.toArray()}`);
});

test("wanted by the arm, it goes back first", () => {
    const scene = thrown(1, 1);
    let ready = false;
    scene.toss.back(() => (ready = true));
    play(scene);
    assert.ok(ready && !scene.toss.busy);
});

test("caught again on its way back, it no longer goes to the arm", () => {
    const scene = thrown(1, 1);
    let ready = false;
    scene.toss.back(() => (ready = true));
    scene.toss.take(0, 0.2);
    scene.toss.release();
    play(scene);
    assert.ok(!ready && !scene.toss.busy);
});
