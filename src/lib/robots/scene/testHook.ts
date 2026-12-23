/* TEST-HOOK: the scene's state as browser tests read it (window.__robotPage, development only). */
import * as THREE from "three";

import type { loadRobot } from "../robotModel.ts";
import type { RobotName } from "../robotPageScene.ts";
import type { So101PickDemo } from "../so101PickDemo.ts";
import type { createCompanion } from "./companion.ts";
import type { createHero } from "./hero.ts";
import type { loadInMoov } from "./inmoov.ts";
import type { Payload } from "./parts.ts";
import { screenBounds, type Rect } from "./screen.ts";

type TestedScene = {
    page: { heroLogo: HTMLElement | null; headerLogo: HTMLElement | null };
    camera: THREE.Camera;
    arm: THREE.Object3D;
    so101: Awaited<ReturnType<typeof loadRobot>>;
    shoulder: () => THREE.Vector3;
    hero: ReturnType<typeof createHero>;
    companion: ReturnType<typeof createCompanion>;
    boxPick: So101PickDemo;
    boxPayload: Payload;
    inmoov: () => Awaited<ReturnType<typeof loadInMoov>> | null;
    hitTest: (x: number, y: number) => RobotName | null;
    /* What only the scene's loop knows. */
    live: () => {
        enter: number;
        view: number;
        active: RobotName;
        perch: number | null;
        drawn: boolean;
        drawRect: Rect;
        lastDriver: So101PickDemo | null;
        animating: boolean;
        timings: Record<string, number>; // ms since start
    };
};

export function createTestHook(s: TestedScene) {
    const { camera, hero, boxPick, boxPayload } = s;
    return {
        hitTest: s.hitTest,
        state: () => {
            const live = s.live();
            const screenRect = (object: THREE.Object3D) => screenBounds(object, camera, live.drawRect);
            const inmoov = s.inmoov();
            return {
                enter: live.enter,
                view: live.view,
                active: live.active,
                perch: live.perch,
                drawn: live.drawn,
                greeting: s.companion.busy,
                heroTarget: hero.target,
                layoutMs: Math.round(hero.layoutMs),
                catchReach: (() => {
                    const plan = hero.plans.get("header");
                    return plan?.flight ? +plan.home.position.distanceTo(s.shoulder()).toFixed(3) : null;
                })(),
                logoOut: hero.logoOut(),
                plans: Object.fromEntries([...hero.plans].map(([name, plan]) => [name, {
                    reachable: plan.pick.reachable,
                    flies: plan.flight !== null,
                    phase: plan.phase,
                    misses: plan.pick.misses,
                    pick: plan.pick.state,
                }])),
                box: boxPick.state,
                waving: inmoov?.wave.waving ?? false,
                armPan: s.so101.joints.shoulder_pan.angle,
                armPose: ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex"].map((name) => s.so101.joints[name].angle),
                armLook: live.lastDriver ? live.lastDriver.looking : null,
                headYaw: inmoov?.robot.joints["i01.head.rothead_link_joint"].angle ?? null,
                so101: screenRect(s.arm),
                inmoov: inmoov?.humanoid.visible ? screenRect(inmoov.humanoid) : null,
                boxLogo: boxPayload.shown ? (({ left, right, top, bottom }) => ({ x: (left + right) / 2, y: (top + bottom) / 2 }))(screenRect(boxPayload.infinity)) : null,
                timings: Object.fromEntries(Object.entries(live.timings).map(([k, v]) => [k, Math.round(v)])),
                heroRect: hero.layout.heroRect,
                drawRect: live.drawRect,
                heroLogoVisible: s.page.heroLogo ? s.page.heroLogo.style.opacity !== "0" : null,
                headerLogoVisible: s.page.headerLogo ? s.page.headerLogo.style.opacity !== "0" : null,
                animating: live.animating,
            };
        },
    };
}
