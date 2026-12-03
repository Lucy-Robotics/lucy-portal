import { useRef } from "react";

import RobotShowcase from "../components/RobotShowcase.tsx";
import { useFooterHeight } from "../hooks/useFooterHeight.ts";
import { useScrollReveal } from "../hooks/useScrollReveal.ts";
import HomeFeatures from "./home/HomeFeatures.tsx";
import HomeHero from "./home/HomeHero.tsx";
import HomeIntro from "./home/HomeIntro.tsx";
import HomeOutro from "./home/HomeOutro.tsx";
import HomeQuickstart from "./home/HomeQuickstart.tsx";
import "../styles/home/layout.css";
import "../styles/home/kicker.css";

/* The landing page. */
const Home = () => {
    const homeRef = useRef<HTMLDivElement>(null);
    const heroRef = useRef<HTMLDivElement>(null);
    const introRef = useRef<HTMLElement>(null);

    useScrollReveal(homeRef);
    useFooterHeight(homeRef);

    return (
        <div ref={homeRef} className="home">
            <div className="home__layout">
                <HomeHero ref={heroRef} contentRef={introRef} />

                <aside className="home__stage">
                    <RobotShowcase heroRef={heroRef} />
                </aside>

                <div className="home__main">
                    <HomeIntro ref={introRef} />
                    <HomeQuickstart />
                </div>
            </div>

            <HomeFeatures />
            <HomeOutro />
        </div>
    );
};

export default Home;
