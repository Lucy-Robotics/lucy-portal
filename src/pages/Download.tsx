import CommandTerminal from "../components/CommandTerminal.tsx";
import ExternalLinkIcon from "../components/ExternalLinkIcon.tsx";
import { LinuxIcon, WindowsIcon } from "../components/svg/index.ts";
import { EXTERNAL_LINKS } from "../constants/Links.ts";
import "../styles/download.css";

const LINUX_LINES = ["curl -fsSL https://lucy-robotics.com/install | sh", "lucy"];

const Download = () => {
    return (
        <div className="download">
            <div className="download__content">
                <h1 className="page-title">
                    <span className="page-title__accent" aria-hidden="true">&gt;</span> Download
                </h1>

                <p className="download__subtext">
                    Get Lucy running on your machine.
                </p>

                <h2 className="download__section-title">Install &amp; Launch</h2>

                <div className="download__install-grid">
                    <article className="chamfer download__install-card">
                        <h3 className="download__install-card-title">
                            <LinuxIcon aria-hidden="true" />
                            Linux &amp; macOS
                        </h3>

                        <div className="download__install-card-body">
                            <p className="download__install-text">
                                Install Lucy, then launch it.
                            </p>

                            <CommandTerminal
                                lines={LINUX_LINES}
                                label="Linux and macOS install commands"
                            />
                        </div>

                        <div className="download__install-card-footer">
                            <a
                                href={EXTERNAL_LINKS.GITHUB}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="chamfer header__button header__button--main download__install-button"
                            >
                                View the README
                                <ExternalLinkIcon />
                            </a>
                        </div>
                    </article>

                    <article className="chamfer download__install-card">
                        <h3 className="download__install-card-title">
                            <WindowsIcon aria-hidden="true" />
                            Windows
                        </h3>

                        <div className="download__install-card-body">
                            <p className="download__install-text">
                                Download Lucy.exe from the latest release
                                and run it.
                            </p>
                        </div>

                        <div className="download__install-card-footer">
                            <a
                                href={EXTERNAL_LINKS.WINDOWS_RELEASES}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="chamfer header__button header__button--main download__install-button"
                            >
                                Download Lucy.exe
                                <ExternalLinkIcon />
                            </a>
                        </div>
                    </article>
                </div>

                <p className="download__install-footer">
                    Prefer to read first? The full guide lives in the{" "}
                    <a
                        href={EXTERNAL_LINKS.GITHUB}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="download__highlight"
                    >
                        Lucy README
                    </a>{" "}
                    and the{" "}
                    <a
                        href={EXTERNAL_LINKS.DOCUMENTATION}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="download__highlight"
                    >
                        documentation
                    </a>
                    .
                </p>
            </div>
        </div>
    );
};

export default Download;
