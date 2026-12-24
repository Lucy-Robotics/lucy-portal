/* The easter egg: left alone long enough, the arm turns to the visitor and knocks on the screen, from inside,
   then dances. Any sign of the visitor stops the dance and starts the wait again. */
import * as THREE from "three";

import { listen } from "../../listen.ts";
import { KNOCK } from "../config.ts";

const ACTIVITY = ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchstart"];
/* When the arm isn't free right then (busy, out of sight), how soon it tries again, in ms. */
const RETRY_MS = 2000;

type KnockScene = {
    /* The arm is on screen, at rest and free to move. */
    canPlay: () => boolean;
    knock: () => void;
    dance: () => void;
    stopDancing: () => void;
};

/* Starts watching; returns what stops it. */
export function watchForIdle(s: KnockScene) {
    let last = performance.now();
    let knocked = false;
    let timer = 0;

    const check = () => {
        const left = last + KNOCK.idle - performance.now();
        if (left > 0) timer = window.setTimeout(check, left);
        else if (document.hidden || !s.canPlay()) timer = window.setTimeout(check, RETRY_MS);
        else {
            if (knocked) s.dance();
            else s.knock();
            knocked = true;
            timer = window.setTimeout(check, RETRY_MS);
        }
    };
    const onActivity = () => {
        last = performance.now();
        if (knocked) {
            knocked = false;
            s.stopDancing();
            window.clearTimeout(timer);
            timer = window.setTimeout(check, KNOCK.idle);
        }
    };

    const unlisten = ACTIVITY.map((type) => listen(window, type, onActivity, { passive: true, capture: true }));
    timer = window.setTimeout(check, KNOCK.idle);
    return () => {
        window.clearTimeout(timer);
        for (const stop of unlisten) stop();
    };
}

/* A tap on the glass at a point on screen (px), `strength` 0..1: a chamfered ring spreads from it, wider and
   thicker for a hard one, and the screen shakes. */
export function hitGlass(x: number, y: number, strength: number) {
    const mark = document.createElement("div");
    mark.className = "robot-tap";
    mark.setAttribute("aria-hidden", "true");
    mark.style.left = `${x.toFixed(1)}px`;
    mark.style.top = `${y.toFixed(1)}px`;
    mark.style.setProperty("--strength", String(strength));
    mark.classList.toggle("robot-tap--hard", strength >= 0.8);
    document.body.append(mark);
    window.setTimeout(() => mark.remove(), 1000);
    shake(strength);
}

/* What shakes on a tap: the page and the robots drawn over it, together. */
const SHAKEN = ".header, .home, .robot-layer, .robot-glow, .robot-tap";

/* The screen jolts away from the tap and settles, like a monitor knocked from inside. */
function shake(strength: number) {
    const amplitude = 3 + 9 * strength; // px
    const steps = [1, -0.75, 0.5, -0.3, 0.15, 0];
    const keyframes = steps.map((k, i) => ({
        translate: `${(k * amplitude * (i % 2 ? 0.6 : -0.4)).toFixed(1)}px ${(k * amplitude).toFixed(1)}px`,
    }));
    for (const element of document.querySelectorAll<HTMLElement>(SHAKEN)) {
        element.animate([{ translate: "0 0" }, ...keyframes], { duration: 260 + 220 * strength, easing: "ease-out" });
    }
}

/* Turns the arm square to the screen: the pan that points its reach (shoulder to jaws) at the camera. */
export function createFacing(arm: {
    pan: { angle: number; setJointValue(value: number): unknown };
    shoulder: THREE.Object3D;
    reach: () => THREE.Vector3; // where the jaws are, in world space
    camera: THREE.Camera;
}) {
    let forward: THREE.Vector3 | null = null; // the reach's direction in the shoulder's frame, at rest
    let sign = 0; // which way a positive pan turns the reach, about the vertical
    const toCamera = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    const origin = new THREE.Vector3();
    const wrap = (angle: number) => THREE.MathUtils.euclideanModulo(angle + Math.PI, 2 * Math.PI) - Math.PI;
    const aheadYaw = () => {
        arm.shoulder.updateWorldMatrix(true, false);
        ahead.copy(forward!).transformDirection(arm.shoulder.matrixWorld);
        return Math.atan2(ahead.x, ahead.z);
    };

    return {
        /* With the arm posed this frame, `weight` 0..1 of the way to facing the camera. */
        apply(weight: number) {
            if (weight <= 0) {
                forward = null;
                return;
            }
            arm.shoulder.updateWorldMatrix(true, false);
            arm.shoulder.getWorldPosition(origin);
            // Measured once per knock, before it raises its forearm and the reach gets short.
            forward ??= arm.shoulder.worldToLocal(arm.reach().clone()).normalize();
            if (!sign) {
                const before = aheadYaw();
                arm.pan.setJointValue(arm.pan.angle + 0.1);
                sign = Math.sign(wrap(aheadYaw() - before)) || 1;
                arm.pan.setJointValue(arm.pan.angle - 0.1);
            }
            toCamera.copy(arm.camera.position).sub(origin);
            const square = wrap(Math.atan2(toCamera.x, toCamera.z) - aheadYaw());
            // Short of square, on the side it turns from.
            const turn = Math.sign(square) * Math.max(0, Math.abs(square) - KNOCK.aside);
            arm.pan.setJointValue(arm.pan.angle + sign * weight * turn);
        },
    };
}
