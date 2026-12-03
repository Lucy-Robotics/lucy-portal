import { HiOutlineCodeBracketSquare, HiOutlineComputerDesktop, HiOutlineCpuChip } from "react-icons/hi2";

import type { Icon } from "../../types/icon.ts";

/* Lucy's key points, under "What is Lucy". */
export const POINTS: { icon: Icon; title: string; text: string }[] = [
    { icon: HiOutlineCodeBracketSquare, title: "Open source", text: "GPLv3, built in the open." },
    { icon: HiOutlineCpuChip, title: "Simulation & hardware", text: "Same code in Gazebo or on the robot." },
    { icon: HiOutlineComputerDesktop, title: "Multiplatform", text: "Runs on Linux, macOS and Windows." },
];
