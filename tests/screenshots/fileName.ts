export function screenshotFile(viewport: string, route: string) {
    const page = route.split("/").filter(Boolean).join("-") || "home";
    return `${viewport}-${page}.png`;
}
