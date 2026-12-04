import HomeActions from "./HomeActions.tsx";
import "../../styles/home/outro.css";

/* The closing call to action. */
export default function HomeOutro() {
    return (
        <section className="home__outro" aria-labelledby="home-outro-title">
            <h2 id="home-outro-title" className="home__outro-title" data-reveal>
                One platform. <span className="text-highlight">Any robot.</span>
            </h2>
            <p className="home__outro-text" data-reveal>
                Try the control panel in your browser, or install Lucy and drive your own robot.
            </p>
            <HomeActions className="home__outro-actions" data-reveal />
        </section>
    );
}
