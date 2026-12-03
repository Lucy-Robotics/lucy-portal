import { illustrationFor } from "../../lib/featureIllustrations.ts";
import type { Icon } from "../../types/icon.ts";
import "../../styles/home/feature-media.css";

/* A feature's picture, else a placeholder with its icon. */
export default function HomeFeatureMedia({ slug, icon: FeatureIcon }: { slug: string; icon: Icon }) {
    const illustration = illustrationFor(slug);
    return (
        <div className="home__feature-media" data-reveal>
            {illustration ? (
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
