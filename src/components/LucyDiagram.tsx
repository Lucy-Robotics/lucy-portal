import { useState } from "react";

import { centerX, centerY, chamferPoints, classes, CUT, delay, selectable, type Box, type CaptionText } from "../lib/diagram.ts";
import DiagramCaption from "./DiagramCaption.tsx";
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
        description: "Step-by-step guide, and automatic detection of calibrated robots.",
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
const TIERS: { label: string; ids: NodeId[] }[] = [
    { label: "You use", ids: ["panel", "code", "addons"] },
    { label: "Lucy", ids: ["control", "calibration", "limits"] },
    { label: "It runs on", ids: ["emulator", "gazebo", "robot"] },
];

type Layout = {
    name: "wide" | "narrow";
    size: { w: number; h: number };
    lucy: Box;
    /* The blocks' size, the first one's x, and from one to the next. */
    block: { x: number; w: number; h: number; step: number };
    /* Each tier's blocks' top, and its label's middle. */
    tiers: { y: number; label: number }[];
    labelX: number;
    /* Between a title's lines, a word each; without it, titles stay on one line. */
    leading?: number;
};

const LAYOUTS: Layout[] = [
    {
        name: "wide",
        size: { w: 760, h: 300 },
        lucy: { x: 134, y: 108, w: 616, h: 84 },
        block: { x: 150, w: 184, h: 56, step: 200 },
        tiers: [{ y: 10, label: 38 }, { y: 122, label: 150 }, { y: 234, label: 262 }],
        labelX: 0,
    },
    {
        name: "narrow",
        size: { w: 340, h: 300 },
        lucy: { x: 1, y: 96, w: 338, h: 94 },
        block: { x: 12, w: 100, h: 48, step: 108 },
        tiers: [{ y: 22, label: 8 }, { y: 130, label: 114 }, { y: 218, label: 284 }],
        labelX: 12,
        leading: 17,
    },
];

const LUCY_PARTS = new Set<NodeId>(["lucy", ...TIERS[1].ids]);
const CAPTIONS = Object.values(NODE_TEXT);

function Drawing({ layout, active, setActive }: { layout: Layout; active: NodeId; setActive: (id: NodeId) => void }) {
    const { name, size, lucy, block, tiers, labelX, leading } = layout;
    const select = (id: NodeId) => selectable(() => setActive(id), () => setActive(id));
    const inLucy = LUCY_PARTS.has(active);

    const nodes = TIERS.flatMap(({ ids }, tier) => ids.map((id, i) => ({
        id, x: block.x + i * block.step, y: tiers[tier].y, w: block.w, h: block.h, inner: tier === 1,
    })));
    const edges = nodes.filter((node) => !node.inner).map((node) => ({
        node: node.id,
        d: node.y < lucy.y
            ? `M ${centerX(node)} ${node.y + node.h} V ${lucy.y}`
            : `M ${centerX(node)} ${lucy.y + lucy.h} V ${node.y}`,
    }));

    return (
        <svg viewBox={`0 0 ${size.w} ${size.h}`} className={`diagram__svg diagram__svg--${name}`} role="presentation">
            {edges.map((edge, i) => (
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
                <polygon points={chamferPoints(lucy, 14)} />
            </g>

            {TIERS.map(({ label }, tier) => (
                <text key={label} x={labelX} y={tiers[tier].label} dominantBaseline="central" className="diagram__column">
                    {label.toUpperCase()}
                </text>
            ))}

            {nodes.map((node, i) => {
                const { title } = NODE_TEXT[node.id];
                const lines = leading ? title.split(" ") : [title];
                return (
                    <g
                        key={node.id}
                        className={classes("diagram__node", "diagram__node--enter", node.inner && "is-inner", node.id === active && "is-active")}
                        style={delay(i * 0.06)}
                        aria-pressed={node.id === active}
                        aria-label={title}
                        {...select(node.id)}
                    >
                        <polygon points={chamferPoints(node, CUT)} />
                        {lines.map((line, n) => (
                            <text
                                key={line}
                                x={centerX(node)}
                                y={centerY(node) + (n - (lines.length - 1) / 2) * (leading ?? 0)}
                                textAnchor="middle"
                                dominantBaseline="central"
                            >
                                {line}
                            </text>
                        ))}
                    </g>
                );
            })}
        </svg>
    );
}

export default function LucyDiagram() {
    const [active, setActive] = useState<NodeId>("lucy");

    return (
        <figure className="diagram chamfer" aria-label="How Lucy fits between what you use and what it runs on">
            {/* The styles show the one that fits the screen. */}
            {LAYOUTS.map((layout) => <Drawing key={layout.name} layout={layout} active={active} setActive={setActive} />)}

            <DiagramCaption texts={CAPTIONS} shown={NODE_TEXT[active]} hint="Hover or select a block to learn more." />
        </figure>
    );
}
