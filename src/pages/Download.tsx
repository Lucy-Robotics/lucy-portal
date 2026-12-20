import { HiOutlineCube } from "react-icons/hi2";
import { SiTmux } from "react-icons/si";

import CommandTerminal from "../components/CommandTerminal.tsx";
import ExternalLinkIcon from "../components/ExternalLinkIcon.tsx";
import { GitIcon, LinuxIcon, PythonIcon, WindowsIcon } from "../components/svg/index.ts";
import { EXTERNAL_LINKS } from "../constants/Links.ts";
import type { Icon } from "../types/icon.ts";
import "../styles/download.css";

const REQUIREMENTS: {
    icon: Icon;
    name: string;
    href: string;
}[] = [
    {
        icon: PythonIcon,
        name: "Python 3",
        href: EXTERNAL_LINKS.PYTHON,
    },
    {
        icon: HiOutlineCube,
        name: "Pixi",
        href: EXTERNAL_LINKS.PIXI,
    },
    {
        icon: GitIcon,
        name: "Git",
        href: EXTERNAL_LINKS.GIT,
    },
    {
        icon: SiTmux,
        name: "tmux",
        href: EXTERNAL_LINKS.TMUX,
    },
];

const LINUX_LINES = [
    "git clone https://github.com/Lucy-Robotics/lucy",
    "cd lucy",
    "python3 install.py",
    "lucy",
];

const Download = () => {
    return (
        <div className="download">
            <div className="download__content">
                <h1 className="page-title">
                    <span className="page-title__accent" aria-hidden="true">&gt;</span> Download
                </h1>

                <p className="download__subtext">
                    Get Lucy running on your machine with a Python + Pixi
                    setup.
                </p>

                <h2 className="download__section-title">Requirements</h2>

                <p className="download__section-subtext">
                    You only need Python, Pixi, Git and tmux on the host. The
                    project environment is managed with Pixi.
                </p>

                <div className="download__requirements">
                    {REQUIREMENTS.map(({ icon: Icon, name, href }) => (
                        <a
                            key={name}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="chamfer download__requirement-card"
                        >
                            <Icon aria-hidden="true" />
                            <span className="download__requirement-name">
                                {name}
                            </span>
                        </a>
                    ))}
                </div>

                <h2 className="download__section-title">Install &amp; Launch</h2>

                <p className="download__section-subtext">
                    Clone the repository, let the installer build everything,
                    then launch Lucy.
                </p>

                <div className="download__install-grid">
                    <article className="chamfer download__install-card">
                        <h3 className="download__install-card-title">
                            <LinuxIcon aria-hidden="true" />
                            Linux &amp; macOS
                        </h3>

                        <div className="download__install-card-body">
                            <p className="download__install-text">
                                Clone the repository, install the environment,
                                build it, and then launch Lucy.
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
