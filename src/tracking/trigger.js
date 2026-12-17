// The page-turn rule, kept apart from the camera so it is easy to read and test.
//
// Readings arrive every frame, but the rule only samples them ten times a second. It acts on the
// mean of the last ten samples (one second): past +THRESHOLD the page goes forward, past
// -THRESHOLD it goes back. After a turn it ignores the head for LOCKOUT_MS, so holding the head
// turned gives one turn, not ten a second.

export const SAMPLE_MS = 100;
export const WINDOW = 10;
export const THRESHOLD = 15;
export const LOCKOUT_MS = 5000;

export function createTrigger() {
  return {
    samples: [],
    nextSampleAt: 0,
    lockedUntil: 0,
    mean: 0,
  };
}

// Feed one reading (degrees, positive = turned toward "next"), or null when no face is visible.
// Returns 'next', 'prev' or null.
export function stepTrigger(state, yaw, now) {
  if (now < state.nextSampleAt) return null;
  // Keep a steady ten readings a second even though frames arrive at their own pace.
  state.nextSampleAt += SAMPLE_MS;
  if (state.nextSampleAt <= now) state.nextSampleAt = now + SAMPLE_MS;

  if (yaw === null) {
    // A lost face clears the history, so an old reading cannot finish a turn later.
    state.samples = [];
    state.mean = 0;
    return null;
  }

  state.samples.push(yaw);
  if (state.samples.length > WINDOW) state.samples.shift();
  state.mean = state.samples.reduce((a, b) => a + b, 0) / state.samples.length;

  // Only a full second of readings counts, so a face that appears already turned, or comes back
  // after being lost, does not turn the page on its first reading.
  if (state.samples.length < WINDOW) return null;
  if (now < state.lockedUntil) return null;
  if (Math.abs(state.mean) <= THRESHOLD) return null;

  state.lockedUntil = now + LOCKOUT_MS;
  return state.mean > 0 ? 'next' : 'prev';
}
