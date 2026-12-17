import Metronome from './Metronome.jsx';
import Mirror from './Mirror.jsx';
import { THRESHOLD, LOCKOUT_MS } from '../tracking/trigger.js';

// Beside the music: the metronome, the camera, and the one switch that matters.

const MESSAGES = {
  idle: 'Switch on the camera, then turn your head to turn the page.',
  camera: 'Waiting for permission to use the camera.',
  model: 'Loading the face model. This takes a few seconds the first time.',
  tracking: 'Turn right to go forward, left to go back.',
  denied: 'Camera access is blocked. Allow it in your browser’s site settings, then switch the camera on again.',
  nocamera: 'No camera was found. You can still turn pages with the arrow keys or by tapping the page.',
  error: 'The camera could not start.',
};

export default function StandRail({ tracker, status, detail, onStart, onStop, onCenter }) {
  const on = status === 'tracking';
  const busy = status === 'camera' || status === 'model';
  const message = status === 'error' && detail ? detail : MESSAGES[status] || MESSAGES.idle;

  return (
    <aside className="rail" aria-label="Head tracking">
      <div className="rail__gauge">
        <Metronome tracker={tracker} active={on} loading={busy}>
          <Mirror tracker={tracker} active={on} loading={busy} />
        </Metronome>
      </div>

      <div className="rail__controls">
        <p className="rail__msg" role="status">
          {message}
        </p>
        <div className="rail__buttons">
          {on || busy ? (
            <button type="button" className="btn" onClick={onStop} disabled={busy && status === 'camera'}>
              {busy ? 'Starting…' : 'Switch camera off'}
            </button>
          ) : (
            <button type="button" className="btn btn--go" onClick={onStart}>
              Switch camera on
            </button>
          )}
          {on ? (
            <button type="button" className="btn btn--quiet" onClick={onCenter}>
              Set straight ahead
            </button>
          ) : null}
        </div>
      </div>

      <details className="rail__how">
        <summary>How the angle is measured</summary>
        <p>
          BlazeFace, a face model running in your browser through TensorFlow.js, finds your eyes and
          the tip of your nose in each camera frame. The yaw is the nose’s distance from the midpoint
          between your eyes, divided by the distance between your eyes, times 45°.
        </p>
        <p>
          Ten times a second the last reading is added to a one-second window. When the window’s
          average passes {THRESHOLD}°, the page turns and the camera rests for {LOCKOUT_MS / 1000}{' '}
          seconds, so a glance or a sway does not turn it and a held turn turns it once.
        </p>
        <p>
          If your camera sits off to one side, face the page and press Set straight ahead.
        </p>
        <p>
          <a href="https://github.com/BharatJassal/Flowsheet" target="_blank" rel="noopener">
            Source on GitHub
          </a>
        </p>
      </details>
    </aside>
  );
}
