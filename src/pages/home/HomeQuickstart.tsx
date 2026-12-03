import { QUICKSTART_STEPS } from "../../constants/home/quickstartSteps.ts";
import "../../styles/home/chapter.css";
import "../../styles/home/quickstart.css";

/* Chapter 02: the three commands to run Lucy. */
export default function HomeQuickstart() {
    return (
        <section
            className="home__chapter home__quickstart"
            aria-labelledby="home-quickstart-title"
        >
            <p className="kicker" data-reveal>
                02 <span className="kicker__sep">//</span> Quickstart
            </p>
            <h2 id="home-quickstart-title" className="home__chapter-title" data-reveal>
                Up and running in{" "}
                <span className="text-highlight">three commands</span>.
            </h2>

            <ol className="home__steps">
                {QUICKSTART_STEPS.map(({ title, command }, i) => (
                    <li key={command} className="home__step" data-reveal>
                        <span className="home__step-index" aria-hidden="true">{i + 1}</span>
                        <div className="home__step-body">
                            <h3 className="home__step-title">{title}</h3>
                            <pre className="home__step-command" tabIndex={0}>
                                <code>
                                    <span className="home__terminal-prompt">$ </span>
                                    {command}
                                </code>
                            </pre>
                        </div>
                    </li>
                ))}
            </ol>

            <div data-reveal>
                <p className="home__quickstart-note">
                    Then enable{" "}
                    <span className="home__highlight">
                        Core + Control Panel
                    </span>{" "}
                    and open{" "}
                    <a
                        href="http://localhost:4004"
                        className="home__highlight"
                    >
                        http://localhost:4004
                    </a>
                    .
                </p>
                <p className="home__quickstart-note">
                    Only{" "}
                    <a href="https://git-scm.com/downloads" target="_blank" rel="noopener noreferrer" className="home__highlight">
                        Git
                    </a>
                    ,{" "}
                    <a href="https://www.python.org/downloads/" target="_blank" rel="noopener noreferrer" className="home__highlight">
                        Python
                    </a>
                    {" "}and{" "}
                    <a href="https://pixi.sh/latest/installation/" target="_blank" rel="noopener noreferrer" className="home__highlight">
                        Pixi
                    </a>{" "}
                    are required.
                </p>
            </div>
        </section>
    );
}
