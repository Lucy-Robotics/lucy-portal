import type { ComponentType } from "react";

import LucyDiagram from "../components/LucyDiagram.tsx";
import MultiClientDiagram from "../components/MultiClientDiagram.tsx";

/* Features shown with a live component instead of a picture. */
const LIVE_MEDIA: Partial<Record<string, ComponentType>> = {
    "multi-client": MultiClientDiagram,
    "open-portable": LucyDiagram,
};

export function liveMediaFor(slug: string): ComponentType | null {
    return LIVE_MEDIA[slug] ?? null;
}
