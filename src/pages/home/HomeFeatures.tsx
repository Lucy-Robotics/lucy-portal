import { FEATURES } from "../../constants/home/features.ts";
import HomeFeature from "./HomeFeature.tsx";
import "../../styles/home/features.css";

/* Chapter 03: a screen per feature. */
export default function HomeFeatures() {
    return (
        <section
            className="home__features"
            aria-labelledby="home-features-title"
        >
            <header className="home__features-header">
                <p className="kicker" data-reveal>
                    03 <span className="kicker__sep">//</span> Features
                </p>
                <h2 id="home-features-title" className="home__features-title" data-reveal>
                    Everything you need,{" "}
                    <span className="text-highlight">already in Lucy</span>.
                </h2>
            </header>

            {/* Phones: the arm stands here, under the header, while the features scroll behind it. */}
            <div className="home__features-strip" data-robot-strip aria-hidden="true" />

            {FEATURES.map((feature, i) => (
                <HomeFeature key={feature.slug} index={i} {...feature} />
            ))}
        </section>
    );
}
