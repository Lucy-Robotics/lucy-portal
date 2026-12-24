/* Tuning for the home page robots. Metres, radians and seconds unless noted. */
import * as THREE from "three";

/* ---------------- looks ---------------- */
export const BODY_COLOR = "#2B3E50";
export const MECHANISM_COLOR = "#000000";
export const INMOOV_COLOR = "#f2f2f2";
/* InMoov's iris, and its iris and pupil radii as a share of its eyeball's radius. */
export const IRIS_COLOR = "#d4640f";
export const IRIS_SIZE = 0.45;
export const PUPIL_SIZE = 0.31;
/* Glow of an infinity resting on the floor, relative to one in hand (0..1). */
export const RESTING_GLOW = 0.35;

/* ---------------- the stage ---------------- */
/* Arm yaw at the origin (three-quarters to the viewer), and its infinity's x on the floor. */
export const ARM_YAW = Math.PI + 0.55;
export const BOX_INFINITY_X = -0.17;
/* The ground the perched arm stands on, around its base (scene/parts.ts createGround), in metres. */
export const GROUND_RADIUS = 0.14;
/* How far left of its spot the infinity slides in from. */
export const BOX_SLIDE = 0.35;
/* InMoov stands to the right, out of the arm's shot. */
export const INMOOV_X = 0.6;
export const INMOOV_HEIGHT = 1.8;
/* Camera direction, and the level one used for the phone hero. FOV in degrees. */
export const VIEW_DIRECTION = new THREE.Vector3(0, 0.38, 1).normalize();
export const LEVEL_DIRECTION = new THREE.Vector3(0, 0, 1);
export const FOV = 30;
/* Hero to Stage transition length as a share of the hero's height, and where in it the visible window starts closing (0..1). */
export const TRANSITION_SHARE = 0.5;
export const CLOSE_FROM = 0.55;
/* A robot arriving at a station (scene/track.ts) slides up by `rise` px and fades in over `time` seconds,
   like the page's [data-reveal] elements (scroll-reveal.css: 0.8s, 2.5rem). Keep the two in step. */
export const ARRIVAL = { time: 0.8, rise: 40 };
/* Away from the box, the infinity slides in beside the arm when wanted, like the box's own (BOX_SLIDE):
   from `slide` metres to its left, past the edge of InMoov's frame, over `time` (scene/appearance.ts). */
export const LOGO_APPEAR = { time: 0.6, slide: 1.2 };
/* How far past its perch a perched arm can reach, as a share of the perch's size. */
export const PERCH_OVERFLOW = 0.15;
/* How far below its perch's top the perched arm is drawn, as a share of the drawing's height. */
export const PERCH_DROP = 0.08;
/* Into the finale (scene/track.ts): the arm waits at its perch until InMoov's frame rises to it, settling into
   the frame over `close` px of scroll, done `settled` px before the frame is centred; then the camera pans
   from the arm to InMoov at `panRate` (see damp). */
export const FINALE_ENTRY = { close: 240, settled: 80, panRate: 3 };

/* ---------------- the hero ---------------- */
/* The arm at rest, shared by every plan: shoulder pan, shoulder lift, elbow and wrist flex (radians), folded with
   the gripper hanging near (-0.13, 0.14, 0.06). Solving it at load would delay the arm's first frame. */
export const REST = [0.1109, -1.7453, 0.8444, 1.658];
/* Gripper position while holding a logo. */
export const CARRY = new THREE.Vector3(-0.12, 0.27, 0);
/* Phones draw the arm bigger: base x as a share of the width, and the rest pose and carry position there. */
export const PHONE_BASE = 0.66;
export const REST_COMPACT = [-0.227, -1.7453, 0.6574, 1.658];
export const CARRY_COMPACT = new THREE.Vector3(-0.04, 0.3, 0);
/* Wide screens: the arm stands in the hero's right two thirds. Its base's x as a share of the width,
   its shoulder-to-logo height (m) drawn as this share of the screen under the header, and its max share of the width. */
export const ARM_BASE_X = 0.74;
export const LOGO_HEIGHT = 0.27;
export const ARM_HEIGHT_SHARE = 0.616;
export const ARM_MAX_WIDTH_SHARE = 0.5;
/* Wide screen hero pick: extra wrist roll, and jaws opened wider or closed tighter than measured (negative for less). */
export const HERO_ROLL = 0.2;
export const HERO_GRIPPER = { open: 0, closed: 0 };
/* Phones: how far the header logo is from the shoulder (m), which sets how big the arm is drawn (farther is smaller).
   About the longest it can reach; out of reach, the logo flies to it. */
export const HEADER_DISTANCE = 0.483;
/* Logo out of reach: stretch distances searched from the shoulder, then how long it shakes and flies to the gripper. */
export const CATCH_RANGE = { min: 0.22, max: 0.55, steps: 5 };
export const SHAKE_TIME = 0.9;
export const FLIGHT_TIME = 0.7;
/* Wrist twist meanwhile, in radians and twists per second. */
export const WRIST_TWIST = { amplitude: 0.6, rate: 2 };

/* ---------------- the arm's moves ---------------- */
/* Pick timeline marks (0..1, played backwards to put back) and its duration. */
export const APPROACH_AT = 0.3; // in front of the payload, from rest
export const CLOSE_START = 0.5;
export const ATTACH_AT = 0.64;
export const LIFT_AT = 0.8; // back at the approach, then lifts to carry
export const DURATION = 3.3;
/* Joint turn toward the cursor at the screen edges, follow speed, and joint offsets at rest when empty-handed. */
export const LOOK = { pan: 0.75, wrist: 0.95, roll: 0.25 };
export const LOOK_SPEED = 4;
export const LOOK_OFFSET = { pan: -0.7, wrist: -0.2, roll: -1.3 };
/* Offsets used instead while holding, blended in as it lifts. */
export const HOLD_OFFSET = { pan: -0.7, wrist: 0.6, roll: 0 };

/* Moved by hand (scene/grab.ts). `slop` is how far (px) the mouse goes before a press is a drag, `follow`
   how fast the arm follows it (see damp), `floor` the lowest the hand can go. */
export const GRAB = {
    joints: ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex"],
    slop: 5, follow: 14, floor: 0.02,
    // How far (m) its joints stay from the floor, the box's edges and, for its hand, its own base.
    clear: { floor: 0.015, edge: 0.04, base: 0.045 },
    // Let go, it swings on with its speed (rad/s, up to `maxSpeed`), pulled back by a spring that goes from `loose`
    // to `firm` (rad/s) over `time` seconds. `friction` below 1 lets it overshoot.
    swing: { loose: 2.2, firm: 6, time: 0.6, friction: 0.95 },
    maxSpeed: 5, // of a joint, rad/s
    posture: 2.5, // how fast it goes back to its own shape while held, so it isn't limp
    // The solver, per frame: metres per step at most, and damping against jitter at full stretch.
    iterations: 8, step: 0.04, damping: 0.03,
};

/* The box's infinity thrown by hand (scene/toss.ts). Gravity is lighter than ours, so its flight can be seen. */
export const TOSS = {
    gravity: 4, bounce: 0.55, friction: 0.35, softly: 0.12, // hits slower than `softly` (m/s) don't bounce
    inertia: 0.14, // times its width squared
    // In hand. `give` is how much the hand yields when the infinity runs into something, rather than it turning.
    follow: 22, swingDrag: 3, maxPull: 25, give: 0.3,
    maxSpeed: 3, maxSpin: 25, launchSpin: 4,
    // Shaken faster than this (m/s) as the arm is let go, it flies out of the jaws.
    escape: 0.35,
    armRadius: 0.028, armPush: 0.005, // the arm pushes it out this far (m) per step at most
    // Seconds still before it slides back (at `back`, see damp), or in play at most.
    rest: 0.3, longest: 1.8, back: 7,
};

/* ---------------- the companion ---------------- */
/* A joint offset (radians) eased in and out over [at, at + time] seconds, holding for the middle `hold` share,
   or swinging `cycles` times. "jaws" is 1 to close them on the infinity's width, -1 to open them wide. */
export type Move = { joint: string; at: number; time: number; depth: number; hold?: number; cycles?: number };
/* What the perched arm does when its feature arrives, looking at the title (or the picture) meanwhile.
   Facing the visitor ("viewer"), it turns square to the screen; `taps` are when (s) its jaws hit the glass
   from inside, and how hard (0..1). */
export type Tap = { at: number; strength: number };
export type Gesture = { look?: "title" | "media" | "viewer"; moves: Move[]; taps?: Tap[] };

const NOD: Move[] = [
    { joint: "wrist_flex", at: 0.2, time: 0.6, depth: 0.35 },
    { joint: "jaws", at: 0.55, time: 0.35, depth: 1 },
];

export const COMPANION: { greeting: Gesture; gestures: Record<string, Gesture>; wideOpen: number; blend: number } = {
    /* Features without their own gesture: a nod and a snap of the jaws. */
    greeting: { moves: [...NOD, { joint: "wrist_flex", at: 0, time: 1.6, depth: 0 }] },
    /* By feature slug (pages/Home.tsx). */
    gestures: {
        // Each joint in turn, like its slider.
        drive: { moves: [
            { joint: "shoulder_pan", at: 0.2, time: 0.7, depth: 0.45 },
            { joint: "shoulder_lift", at: 0.8, time: 0.7, depth: -0.35 },
            { joint: "elbow_flex", at: 1.4, time: 0.7, depth: 0.4 },
            { joint: "wrist_flex", at: 2, time: 0.7, depth: 0.5 },
        ] },
        // Looks at the picture, leaning in.
        "live-view": { look: "media", moves: [
            { joint: "shoulder_lift", at: 0.2, time: 2.2, depth: 0.2, hold: 0.6 },
            { joint: "wrist_flex", at: 1.2, time: 0.6, depth: 0.3 },
        ] },
        // Three poses, held in turn.
        poses: { moves: [
            { joint: "shoulder_lift", at: 0.2, time: 0.8, depth: -0.4, hold: 0.5 },
            { joint: "elbow_flex", at: 0.2, time: 0.8, depth: -0.5, hold: 0.5 },
            { joint: "shoulder_pan", at: 1, time: 0.8, depth: 0.5, hold: 0.5 },
            { joint: "wrist_flex", at: 1, time: 0.8, depth: -0.6, hold: 0.5 },
            { joint: "wrist_roll", at: 1.8, time: 0.8, depth: 1.2, hold: 0.5 },
            { joint: "jaws", at: 1.8, time: 0.8, depth: -1, hold: 0.5 },
        ] },
        // A calibration: every joint twitches both ways, base to tip.
        "hardware-config": { moves: [
            { joint: "shoulder_pan", at: 0.2, time: 0.45, depth: 0.15, cycles: 1 },
            { joint: "shoulder_lift", at: 0.6, time: 0.45, depth: 0.12, cycles: 1 },
            { joint: "elbow_flex", at: 1, time: 0.45, depth: 0.15, cycles: 1 },
            { joint: "wrist_flex", at: 1.4, time: 0.45, depth: 0.2, cycles: 1 },
            { joint: "wrist_roll", at: 1.8, time: 0.45, depth: 0.4, cycles: 1 },
            { joint: "jaws", at: 2.2, time: 0.35, depth: 1 },
        ] },
        // The easter egg (KNOCK): turns square to the visitor, raises its jaws to the glass and knocks, from
        // inside the screen: knock, knock... then winds up and bangs.
        knock: {
            look: "viewer",
            taps: [{ at: 1.75, strength: 0.45 }, { at: 2.1, strength: 0.45 }, { at: 3.1, strength: 1 }],
            moves: [
                // Opens its jaws at the visitor, like a mouth, and shuts them to knock.
                { joint: "jaws", at: 0.4, time: 1.15, depth: -0.7, hold: 0.4 },
                // Raises its forearm towards the screen, while it turns (Companion facing).
                { joint: "shoulder_lift", at: 0.4, time: 3.8, depth: 0.1, hold: 0.7 },
                { joint: "elbow_flex", at: 0.4, time: 3.8, depth: -0.55, hold: 0.7 },
                { joint: "wrist_flex", at: 0.4, time: 3.8, depth: 0.2, hold: 0.7 },
                // Knock, knock: two quick pecks at the glass, peaking on the taps.
                { joint: "shoulder_lift", at: 1.65, time: 0.2, depth: 0.28 },
                { joint: "wrist_flex", at: 1.65, time: 0.2, depth: 0.35 },
                { joint: "shoulder_lift", at: 2.0, time: 0.2, depth: 0.28 },
                { joint: "wrist_flex", at: 2.0, time: 0.2, depth: 0.35 },
                // Winds up, leaning back...
                { joint: "shoulder_lift", at: 2.35, time: 0.75, depth: -0.3, hold: 0.3 },
                { joint: "wrist_flex", at: 2.35, time: 0.75, depth: -0.35, hold: 0.3 },
                // ...and bangs.
                { joint: "shoulder_lift", at: 2.98, time: 0.24, depth: 0.5 },
                { joint: "wrist_flex", at: 2.98, time: 0.24, depth: 0.5 },
            ],
        },
        // Still alone after the knock: sways to a slow beat, claps its jaws, then takes a bow.
        dance: { moves: [
            { joint: "shoulder_pan", at: 0, time: 9, depth: 0.28, cycles: 2 },
            { joint: "wrist_roll", at: 0.4, time: 9, depth: 0.45, cycles: 2 },
            { joint: "shoulder_lift", at: 0, time: 9, depth: 0.1, cycles: 4 },
            { joint: "elbow_flex", at: 0.25, time: 9, depth: 0.14, cycles: 4 },
            { joint: "wrist_flex", at: 0.5, time: 9, depth: 0.2, cycles: 4 },
            { joint: "jaws", at: 4.2, time: 0.6, depth: -0.4 },
            { joint: "jaws", at: 4.9, time: 0.6, depth: -0.4 },
            { joint: "shoulder_lift", at: 9.3, time: 2.4, depth: 0.15, hold: 0.3 },
            { joint: "wrist_flex", at: 9.4, time: 2.3, depth: 0.4, hold: 0.3 },
        ] },
        // Reaches out, jaws open, as if to plug into something.
        "open-portable": { moves: [
            { joint: "shoulder_lift", at: 0.2, time: 1.8, depth: 0.45, hold: 0.4 },
            { joint: "elbow_flex", at: 0.2, time: 1.8, depth: 0.5, hold: 0.4 },
            { joint: "jaws", at: 0.6, time: 1, depth: -1, hold: 0.3 },
        ] },
    },
    /* Past the infinity's width, in radians, when the jaws open wide. */
    wideOpen: 0.9,
    /* Seconds a greeting cut short by the next one takes to ease out, instead of snapping back. */
    blend: 0.4,
};

/* ---------------- InMoov ---------------- */
/* Head turn at the screen edges, and follow speed. */
export const HEAD_TURN = { yaw: 0.32, pitch: 0.12, roll: 0.06 };
export const HEAD_LOOK_SPEED = 2.5;
/* Arms down, palms towards the thighs (each wrist's turn) and fingers a little bent (each joint), in radians.
   The hand that waves keeps the share `waving` of the bend. */
export const RELAXED = {
    wrist: { left: -1.2, right: 1.2 },
    fingers: { thumb: 0.12, index: 0.16, majeure: 0.2, ring: 0.24, pinky: 0.27 },
    waving: 0.35,
};
/* The wave (radians unless noted). */
export const WAVE = {
    // The raised right arm: forward, sideways, and the elbow's bend.
    raise: { forward: 1.7, side: 0.3, elbow: 1.1 },
    // Wrist roll turning the palm to the viewer (the joint turns freely), done once the arm is this much raised (0..1).
    palmRoll: 2.05,
    palmRollBy: 0.714,
    // The hand's swing side to side: its centre, amplitude and number of waves.
    swing: { center: -0.3, amplitude: 0.25, count: 3 },
    time: 3.4, // seconds
};

/* InMoov's easter egg (sixSeven.ts): this many `presses` `within` so many ms set it off (a finger is slower than a
   mouse), then it lasts as long as there are `keep` per second. It beats `tempo` times per press, up to `fastest`
   per second. Angles in radians. */
export const SIX_SEVEN = {
    presses: { mouse: 20, touch: 5 }, within: 3000,
    elbow: { base: 1.1, bob: 0.42 }, shoulder: { base: 0.2, bob: 0.22 }, side: 0.22, sway: 0.1,
    keep: 4, tempo: 0.4, fastest: 6,
    blend: 0.4, // seconds in and out
};

/* ---------------- timing and input ---------------- */
/* Rise into view on load. */
export const RISE_TIME = 0.8;
/* After a click, how long in ms a robot keeps facing the camera once its animation ends. */
export const ATTENTION_TIME = 2500;
export const ARM_ATTENTION_TIME = 800; // the arm returns to the cursor sooner
/* The easter egg: after `idle` ms with no sign of the visitor, the arm knocks on the screen, then dances until
   they are back (COMPANION knock and dance). */
/* Turning to the visitor, it stops `aside` radians short of square to the screen, so its shape still reads. */
export const KNOCK = { idle: 20_000, aside: 0.35 };
/* Click slop in px, so a click between thin parts still counts. */
export const HIT_SLOP = 20;
