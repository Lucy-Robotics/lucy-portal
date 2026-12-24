import type { Ref } from "react";

import { EXTERNAL_LINKS } from "../../constants/Links.ts";
import "../../styles/home/chapter.css";
import "../../styles/home/finale.css";

/* "One last thing": InMoov, drawn by the robot scene into the frame (`ref`). */
export default function HomeFinale({ ref }: { ref: Ref<HTMLElement> }) {
    return (
        <section className="home__finale" aria-labelledby="home-finale-title">
            <div className="home__finale-body">
                <p className="kicker" data-reveal>
                    <span className="kicker__sep">//</span> One last thing
                </p>
                <h2 id="home-finale-title" className="home__chapter-title" data-reveal>
                    Lucy works with{" "}
                    <span className="text-highlight">every robot</span>.
                </h2>
                <p className="home__description" data-reveal>
                    Arms, mobile bases or your own robot: Lucy speaks to them all the same way.
                    Here&apos;s InMoov, the open-source 3D-printed robot by Gael Langevin,
                    running on Lucy. Go on, say hi. Soon it will answer, with{" "}
                    <a href={EXTERNAL_LINKS.HURI} target="_blank" rel="noopener noreferrer" className="home__highlight">
                        HuRI
                    </a>
                    .
                </p>
            </div>

            <figure ref={ref} className="home__finale-frame chamfer" data-robot-finale>
                <figcaption className="robot-showcase__caption">
                    InMoov <span className="robot-showcase__caption-sep">//</span> Humanoid
                </figcaption>
            </figure>
        </section>
    );
}
