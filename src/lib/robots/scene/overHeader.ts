/* Wide screens: the robot layer goes over the sticky header (robot-layer.css) while the arm plays with
   a logo in the hero (reaching for the header's, or lifting the hero's past the header), so the header
   doesn't cut it off. Under the header otherwise, as the page scrolls beneath it. */
type ArmState = {
    compact: boolean;
    inHero: boolean;
    /* The logo the arm goes for. */
    target: "hero" | "header" | null;
    /* A logo is off the page, in the arm's jaws. */
    holding: boolean;
    /* An arm is on the move in the hero (taking or giving back). */
    moving: boolean;
};

export function armOverHeader(arm: ArmState) {
    return !arm.compact && arm.inHero && (arm.target === "header" || arm.holding || arm.moving);
}

export function setArmOverHeader(on: boolean) {
    document.documentElement.classList.toggle("robot-over-header", on);
}
