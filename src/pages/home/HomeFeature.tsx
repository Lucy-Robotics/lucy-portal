import type { Icon } from "../../types/icon.ts";
import HomeFeatureMedia from "./HomeFeatureMedia.tsx";

type HomeFeatureProps = { index: number; slug: string; icon: Icon; title: string; description: string };

/* One feature's screen: its text, its media, and the perch where the robot arm stands beside them. */
export default function HomeFeature({ index, slug, icon: FeatureIcon, title, description }: HomeFeatureProps) {
    return (
        <article className="home__feature" aria-labelledby={`home-feature-${slug}`}>
            <div className="home__feature-body" data-reveal>
                <span className="home__feature-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                </span>
                <h3 id={`home-feature-${slug}`} className="home__feature-title">
                    <FeatureIcon className="home__feature-icon" aria-hidden="true" />
                    {title}
                </h3>
                <p className="home__feature-text">{description}</p>
            </div>

            <HomeFeatureMedia slug={slug} icon={FeatureIcon} />

            <div className="home__feature-perch" data-robot-perch data-robot-gesture={slug} aria-hidden="true" />
        </article>
    );
}
