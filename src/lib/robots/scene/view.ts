import * as THREE from "three";

import { ARRIVAL, BOX_SLIDE, CLOSE_FROM, FOV, LOGO_APPEAR, RESTING_GLOW } from "../config.ts";
import { degToRad, easeOutCubic, smoothstep } from "../math.ts";
import type { So101PickDemo } from "../so101PickDemo.ts";
import type { Framing } from "./framing.ts";
import { glowArea, glowReach, logoGlow, rgbOf } from "./glow.ts";
import type { SceneRenderer } from "./renderer.ts";
import type { TrackFrame } from "./track.ts";
import { chamferedClip, HIDDEN, lerpRect, screenBounds, toRect, toScreen, viewHeight, viewWidth, type Rect } from "./screen.ts";
import type { createWorld } from "./world.ts";

type ViewScene = {
    container: HTMLElement;
    page: { frame: HTMLElement; header: HTMLElement | null; glow: HTMLElement; hint: HTMLElement | null };
    world: ReturnType<typeof createWorld>;
    camera: THREE.PerspectiveCamera;
    framing: Framing;
    renderer: SceneRenderer;
    boxPick: So101PickDemo;
    accent: string;
    humanoid: () => THREE.Object3D | null;
    /* The box's infinity away from the box: 0 gone, 1 there (scene/appearance.ts). */
    appear: () => number;
    /* The box's infinity is being played with (scene/toss.ts), which places it. */
    tossed: () => boolean;
};

export type ViewFrame = {
    enter: number;
    rise: number; // 0 -> 1 as the robots rise into view on load
    view: number;
    heroRect: Rect;
    chamferSize: number;
    compact: boolean;
    hintShown: boolean;
    hintAt: { x: number; y: number };
    /* Read once landed. */
    track: TrackFrame | null;
    /* 0 -> 1 as the robot slides into a station it just reached. */
    arrival: number;
};

// Scratch space for the per-frame maths.
const rest = new THREE.Vector3();
const inBox = new THREE.Vector3();
const turn = new THREE.Quaternion();

export function createView(s: ViewScene) {
    const { page, camera, boxPick } = s;
    const { scene, ground, grid, inmoovGrid, boxInfinity, boxPayload, heroPayload } = s.world;
    const glowRgb = rgbOf(s.accent);
    let drawn = false; // the last frame put something on screen
    let pinned = false; // the box's infinity is placed to stay in the box (pinToBox)
    let away = false; // the arm and the box's infinity are away from the box, which is off screen
    let slid = false; // the box's infinity is slid aside by its appearance

    /* With the drawing elsewhere, places the box's infinity (at rest at `rest`) where it shows in the box
       just as in the box's own shot: same spot and size on screen, at the same depth, turned with the camera.
       Call with the camera framed for the box; it is framed for `drawRect` on return. */
    const pinToBox = (rest: THREE.Vector3, box: Rect, drawRect: Rect, frame: () => void) => {
        const group = boxPayload.group;
        inBox.copy(rest).applyMatrix4(camera.matrixWorldInverse);
        const depth = -inBox.z;
        // Where it shows on screen, in the box's shot.
        const { x, y } = toScreen(rest, camera, box);
        turn.copy(camera.quaternion).invert();
        frame();
        // The same spot in the drawing's shot.
        const ndcX = (x - drawRect.left) / drawRect.width * 2 - 1;
        const ndcY = 1 - (y - drawRect.top) / drawRect.height * 2;
        const tan = Math.tan(degToRad(FOV / 2));
        group.position.set(ndcX * depth * tan * camera.aspect, ndcY * depth * tan, -depth).applyMatrix4(camera.matrixWorld);
        group.quaternion.copy(camera.quaternion).multiply(turn);
        group.scale.setScalar(box.height / drawRect.height);
        pinned = true;
    };

    /* "Click me!" above the arm while it waits in the hero. */
    const placeHint = ({ hintShown, hintAt }: ViewFrame) => {
        if (!page.hint) return;
        page.hint.style.setProperty("--arm-x", `${hintAt.x.toFixed(1)}px`);
        page.hint.style.setProperty("--arm-top", `${hintAt.y.toFixed(1)}px`);
        page.hint.toggleAttribute("data-shown", hintShown);
    };

    return {
        get drawn() {
            return drawn;
        },

        /* The arm stands away from the box, off screen: the infinity is only there when it appears. */
        get away() {
            return away;
        },

        draw(f: ViewFrame): Rect {
            const { enter } = f;
            const landed = enter >= 1;
            const height = viewHeight();
            // Read the layout before writing to the page (no forced reflow).
            const box = toRect(page.frame.getBoundingClientRect());
            const headerBottom = page.header?.getBoundingClientRect().bottom ?? 0;
            const settle = smoothstep(enter, 0, 0.8);
            const track = landed ? f.track : null;
            const drawRect = track ? { ...track.drawRect } : lerpRect(f.heroRect, box, settle);
            // Rises into view on load, from just under the screen so it shows at once.
            drawRect.top += (1 - f.rise) ** 3 * (height - f.hintAt.y);
            // Sliding into a station it just reached, or fading in (or out) along the scroll.
            const arrived = track ? easeOutCubic(f.arrival) * track.reveal : 1;
            drawRect.top += (1 - arrived) * ARRIVAL.rise;
            const level = f.compact ? 1 - settle : 0;
            const frame = () => s.framing.place(landed ? f.view : 0, drawRect.width / drawRect.height, level);

            // Slides in and lights up as the arm settles, unless the arm brought one (lit already).
            // Once the arm has left the box, it stays there, and goes with it.
            const held = boxPick.state.holding;
            const arrive = held ? 1 : smoothstep(enter, 0.35, 0.95);
            const left = !held && track !== null && !track.boxed;
            const boxOnScreen = box.top + box.height > headerBottom && box.top < height;
            away = track !== null && !track.boxed && !boxOnScreen;
            const appear = away && !held ? s.appear() : 1;
            boxPayload.shown = arrive > 0 && (!left || boxOnScreen || appear > 0);
            boxPayload.setGlow(held ? 1 : smoothstep(enter, 0.55, 1));
            const group = boxPayload.group;
            if ((pinned && !(left && boxOnScreen)) || (slid && !away && !held)) {
                group.position.copy(boxInfinity);
                group.quaternion.identity();
                group.scale.setScalar(1);
                pinned = slid = false;
            }
            // Away, it slides in beside the arm like the box's own (and back out, once put down).
            const slide = away && !held ? (1 - easeOutCubic(appear)) * LOGO_APPEAR.slide : (1 - arrive) * BOX_SLIDE;
            slid = away && !held && appear < 1;
            rest.copy(boxInfinity).setX(boxInfinity.x - slide);
            if (!held && boxPick.idle && !s.tossed()) group.position.x = rest.x;
            if (left && boxOnScreen && boxPick.idle) {
                s.framing.place(0, box.width / box.height);
                pinToBox(rest, box, drawRect, frame);
            } else frame();
            const humanoid = s.humanoid();
            // Only in his frame, as the camera pans to him and back.
            if (humanoid) humanoid.visible = f.view > 0 && track?.clipRect != null;
            // Only standing by the features: the box and the hero frame the arm well enough.
            ground.visible = track !== null && !track.boxed && f.view < 0.5;
            // Only in the box, fading in once the visible area has nearly closed on it.
            grid.material.opacity = !track || track.boxed ? smoothstep(enter, 0.85, 1) : 0;
            grid.visible = grid.material.opacity > 0;
            // InMoov's own, as the camera pans to him.
            inmoovGrid.material.opacity = track?.clipRect && !track.boxed ? smoothstep(f.view, 0.2, 1) : 0;
            inmoovGrid.visible = inmoovGrid.material.opacity > 0;
            page.frame.toggleAttribute("data-landed", landed);

            const screen: Rect = { left: -1, top: -1, width: viewWidth() + 2, height: height + 2 };
            let clip = "none";
            if (track) {
                // Perched, the arm has the whole screen below the header; framed, it's clipped to the frame.
                clip = chamferedClip(track.clipRect ?? screen, track.chamfer, f.chamferSize, headerBottom);
            } else if (enter > 0) {
                const close = smoothstep(enter, CLOSE_FROM, 1);
                clip = chamferedClip(lerpRect(screen, box, close), close, f.chamferSize, headerBottom);
            }
            const layers = [s.container, page.glow];
            if (track && !track.onScreen) clip = HIDDEN;
            const opacity = arrived < 1 ? String(arrived) : "";
            for (const layer of layers) {
                layer.style.clipPath = clip;
                layer.style.opacity = opacity;
            }
            if (clip === HIDDEN) {
                page.hint?.removeAttribute("data-shown");
                drawn = false;
                return drawRect; // scrolled out of sight, nothing to draw
            }
            // Phones: pinned to the page, so they scroll with the box, but for the arm standing over the features.
            // shortcut: drawing at the very end of the page would lengthen it.
            const fixed = f.compact && track?.fixed;
            const top = f.compact && !fixed ? `${window.scrollY}px` : "";
            for (const layer of layers) {
                layer.style.position = fixed ? "fixed" : "";
                layer.style.top = top;
            }

            // Measured before the camera gets its view offset for drawing.
            scene.updateMatrixWorld();
            placeHint(f);
            const payloads = [boxPayload, heroPayload].filter(({ shown }) => shown);
            // Like the page logo's glow, reach follows on-screen size; full when held or flying, dim at rest.
            let glowFilter = "none";
            let area: Rect | null = null;
            if (payloads.length) {
                const lead = payloads.includes(heroPayload) ? heroPayload : boxPayload;
                const bounds = screenBounds(lead.infinity, camera, drawRect);
                const size = Math.max(8, bounds.right - bounds.left);
                const strength = lead === heroPayload || boxPick.state.holding || s.tossed() ? 1 : RESTING_GLOW;
                glowFilter = logoGlow(size, strength, glowRgb);
                // Room for the wider shadow to fade out entirely.
                const margin = Math.ceil(3 * glowReach(size).far) + 4;
                area = glowArea(payloads.map(({ infinity }) => screenBounds(infinity, camera, drawRect)), margin, viewWidth(), height);
            }

            drawn = true;
            s.renderer.render({
                scene,
                camera,
                drawRect,
                glowArea: area,
                glowFilter,
            });
            return drawRect;
        },
    };
}
