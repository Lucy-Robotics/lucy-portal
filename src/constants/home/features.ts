import {
    HiOutlineAdjustmentsHorizontal,
    HiOutlineCodeBracket,
    HiOutlineCog6Tooth,
    HiOutlineCube,
    HiOutlineFilm,
    HiOutlineUsers,
} from "react-icons/hi2";

import type { Icon } from "../../types/icon.ts";

/* The home page's features, in page order. The slug also names the feature's picture (src/assets/features)
   and what the robot arm does beside it (config.ts, COMPANION.gestures). */
export const FEATURES: { slug: string; icon: Icon; title: string; description: string }[] = [
    {
        slug: "drive",
        icon: HiOutlineAdjustmentsHorizontal,
        title: "Drive it your way",
        description:
            "Precise sliders for every joint, or your own hand: MediaPipe reads it through the webcam and maps each finger to the robot. In Gazebo or on hardware.",
    },
    {
        slug: "live-view",
        icon: HiOutlineCube,
        title: "See it live",
        description:
            "An in-browser 3D twin mirrors the robot in real time, next to its camera feed with FPS and latency metrics.",
    },
    {
        slug: "poses",
        icon: HiOutlineFilm,
        title: "Save poses, play animations",
        description:
            "Save, name, load and delete robot poses, then sequence them into animations.",
    },
    {
        slug: "hardware-config",
        icon: HiOutlineCog6Tooth,
        title: "Configure your hardware",
        description:
            "Edit boards, sensors and per-actuator offsets, inversions and limits in our custom editor, then flash it directly into the simulation or the robot.",
    },
    {
        slug: "multi-client",
        icon: HiOutlineUsers,
        title: "Share the view, keep one driver",
        description:
            "Connect from multiple browsers simultaneously. Share live telemetry and visualizations while maintaining exclusive control for a single operator.",
    },
    {
        slug: "open-portable",
        icon: HiOutlineCodeBracket,
        title: "Extend it anywhere",
        description:
            "Lucy handles the hardware abstraction: web interfaces, scripts and custom clients plug in through documented ROS 2 topics, services and actions. One Pixi environment runs it on laptops and edge devices alike.",
    },
];
