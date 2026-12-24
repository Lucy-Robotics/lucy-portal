/* The easter egg: pressed like mad, InMoov does the "six seven": palms up, hands bobbing in turn,
   as fast as the presses and for as long as they keep coming. */
import { RELAXED, SIX_SEVEN } from "./config.ts";
import { damp, lerp, smoothstep } from "./math.ts";

type Joints = Record<string, { angle: number; setJointValue(value: number): unknown }>;

const REST: Record<string, number> = {
    left_wrist_z_link_joint: RELAXED.wrist.left,
    right_wrist_z_link_joint: RELAXED.wrist.right,
};

/* The arms' and chest's joints, `beat` going from -1 (right hand up) to 1 (left hand up). */
const poseAt = (beat: number): Record<string, number> => {
    const { elbow, shoulder, side, sway } = SIX_SEVEN;
    const arm = (name: string, up: number) => ({
        [`${name}_shoulder_x_link_joint`]: shoulder.base + shoulder.bob * up,
        [`${name}_shoulder_y_link_joint`]: side,
        [`${name}_shoulder_z_link_joint`]: 0,
        [`${name}_elbow_x_link_joint`]: elbow.base + elbow.bob * up,
        [`${name}_wrist_z_link_joint`]: 0,
    });
    return { ...arm("left", beat), ...arm("right", -beat), "i01.torso.topStom_link_joint": sway * beat };
};

/* How far back the presses are counted to tell their speed, in ms. */
const RECENT = 800;

export function createSixSeven(joints: Joints) {
    const names = Object.keys(poseAt(0)).filter((name) => joints[name]);
    const atRest = new Map(names.map((name) => [name, REST[name] ?? 0]));
    let presses: number[] = []; // their times, in ms
    let on = false;
    let level = 0; // 0 out of it, 1 fully in
    let speed = 0; // beats per second
    let phase = 0; // beats so far
    let from = atRest; // the pose it blends with

    const playing = () => on || level > 0;
    const pressesPerSecond = (now: number) => presses.filter((at) => now - at <= RECENT).length / (RECENT / 1000);

    return {
        get playing() {
            return playing();
        },

        /* A press at `now` (ms). Returns true if it plays, or has just been set off. */
        press(now: number, touch = false) {
            presses = [...presses, now].filter((at) => now - at <= SIX_SEVEN.within);
            const enough = presses.length >= SIX_SEVEN.presses[touch ? "touch" : "mouse"];
            if (!playing() && enough && pressesPerSecond(now) >= SIX_SEVEN.keep) {
                on = true;
                phase = 0;
                speed = pressesPerSecond(now) * SIX_SEVEN.tempo;
                from = new Map(names.map((name) => [name, joints[name].angle]));
            }
            return playing();
        },

        /* Returns true while it plays. */
        update(dt: number, now: number) {
            if (!playing()) return false;
            const rate = pressesPerSecond(now);
            on = rate >= SIX_SEVEN.keep;
            speed = damp(speed, Math.min(rate * SIX_SEVEN.tempo, SIX_SEVEN.fastest), 5, dt);
            phase += speed * dt;
            level = on ? Math.min(1, level + dt / SIX_SEVEN.blend) : Math.max(0, level - dt / SIX_SEVEN.blend);
            if (level === 1) from = atRest;
            if (!playing()) presses = [];
            const pose = poseAt(Math.sin(2 * Math.PI * phase));
            for (const name of names) joints[name].setJointValue(lerp(from.get(name)!, pose[name], smoothstep(level, 0, 1)));
            return true;
        },
    };
}
