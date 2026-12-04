import ExternalLinkIcon from "../../components/ExternalLinkIcon.tsx";
import { EXTERNAL_LINKS } from "../../constants/Links.ts";
import "../../styles/home/actions.css";

type HomeActionsProps = { className?: string; "data-reveal"?: boolean };

/* The two calls to action: the live demo and the download page. */
export default function HomeActions({ className = "", ...rest }: HomeActionsProps) {
    return (
        <div className={`home__actions ${className}`.trim()} {...rest}>
            <a href={EXTERNAL_LINKS.LIVE_DEMO} target="_blank" rel="noopener noreferrer" className="chamfer header__button header__button--primary">
                Live Demo
                <ExternalLinkIcon />
            </a>
            <a href="/download" className="chamfer header__button header__button--main">
                Download
            </a>
        </div>
    );
}
