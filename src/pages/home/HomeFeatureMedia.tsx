import { illustrationFor } from "../../lib/featureIllustrations.ts";
import { liveMediaFor } from "../../lib/featureMedia.ts";
import type { Icon } from "../../types/icon.ts";
import HomeFeatureVideo from "./HomeFeatureVideo.tsx";
import "../../styles/home/feature-media.css";

/* A feature's live component, else its picture or video, else a placeholder with its icon. */
export default function HomeFeatureMedia({ slug, icon: FeatureIcon }: { slug: string; icon: Icon }) {
    const Live = liveMediaFor(slug);
    const illustration = illustrationFor(slug);
    return (
        <div className={`home__feature-media${Live ? " home__feature-media--live" : ""}`} data-reveal>
            {Live ? (
                <Live />
            ) : illustration?.endsWith(".mp4") ? (
                <HomeFeatureVideo src={illustration} />
            ) : illustration ? (
                <img src={illustration} alt="" loading="lazy" decoding="async" />
            ) : (
                <div className="home__feature-placeholder">
                    <FeatureIcon aria-hidden="true" />
                    <span>Illustration coming soon</span>
                </div>
            )}
        </div>
    );
}
