/*
 * The home page's robots, on one transparent canvas fixed over the viewport.
 * It ignores the pointer so the page stays usable; clicks are hit-tested (scene/pointer.ts).
 *
 * One world (the SO-101 and a Lucy infinity, InMoov to the right) through one camera,
 * drawn into a rectangle that moves with the scroll: from the hero into the box
 * (`page.frame`), then at each feature's picture (`page.perches`), where the arm
 * acts the feature out, and on to InMoov in the finale (`page.finale`, see
 * scene/track.ts). Nothing is drawn while the robot's station is off screen.
 *
 * SO-101 uses the LeRobot URDF (TheRobotStudio, Apache 2.0).
 * InMoov's meshes are by Gael Langevin (CC BY-NC 4.0).
 *
 * Renders on demand, only while something moves.
 */
import * as THREE from "three";

import { inBackground } from "../background.ts";
import { listen } from "../listen.ts";
import { FINALE_ENTRY, FOV, REST, RISE_TIME } from "./config.ts";
import { jawTip } from "./gripper.ts";
import { loadLucyInfinity } from "./lucyInfinity.ts";
import { clamp, damp, DOWN } from "./math.ts";
import { prefetchOtherAssets, ROBOT_ASSETS } from "./robotAssets.ts";
import { loadRobot } from "./robotModel.ts";
import { ArmEasing } from "./scene/armEasing.ts";
import { createAttention } from "./scene/attention.ts";
import { createAppearance } from "./scene/appearance.ts";
import { createCompanion } from "./scene/companion.ts";
import { Framing } from "./scene/framing.ts";
import { createHand } from "./scene/hand.ts";
import { createHero } from "./scene/hero.ts";
import { loadInMoov } from "./scene/inmoov.ts";
import { listenToInput } from "./scene/input.ts";
import { createFacing, hitGlass, watchForIdle } from "./scene/knock.ts";
import { armOverHeader, setArmOverHeader } from "./scene/overHeader.ts";
import { createMaterials, INFINITY_LAYER } from "./scene/parts.ts";
import { createPlans } from "./scene/plans.ts";
import { createPointer } from "./scene/pointer.ts";
import { createRelayout } from "./scene/relayout.ts";
import { SceneRenderer } from "./scene/renderer.ts";
import { cssColor, toScreen, type Rect } from "./scene/screen.ts";
import { createStations } from "./scene/stations.ts";
import { createTestHook } from "./scene/testHook.ts";
import { createTrack, type TrackFrame } from "./scene/track.ts";
import { createView } from "./scene/view.ts";
import { createWorld, disposeWorld } from "./scene/world.ts";
import { So101PickDemo } from "./so101PickDemo.ts";

export type RobotName = "so101" | "inmoov";

type Page = {
    /* heroLogo is not shown on phones. */
    hero: HTMLElement;
    heroLogo: HTMLElement | null;
    headerLogo: HTMLElement | null;
    /* The box the robots settle into, kept under the header. */
    frame: HTMLElement;
    /* Wide screens: where the arm stands at each feature's picture, in page order. Their
       data-robot-gesture names what it does there (config.ts, COMPANION.gestures). */
    perches: HTMLElement[];
    /* Phones: the strip under the header where it stands instead, the features scrolling behind it. */
    strip: HTMLElement | null;
    /* InMoov's frame at the end of the page. */
    finale: HTMLElement | null;
    header: HTMLElement | null;
    /* Just under the robots. The infinities are drawn here and get the logo's CSS drop-shadow. */
    glow: HTMLElement;
    hint: HTMLElement | null;
};

type Options = {
    /* Phone layout. The header's logo is the target, and the arm stands in the strip rather than at the perches. */
    compact: () => boolean;
};

export type RobotPageScene = {
    /* Same as clicking the robot. */
    activate(robot: RobotName): void;
    /* TEST-HOOK: lets a browser test find the robots and check real clicks. */
    testHook: {
        hitTest(x: number, y: number): RobotName | null;
        state(): Record<string, unknown>;
    };
    dispose(): void;
};

export async function createRobotPageScene(
    container: HTMLElement,
    page: Page,
    options: Options,
): Promise<RobotPageScene> {
    const accent = cssColor("--color-highlight", "#00ff41");
    const materials = createMaterials();

    // The hero only needs the arm and the logo. InMoov loads later.
    const started = performance.now();
    const timings: Record<string, number> = {}; // TEST-HOOK: ms since start
    const [so101, shape] = await Promise.all([
        loadRobot(ROBOT_ASSETS.so101.urdf, ROBOT_ASSETS.so101.glb, (urdfMaterial) =>
            urdfMaterial === "sts3215" ? materials.mechanism : materials.body,
        ),
        loadLucyInfinity(),
    ]);
    timings.assets = performance.now() - started;
    const world = createWorld(so101, shape, materials, accent);
    const { scene, fog, arm, boxInfinity, boxPayload, heroPayload } = world;

    scene.updateMatrixWorld(true);
    const shoulder = () => so101.links.shoulder_link.getWorldPosition(new THREE.Vector3());

    /* Its rest pose is shared by every other plan. */
    const boxPick = await inBackground(So101PickDemo.create(so101, arm, { object: boxPayload.group, gripWidth: shape.depth }, {
        grasp: boxInfinity.clone(),
        lean: DOWN,
        rest: REST,
        carry: boxInfinity.clone().add(new THREE.Vector3(0, 0.09, 0)),
        carryLean: DOWN,
        approach: 0.06,
    }, (holding) => hero.onBoxHold(holding)));

    // Shots are fitted to the robots' bounds at rest.
    scene.updateMatrixWorld(true);
    const armShot = new THREE.Box3().setFromObject(arm).expandByObject(boxPayload.infinity);

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 60);
    camera.layers.enable(INFINITY_LAYER);
    const framing = new Framing(camera, fog, armShot);

    const renderer = await SceneRenderer.create(container, page.glow);

    let settingUp = true; // nothing draws while the first layout runs in the background
    let disposed = false;
    let raf = 0;
    let last = 0;
    let drawRect: Rect = { left: 0, top: 0, width: 1, height: 1 };
    let rise = 0; // 0 -> 1 as the robots rise into view on load
    let enter = 0; // 0 is the arm free in the hero, 1 is the arm in the box
    let view = 0;
    let viewGoal = 0;
    let active: RobotName = "so101";
    let lastDriver: So101PickDemo | null = null;
    let inmoov: Awaited<ReturnType<typeof loadInMoov>> | null = null;
    let inmoovRequested = false;

    const inHero = () => enter < 0.02;
    const landed = () => enter >= 1;
    const driver = () => hero.driver(inHero());

    /* Hero -> Stage over the first half of the hero's scroll. */
    const enterGoal = () => {
        const { transitionScroll } = hero.layout;
        return transitionScroll > 0 ? clamp(window.scrollY / transitionScroll, 0, 1) : 0;
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Once landed, where the robots are along the page (read each frame).
    const track = createTrack(page, options.compact, reduceMotion);
    let trackFrame: TrackFrame | null = null;
    // Its taps on the glass (the knock) hit between its fingertips.
    const companion = createCompanion(so101, reduceMotion, (strength) => {
        const { x, y } = toScreen(jawTip(so101), camera, drawRect);
        hitGlass(x, y, strength);
    });
    // Knocking, it turns square to the visitor.
    const facing = createFacing({
        pan: so101.joints.shoulder_pan,
        shoulder: so101.links.shoulder_link,
        reach: () => boxPick.gripPoint(),
        camera,
    });
    const stations = createStations({ perches: page.perches, companion, reduceMotion, onFinale: () => activate("inmoov") });
    /* Landed with its station off screen: nothing to draw, nothing to animate. */
    const offScreen = () => trackFrame !== null && !trackFrame.onScreen;
    const appearance = createAppearance(reduceMotion);
    const painter = createView({
        container, page, world, camera, framing, renderer, boxPick, accent,
        humanoid: () => inmoov?.humanoid ?? null,
        appear: () => appearance.level,
        tossed: () => hand.onLogo,
    });
    const hero = createHero({
        page,
        compact: options.compact,
        reduceMotion,
        so101,
        arm,
        shape,
        camera,
        framing,
        heroPayload,
        boxPick,
        shoulder,
        beforeLayout: () => renderer.fit(),
    });
    const pointer = createPointer({
        camera,
        drawRect: () => drawRect,
        arm,
        heroPayload,
        boxPayload,
        humanoid: () => inmoov?.humanoid ?? null,
        // Only once settled in a frame; perched or flying, the arm is free on screen.
        shownIn: () => trackFrame?.clipRect ?? null,
        canGrab: () => canGrab(),
        onChange: () => wake(),
    });
    const attention = createAttention({
        camera,
        shoulder: so101.links.shoulder_link,
        pointer,
        companion,
        inmoov: () => inmoov,
        tossed: () => hand.logoOnScreen,
        reduceMotion,
    });
    const armEasing = new ArmEasing(so101);
    // In the hero, only once it has the logo: a click is what gets it, and what visitors should try first.
    const canGrab = () => rise >= 1 && !offScreen() && view < 0.05 && driver().settled
        && (landed() ? !hero.busy() : hero.logoOut() !== null);
    const hand = createHand({
        camera,
        drawRect: () => drawRect,
        pointer,
        so101,
        boxPick,
        boxPayload,
        boxInfinity,
        shape,
        canGrab,
        box: () => (trackFrame?.boxed ? trackFrame.clipRect : null),
        // The arm greets it with a snap of its jaws.
        onLogoHome: () => companion.greet({ title: null, media: null }),
        onShaken: () => {
            hero.onBoxHold(false);
            armEasing.start(1);
        },
        wake: () => wake(),
    });
    const plans = createPlans({
        onReady: () => {
            timings.plans = performance.now() - started;
        },
        wake: () => wake(),
    });

    const tick = (time: number) => {
        raf = 0;
        if (disposed) return;
        if (document.hidden) {
            last = 0;
            return;
        }
        const dt = last ? clamp((time - last) / 1000, 0.001, 0.05) : 1 / 60;
        last = time;

        const panning = followScroll(dt);
        const pick = switchArms();
        // Off screen, the robots hold still (and the loop sleeps) until scrolled back to.
        const hidden = offScreen();
        attention.aim(time, pick);
        const moving = !hidden && animate(dt, pick);
        backgroundWork();
        draw();

        if (!timings.firstFrame) {
            timings.firstFrame = performance.now() - started;
            prefetchOtherAssets();
        }
        // A click handled in this frame may have woken the loop already.
        const working = hidden ? stillLoading() : armEasing.easing || stillWorking(time);
        if (moving || panning || working) {
            if (!raf) raf = requestAnimationFrame(tick);
        }
        else last = 0;
    };

    const wake = () => {
        if (!raf && !settingUp) raf = requestAnimationFrame(tick);
    };

    const followScroll = (dt: number) => {
        rise = reduceMotion ? 1 : Math.min(1, rise + dt / RISE_TIME);
        enter = enterGoal();
        trackFrame = landed() ? track.read() : null;
        viewGoal = trackFrame?.view ?? 0;
        // Framed in the finale, the camera pans from the arm to InMoov (and back on leaving).
        view = reduceMotion ? viewGoal : damp(view, viewGoal, FINALE_ENTRY.panRate, dt);
        if (Math.abs(view - viewGoal) < 1e-4) view = viewGoal;
        active = view >= 0.5 ? "inmoov" : "so101";
        const arriving = stations.update(trackFrame, dt, view, inmoov !== null);
        return view !== viewGoal || arriving;
    };

    const switchArms = () => {
        const pick = driver();
        if (lastDriver && pick !== lastDriver) {
            hero.handOver(lastDriver, pick);
            armEasing.start(0.6);
        }
        lastDriver = pick;
        return pick;
    };

    const animate = (dt: number, pick: So101PickDemo) => {
        const picking = pick.update(dt, { instant: reduceMotion });
        const caught = inHero() ? hero.catchStep(dt) : null;
        hero.growHeld();
        // The wrist twists while it strains for the logo.
        if (caught?.wristTwist) so101.joints.wrist_roll.setJointValue(so101.joints.wrist_roll.angle + caught.wristTwist);
        // Turned before the gesture's own offsets, so its taps land where the jaws end up.
        facing.apply(pick.settled ? companion.facing : 0);
        const greeting = companion.step(dt, { free: pick.settled, holding: pick.state.holding, jaws: pick.jaws });
        // Away from the box, its infinity is there only while the arm reaches for it, holds it or puts it down.
        // Near the box, it is where it was: by the arm if the arm had it, else in the box.
        if (painter.away) appearance.want(!boxPick.idle);
        else appearance.settle(!boxPick.idle);
        const appearing = appearance.step(dt);
        const grabbed = hand.moveArm(dt);
        armEasing.step(dt);
        const tossing = hand.moveLogo(dt);
        const waving = inmoov?.update(dt) ?? false;
        return picking || (caught?.moving ?? false) || waving || greeting || appearing || grabbed || tossing;
    };

    // Once the hero is up, the slower work runs one piece per frame.
    const backgroundWork = () => {
        if (rise >= 1 && !inmoovRequested) {
            inmoovRequested = true;
            renderer.precompile(scene, camera);
            showInMoov().catch((error: unknown) => console.error("Failed to load InMoov", error));
        } else if (rise >= 1 && plans.status === "none" && !relayout.waiting && boxPick.idle) {
            plans.start(hero.layOut());
        }
        // Paused while the box's arm is busy: the layout would reset it and measure a held infinity as a jaw.
        if (plans.status === "planning" && boxPick.idle) {
            plans.step();
            armEasing.restore();
        }
    };

    const stillLoading = () => rise < 1 || (!plans.ready && boxPick.idle);
    // Keep going while a robot attends to the visitor, so it turns back to the cursor on its own.
    const stillWorking = (time: number) => stillLoading() || driver() !== lastDriver
        || attention.busy(time) || companion.busy;

    const draw = () => {
        drawRect = painter.draw({
            ...hero.layout,
            enter,
            rise,
            view,
            compact: options.compact(),
            hintShown: rise >= 1 && inHero() && hero.logo.at === "page" && driver().idle && !hand.onArm,
            track: trackFrame,
            arrival: stations.arrival,
        });
        setArmOverHeader(armOverHeader({
            inHero: inHero(),
            target: hero.target,
            holding: hero.logoOut() !== null,
            moving: hero.busy(),
        }));
    };

    const activate = (robot: RobotName) => {
        attention.notice(robot);
        if (robot === "so101" && inHero() && !plans.ready) {
            plans.defer(() => activate(robot));
        } else if (robot === "inmoov") {
            inmoov?.greet();
        } else if (stations.perch !== null) {
            stations.greetAgain();
        } else if (landed()) {
            if (hand.onLogo) hand.returnLogo(() => boxPick.toggle());
            // Away from the box, the infinity appears first, so the arm doesn't close on nothing.
            else if (painter.away && boxPick.idle) appearance.summon(() => boxPick.toggle());
            else boxPick.toggle();
        } else if (inHero()) {
            hero.takeOrGiveBack();
        }
        wake();
    };

    const pressInMoov = (touch: boolean) => {
        inmoov?.press(touch);
        wake();
    };

    /* The easter egg: the arm knocks on the screen, from inside, then dances. */
    const play = (gesture: "knock" | "dance") => {
        companion.greet({ title: null, media: null, gesture });
        wake();
    };
    const knock = () => play("knock");
    const canPlay = () => !settingUp && rise >= 1 && painter.drawn && !offScreen() && view < 0.05
        && driver().settled && !hero.busy() && !companion.busy && !hand.onArm;

    const relayout = createRelayout({
        hero,
        boxPick,
        plans,
        settingUp: () => settingUp,
        disposed: () => disposed,
        fit: () => renderer.fit(),
        restoreArm: () => armEasing.restore(),
        draw,
        wake,
    });

    const showInMoov = async () => {
        const loaded = await loadInMoov(materials, reduceMotion);
        if (disposed) return;
        inmoov = loaded;
        const { humanoid } = loaded;
        humanoid.visible = trackFrame?.view === 1;
        scene.add(humanoid);
        // Headroom for the raised hand when it waves, with the arm still in the shot.
        framing.shots.inmoov = new THREE.Box3().setFromObject(humanoid)
            .expandByVector(new THREE.Vector3(0, 0.15, 0))
            .union(armShot);
        renderer.precompile(scene, camera, humanoid);
        timings.inmoov = performance.now() - started;
        wake();
    };

    // Before anything listens to the page.
    const planned = await inBackground(hero.layOut(false));
    // With parallel compiling, the first frame needn't stall on it either.
    await renderer.compileFirst(scene, camera);
    settingUp = false;
    enter = enterGoal();
    plans.made(planned); // phones plan with the layout

    const unlisten = [
        listen(window, "scroll", wake, { passive: true }),
        listen(window, "resize", relayout.schedule),
        listen(document, "visibilitychange", wake),
        listenToInput({ page, reduceMotion, hero, plans, pointer, inHero, hand, activate, pressInMoov, wake }),
        ...(reduceMotion ? [] : [watchForIdle({
            canPlay,
            knock,
            dance: () => play("dance"),
            stopDancing: () => companion.stop("dance"),
        })]),
    ];
    const resizeObserver = new ResizeObserver(relayout.schedule);
    resizeObserver.observe(page.frame);
    void document.fonts?.ready.then(relayout.schedule);

    draw();
    wake();

    // TEST-HOOK: RobotShowcase only exposes it in development.
    const testHook = { knock, ...createTestHook({
        page,
        camera,
        arm,
        so101,
        shoulder,
        hero,
        companion,
        boxPick,
        boxPayload,
        inmoov: () => inmoov,
        hitTest: pointer.hitTest,
        live: () => ({ enter, view, active, perch: stations.perch, drawn: painter.drawn, drawRect, lastDriver, animating: raf !== 0, timings }),
    }) };

    return {
        activate,
        testHook,
        dispose() {
            disposed = true;
            cancelAnimationFrame(raf);
            relayout.cancel();
            resizeObserver.disconnect();
            for (const stop of unlisten) stop();
            setArmOverHeader(false);
            page.frame.removeAttribute("data-landed");
            page.hint?.removeAttribute("data-shown");
            hero.clear();
            boxPick.dispose();
            disposeWorld(scene);
            renderer.dispose();
        },
    };
}
