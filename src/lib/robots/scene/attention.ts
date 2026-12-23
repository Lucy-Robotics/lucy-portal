/* Where the robots look: at the cursor, at the feature the arm greets, or at the visitor for a while
   after a click (holding the pose instead of following the cursor). */
import * as THREE from "three";

import { ARM_ATTENTION_TIME, ATTENTION_TIME } from "../config.ts";
import type { loadInMoov } from "./inmoov.ts";
import type { createCompanion } from "./companion.ts";
import type { createPointer } from "./pointer.ts";
import type { So101PickDemo } from "../so101PickDemo.ts";
import { inMotion } from "./inMotion.ts";

type AttentionScene = {
    camera: THREE.Camera;
    shoulder: THREE.Object3D;
    pointer: ReturnType<typeof createPointer>;
    companion: ReturnType<typeof createCompanion>;
    inmoov: () => Awaited<ReturnType<typeof loadInMoov>> | null;
    /* The box's infinity on screen while it is played with. */
    tossed: () => { x: number; y: number } | null;
    reduceMotion: boolean;
};

export function createAttention(s: AttentionScene) {
    // Until when each robot attends to the visitor rather than the cursor.
    let arm = 0;
    let inmoov = 0;

    return {
        /* After a click the visitor, not the cursor, has the robot's attention. */
        notice(robot: "so101" | "inmoov") {
            if (robot === "inmoov") inmoov = performance.now() + ATTENTION_TIME;
            else arm = performance.now() + ARM_ATTENTION_TIME;
        },

        /* Still attending at `time`: the loop keeps going so the robot turns back to the cursor on its own. */
        busy(time: number) {
            return time < arm + 50 || time < inmoov + 50;
        },

        aim(time: number, pick: So101PickDemo) {
            const hovered = s.pointer.hovered();
            if (inMotion(pick)) arm = time + ARM_ATTENTION_TIME;
            if (s.reduceMotion) return;
            // After a click the arm holds its pose (presenting the logo) instead of following the cursor.
            const greeted = s.companion.lookingAt;
            const tossed = s.tossed();
            if (tossed) pick.setLook(s.pointer.lookFrom(s.shoulder, tossed));
            else if (time < arm) pick.setLook(null);
            // Straight out of the screen: the cursor right in front of its shoulder.
            else if (s.companion.lookingAtViewer) pick.setLook({ x: 0, y: 0 });
            else if (greeted) {
                const seen = greeted.getBoundingClientRect();
                pick.setLook(s.pointer.lookFrom(s.shoulder, { x: seen.left + seen.width / 2, y: seen.top + seen.height / 2 }));
            } else if (hovered !== "so101") pick.setLook(s.pointer.lookFrom(s.shoulder));
            // While waving and a little after, InMoov looks the visitor in the eyes.
            const humanoid = s.inmoov();
            if (humanoid?.wave.waving) inmoov = time + ATTENTION_TIME;
            if (humanoid && time < inmoov) humanoid.wave.setLook(humanoid.lookAt(s.camera));
            else if (humanoid && hovered !== "inmoov") humanoid.wave.setLook(s.pointer.lookFrom(humanoid.head));
        },
    };
}
