/* Runs generator work a few ms at a time so the page keeps drawing frames in between. */
const SLICE_MS = 5;

export function runFor<T>(steps: Generator<void, T>) {
    const end = performance.now() + SLICE_MS;
    let step = steps.next();
    while (!step.done && performance.now() < end) step = steps.next();
    return step;
}

/* A message, since browsers delay nested timeouts by 4 ms each. */
export const nextTask = () => new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
        port1.close();
        resolve();
    };
    port2.postMessage(null);
});

export async function inBackground<T>(steps: Generator<void, T>): Promise<T> {
    for (;;) {
        const step = runFor(steps);
        if (step.done) return step.value;
        await nextTask();
    }
}
