import type { So101PickDemo } from "../so101PickDemo.ts";

/* The pick is playing a move (not idle, nor parked at its goal). */
export const inMotion = (pick: So101PickDemo) => !pick.idle && pick.state.progress !== pick.state.goal;
