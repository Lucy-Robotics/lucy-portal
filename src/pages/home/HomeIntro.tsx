import type { Ref } from "react";

import { DiscordIcon } from "../../components/svg/index.ts";
import { POINTS } from "../../constants/home/points.ts";
import { STACK } from "../../constants/home/stack.ts";
import { EXTERNAL_LINKS } from "../../constants/Links.ts";
import "../../styles/home/chapter.css";
import "../../styles/home/intro.css";

/* Chapter 01: what Lucy is. */
export default function HomeIntro({ ref }: { ref: Ref<HTMLElement> }) {
    return (
        <section
            ref={ref}
            className="home__chapter home__intro"
            aria-labelledby="home-about-title"
        >
            <p className="kicker" data-reveal>
                01 <span className="kicker__sep">//</span> What is Lucy
            </p>
            <h2 id="home-about-title" className="home__chapter-title" data-reveal>
                An open-source robotics framework, powered by{" "}
                <span className="text-highlight">ROS&nbsp;2</span>.
            </h2>
            <p className="home__description" data-reveal>
                Control the SO-101 arm from LeRobot, or your own robot, the
                same way on real hardware and in simulation. See, move and
                calibrate it from a web control panel, then build anything you
                want on top with addons.
            </p>

            <ul className="home__points">
                {POINTS.map(({ icon: PointIcon, title, text }) => (
                    <li key={title} className="home__point" data-reveal>
                        <PointIcon className="home__point-icon" aria-hidden="true" />
                        <div>
                            <h3 className="home__point-title">{title}</h3>
                            <p className="home__point-text">{text}</p>
                        </div>
                    </li>
                ))}
            </ul>

            <a
                href={EXTERNAL_LINKS.DISCORD}
                target="_blank"
                rel="noopener noreferrer"
                className="home__discord"
                data-reveal
            >
                <DiscordIcon aria-hidden="true" />
                Join our Discord
            </a>

            <div className="home__stack" data-reveal>
                <p className="kicker">Built on</p>
                <ul className="home__stack-list">
                    {STACK.map((name) => (
                        <li key={name}>{name}</li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
