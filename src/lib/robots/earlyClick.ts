/* Remembers a click on `element` made before the robots are up, so the arm can answer it once they are. */
export function keepEarlyClick(element: HTMLElement | null) {
    let clicked = false;
    const onClick = () => {
        clicked = true;
    };
    element?.addEventListener("click", onClick);

    return {
        /* Stops listening. True if it was clicked and is still on screen, so the click still stands. */
        stop() {
            element?.removeEventListener("click", onClick);
            return clicked && element !== null && element.getBoundingClientRect().bottom > 0;
        },
    };
}
