// What every slow piece of work has in common.
export type Job = {
  /** 0 to 1. */
  onProgress?: (done: number) => void;
  signal?: AbortSignal;
};

/** Thrown when the visitor presses Stop. */
export class Stopped extends Error {
  constructor() {
    super("Stopped.");
    this.name = "Stopped";
  }
}
