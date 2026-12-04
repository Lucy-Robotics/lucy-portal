import { useState, type CSSProperties, type Ref } from "react";
import { HiOutlineChevronDown } from "react-icons/hi2";

import "../styles/robot-click-hint.css";

const TEXT = "Click me!";

type RobotClickHintProps = {
    /* The scene places it above the arm and shows it (data-shown) while the arm waits in the hero. */
    ref: Ref<HTMLButtonElement>;
    onClick: () => void;
};

/* "Click me!" above the robot arm, typed out the first time it shows.
   Mouse only: the robot actions (RobotShowcase) serve the keyboard. */
export default function RobotClickHint({ ref, onClick }: RobotClickHintProps) {
    const [typed, setTyped] = useState(false);

    return (
        <button
            ref={ref}
            type="button"
            className="robot-click-hint"
            style={{ "--length": TEXT.length } as CSSProperties}
            data-typed={typed ? "" : undefined}
            tabIndex={-1}
            aria-hidden="true"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClick}
        >
            <span className="robot-click-hint__line">
                <span
                    className="robot-click-hint__text"
                    onAnimationEnd={(event) => {
                        if (event.animationName === "robot-click-hint-type") setTyped(true);
                    }}
                >
                    {TEXT}
                </span>
            </span>
            <HiOutlineChevronDown className="robot-click-hint__chevron" />
        </button>
    );
}
