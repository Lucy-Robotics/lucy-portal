import { useState } from "react";

import { centerX, centerY, chamferPoints, classes, CUT, delay, selectable, type CaptionText } from "../lib/diagram.ts";
import DiagramCaption from "./DiagramCaption.tsx";
import DiagramStack from "./DiagramStack.tsx";
import "../styles/diagram.css";

type NodeId =
    | "panel" | "code" | "addons"
    | "lucy" | "control" | "calibration" | "limits"
    | "emulator" | "gazebo" | "robot";

const NODE_TEXT: Record<NodeId, CaptionText> = {
    panel: {
        title: "Control Panel",
        description: "The web app: move each joint, watch the robot in 3D and calibrate it, from any browser.",
    },
    code: {
        title: "Your code",
        description: "Your scripts and apps read and drive the robot through ROS 2.",
    },
    addons: {
        title: "Addons",
        description: "Extra features you switch on when you need them, such as driving with your hand or saving poses. You can write your own.",
    },
    lucy: {
        title: "Lucy",
        description: "Lucy sits between what you use and what it runs on, so switching one never changes the other.",
    },
    control: {
        title: "Control",
        description: "Sends the commands to every joint. Many can watch, only one drives at a time.",
    },
    calibration: {
        title: "Calibration",
        description: "Teaches Lucy the zero, direction and range of each motor.",
    },
    limits: {
        title: "Joint limits",
        description: "Keeps every joint inside the range you set.",
    },
    emulator: {
        title: "Emulator",
        description: "Try Lucy on your computer, with no robot and nothing else to install.",
    },
    gazebo: {
        title: "Gazebo",
        description: "The same robot in a physics simulation, with gravity and contacts.",
    },
    robot: {
        title: "Real robot",
        description: "The SO-101 arm, the InMoov humanoid, or a robot you add yourself.",
    },
};

/* Top to bottom, three blocks each. */
const TIERS: { label: string; y: number; ids: NodeId[] }[] = [
    { label: "You use", y: 10, ids: ["panel", "code", "addons"] },
    { label: "Lucy", y: 122, ids: ["control", "calibration", "limits"] },
    { label: "It runs on", y: 234, ids: ["emulator", "gazebo", "robot"] },
];
const LUCY = { x: 134, y: 108, w: 616, h: 84 };

const NODES = TIERS.flatMap(({ y, ids }, tier) => ids.map((id, i) => ({
    id, x: 150 + i * 200, y, w: 184, h: 56, inner: tier === 1,
})));
const EDGES = NODES.filter((node) => !node.inner).map((node) => ({
    node: node.id,
    d: node.y < LUCY.y
        ? `M ${centerX(node)} ${node.y + node.h} V ${LUCY.y}`
        : `M ${centerX(node)} ${LUCY.y + LUCY.h} V ${node.y}`,
}));
const LUCY_PARTS = new Set<NodeId>(["lucy", ...TIERS[1].ids]);
const CAPTIONS = Object.values(NODE_TEXT);

export default function LucyDiagram() {
    const [active, setActive] = useState<NodeId>("lucy");

    const select = (id: NodeId) => selectable(() => setActive(id), () => setActive(id));
    const inLucy = LUCY_PARTS.has(active);

    return (
        <figure className="diagram chamfer" aria-label="How Lucy fits between what you use and what it runs on">
            {/* Desktop mode */}
            <svg viewBox="0 0 760 300" className="diagram__svg" role="presentation">
                {TIERS.map(({ label, y }) => (
                    <text key={label} x={0} y={y + 28} dominantBaseline="central" className="diagram__column">
                        {label.toUpperCase()}
                    </text>
                ))}

                {EDGES.map((edge, i) => (
                    <path
                        key={edge.node}
                        d={edge.d}
                        pathLength={1}
                        className={classes("diagram__edge", (inLucy || edge.node === active) && "is-lit")}
                        style={delay(0.3 + i * 0.08)}
                    />
                ))}

                <g
                    className={classes("diagram__node", "diagram__node--core", active === "lucy" && "is-active", inLucy && "is-lit")}
                    aria-pressed={active === "lucy"}
                    aria-label={NODE_TEXT.lucy.title}
                    {...select("lucy")}
                >
                    <polygon points={chamferPoints(LUCY, 14)} />
                </g>

                {NODES.map((node, i) => (
                    <g
                        key={node.id}
                        className={classes("diagram__node", "diagram__node--enter", node.inner && "is-inner", node.id === active && "is-active")}
                        style={delay(i * 0.06)}
                        aria-pressed={node.id === active}
                        aria-label={NODE_TEXT[node.id].title}
                        {...select(node.id)}
                    >
                        <polygon points={chamferPoints(node, CUT)} />
                        <text x={centerX(node)} y={centerY(node)} textAnchor="middle" dominantBaseline="central">
                            {NODE_TEXT[node.id].title}
                        </text>
                    </g>
                ))}
            </svg>

            {/* Responsive mode */}
            <DiagramStack
                groups={TIERS}
                chip={(id) => ({ text: NODE_TEXT[id].title, on: active === id })}
                choose={setActive}
            />

            <DiagramCaption texts={CAPTIONS} shown={NODE_TEXT[active]} hint="Hover or select a block to learn more." />
        </figure>
    );
}
