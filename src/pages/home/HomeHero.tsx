import type { Ref, RefObject } from "react";

import Logo from "../../components/Logo.tsx";
import HomeActions from "./HomeActions.tsx";
import HomeScrollHint from "./HomeScrollHint.tsx";
import "../../styles/home/hero.css";

type HomeHeroProps = {
    /* The robot arm takes this hero's logo (RobotShowcase). */
    ref: Ref<HTMLDivElement>;
    /* Where the scroll hint leads. */
    contentRef: RefObject<HTMLElement | null>;
};

/* The first screen: logo, tagline and calls to action. */
export default function HomeHero({ ref, contentRef }: HomeHeroProps) {
    return (
        <div ref={ref} className="home__hero">
            <h1 className="home__title">
                <Logo />
            </h1>

            <p className="home__tagline">One platform, any robot.</p>

            <HomeActions />

            <HomeScrollHint targetRef={contentRef} />
        </div>
    );
}
