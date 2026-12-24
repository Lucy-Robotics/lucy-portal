import { useEffect, useRef } from "react";

/* A silent loop that loads and plays from half a screen away. Visitors who asked for less motion start it themselves. */
export default function HomeFeatureVideo({ src }: { src: string }) {
    const ref = useRef<HTMLVideoElement>(null);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    useEffect(() => {
        const video = ref.current;
        if (!video) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) video.pause();
            // Rejected when the browser blocks autoplay or the video leaves the screen first: it stays on a still.
            else if (!reduceMotion) video.play().catch(() => {});
        }, { rootMargin: "50% 0px" });
        observer.observe(video);
        return () => observer.disconnect();
    }, [reduceMotion]);

    return <video ref={ref} src={src} muted loop playsInline preload={reduceMotion ? "metadata" : "none"} controls={reduceMotion} aria-hidden={!reduceMotion} />;
}
