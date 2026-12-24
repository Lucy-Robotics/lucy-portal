import { useState, type Ref } from "react";
import { HiOutlineChevronDown } from "react-icons/hi2";

import "../styles/robot-click-hint.css";

type RobotClickHintProps = {
    /* The scene says where the arm is (--arm-x, --arm-top) and shows it (data-shown) while the arm waits in the hero. */
    ref: Ref<HTMLButtonElement>;
    onClick: () => void;
};

/* "Click me!" above the robot arm (on phones, beside its base), typed out the first time it shows.
   Mouse only: the robot actions (RobotShowcase) serve the keyboard. */
export default function RobotClickHint({ ref, onClick }: RobotClickHintProps) {
    const [typed, setTyped] = useState(false);

    return (
        <button
            ref={ref}
            type="button"
            className="robot-click-hint"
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
                    Click <br />me<span className="robot-click-hint__bang">!</span>
                </span>
            </span>
            <HiOutlineChevronDown className="robot-click-hint__chevron" />
        </button>
    );
}
