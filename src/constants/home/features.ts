/* The home page's features, in page order. The slug also names the feature's picture (src/assets/features)
   and what the robot arm does beside it (config.ts, COMPANION.gestures). */
export const FEATURES: { slug: string; title: string; description: string }[] = [
    {
        slug: "effort",
        title: "See what your robot feels",
        description:
            "Every part lights up with the effort of its motors, live on the 3D model. Spot a strained joint or a hot motor at a glance.",
    },
    {
        slug: "drive",
        title: "Drive it your way",
        description:
            "Precise sliders for every joint, or your own hand: MediaPipe reads it through the webcam and maps each finger to the robot.",
    },
    {
        slug: "live-view",
        title: "See it live",
        description:
            "A 3D twin in your browser mirrors every move of the real robot. Everyone can watch, only one drives.",
    },
    {
        slug: "poses",
        title: "Save poses, play animations",
        description:
            "Save, name, load and delete robot poses, then sequence them into animations.",
    },
    {
        slug: "hardware-config",
        title: "Configure your hardware",
        description:
            "Edit boards, sensors and per-actuator offsets, inversions and limits in our custom editor, then flash it directly into the simulation or the robot.",
    },
    {
        slug: "any-robot",
        title: "More than arms",
        description:
            "The same control panel drives a car: gamepad in hand, its camera live on screen.",
    },
    {
        slug: "open-portable",
        title: "Extend it anywhere",
        description:
            "Plug in your own code, addons and robots. Switch backend, keep everything else: the emulator, Gazebo and the real robot take the same commands.",
    },
];
