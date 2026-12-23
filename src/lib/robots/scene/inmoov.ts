import * as THREE from "three";

import { HEAD_TURN } from "../config.ts";
import { InMoovWave } from "../inmoovWave.ts";
import { clamp } from "../math.ts";
import { ROBOT_ASSETS } from "../robotAssets.ts";
import { loadRobot } from "../robotModel.ts";
import { createSixSeven } from "../sixSeven.ts";
import { loadHat, wearHat } from "./inmoovLook.ts";
import { standInMoov, type Materials } from "./parts.ts";

export async function loadInMoov(materials: Materials, reduceMotion: boolean) {
    const [robot, hat] = await Promise.all([
        loadRobot(ROBOT_ASSETS.inmoov.urdf, ROBOT_ASSETS.inmoov.glb, () => materials.inmoov),
        loadHat(),
    ]);
    const head = robot.links["i01.head.rothead_link"];
    const humanoid = standInMoov(robot);
    wearHat(head, hat);
    const wave = new InMoovWave(robot);
    const sixSeven = createSixSeven(robot.joints);
    return {
        robot,
        humanoid,
        head,
        get greeting() {
            return wave.waving || sixSeven.playing;
        },
        greet() {
            if (!sixSeven.playing) wave.wave();
        },
        press(touch: boolean) {
            if (sixSeven.press(performance.now(), touch)) wave.cut();
        },
        setLook: (look: { x: number; y: number } | null) => wave.setLook(look),
        /* Returns true while anything still moves. */
        update(dt: number) {
            const moving = wave.update(dt, { instant: reduceMotion });
            return sixSeven.update(dt, performance.now()) || moving;
        },
        lookAt(camera: THREE.Camera) {
            const from = head.getWorldPosition(new THREE.Vector3());
            const to = camera.position.clone().sub(from);
            const yaw = Math.atan2(to.x, to.z);
            const pitch = Math.atan2(to.y, Math.hypot(to.x, to.z));
            return { x: clamp(yaw / HEAD_TURN.yaw, -1, 1), y: clamp(pitch / HEAD_TURN.pitch, -1, 1) };
        },
    };
}
