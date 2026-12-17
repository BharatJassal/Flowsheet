import { useEffect, useRef } from 'react';
import { THRESHOLD } from '../tracking/trigger.js';

// The head's yaw drawn as a metronome pendulum. The faint rod is the live reading; the rod with
// the weight is the one-second mean that turns the page. Past the red marks it turns. After a
// turn, the outer arc drains over the five seconds the camera rests.
//
// It redraws straight from the tracker's frames, not through React state.

const CX = 150;
const CY = 206;
const ROD = 150;
const R_TICK = 170;
const R_REST = 200;
const SPAN = 45;

const rad = (deg) => (deg * Math.PI) / 180;
const pt = (deg, r) => [CX + r * Math.sin(rad(deg)), CY - r * Math.cos(rad(deg))];

function arc(a0, a1, r) {
  const [x0, y0] = pt(a0, r);
  const [x1, y1] = pt(a1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const REST_LEN = (rad(SPAN * 2) * R_REST).toFixed(2);

const clampDeg = (d) => Math.max(-SPAN - 4, Math.min(SPAN + 4, d));

function signed(d) {
  const r = Math.round(d);
  if (r === 0) return '0°';
  return `${r > 0 ? '+' : '−'}${Math.abs(r)}°`;
}

export default function Metronome({ tracker, active, loading, children }) {
  const root = useRef(null);
  const live = useRef(null);
  const mean = useRef(null);
  const rest = useRef(null);
  const num = useRef(null);
  const word = useRef(null);
  const avg = useRef(null);

  useEffect(() => {
    const el = root.current;
    let flash = 0;
    const draw = (f) => {
      // Frames can arrive while React is detaching this component.
      if (!live.current || !mean.current || !num.current) return;
      if (!f) {
        live.current.style.opacity = '0';
        mean.current.style.transform = 'rotate(0deg)';
        rest.current.style.strokeDashoffset = REST_LEN;
        num.current.textContent = '';
        word.current.textContent = loading ? 'Starting the camera' : active ? 'Looking for your face' : 'Camera off';
        avg.current.textContent = '';
        el.removeAttribute('data-side');
        return;
      }
      if (f.yaw === null) {
        live.current.style.opacity = '0';
        num.current.textContent = '';
        word.current.textContent = 'Looking for your face';
      } else {
        live.current.style.opacity = '1';
        live.current.style.transform = `rotate(${clampDeg(f.yaw).toFixed(2)}deg)`;
        num.current.textContent = signed(f.yaw);
        const r = Math.round(f.yaw);
        word.current.textContent = r > 2 ? 'turned right' : r < -2 ? 'turned left' : 'facing the page';
      }
      const m = f.mean === null ? 0 : f.mean;
      mean.current.style.transform = `rotate(${clampDeg(m).toFixed(2)}deg)`;
      avg.current.textContent = f.mean === null ? '' : `Average over the last second ${signed(f.mean)}`;
      const left = f.lockedFor / f.lockout;
      rest.current.style.strokeDashoffset = String(REST_LEN * (1 - left));
      el.toggleAttribute('data-resting', left > 0);
      if (f.turn) {
        el.setAttribute('data-side', f.turn);
        clearTimeout(flash);
        flash = setTimeout(() => el.removeAttribute('data-side'), 900);
      }
    };
    draw(null);
    const off = tracker.subscribe(draw);
    return () => {
      off();
      clearTimeout(flash);
    };
  }, [tracker, active, loading]);

  const ticks = [];
  for (let d = -SPAN; d <= SPAN; d += 5) {
    const major = d % 15 === 0;
    const [x0, y0] = pt(d, R_TICK - (major ? 12 : 6));
    const [x1, y1] = pt(d, R_TICK);
    ticks.push(
      <line
        key={d}
        x1={x0}
        y1={y0}
        x2={x1}
        y2={y1}
        className={Math.abs(d) === THRESHOLD ? 'mt__tick mt__tick--mark' : major ? 'mt__tick mt__tick--major' : 'mt__tick'}
      />,
    );
  }
  // Direction words sit inside the scale; the threshold figures sit outside it, under the rest arc.
  const [lbx, lby] = pt(-36, R_TICK - 30);
  const [rbx, rby] = pt(36, R_TICK - 30);
  const [tlx, tly] = pt(-THRESHOLD, R_TICK + 13);
  const [trx, try_] = pt(THRESHOLD, R_TICK + 13);

  return (
    <figure className="mt" ref={root} data-loading={loading || undefined}>
      <svg viewBox="0 -2 300 234" aria-hidden="true">
        {/* The zones that turn the page */}
        <path d={arc(-SPAN, -THRESHOLD, R_TICK - 6)} className="mt__zone mt__zone--prev" />
        <path d={arc(THRESHOLD, SPAN, R_TICK - 6)} className="mt__zone mt__zone--next" />
        {ticks}
        <text x={lbx} y={lby} className="mt__label" textAnchor="middle">
          back
        </text>
        <text x={rbx} y={rby} className="mt__label" textAnchor="middle">
          next
        </text>
        <text x={tlx} y={tly} className="mt__deg" textAnchor="middle">
          {THRESHOLD}°
        </text>
        <text x={trx} y={try_} className="mt__deg" textAnchor="middle">
          {THRESHOLD}°
        </text>

        {/* Rest after a turn */}
        <path d={arc(-SPAN, SPAN, R_REST)} className="mt__restbg" />
        <path
          ref={rest}
          d={arc(-SPAN, SPAN, R_REST)}
          className="mt__rest"
          style={{ strokeDasharray: REST_LEN, strokeDashoffset: REST_LEN }}
        />

        {/* Case: a pyramid with the slot the pendulum swings in front of */}
        <path d={`M${CX - 74} 232 L${CX - 17} 62 L${CX + 17} 62 L${CX + 74} 232 Z`} className="mt__case" />
        <path d={`M${CX - 30} ${CY - 8} L${CX - 8} 78 L${CX + 8} 78 L${CX + 30} ${CY - 8} Z`} className="mt__slot" />
        <line x1={CX - 74} x2={CX + 74} y1={CY + 12} y2={CY + 12} className="mt__plinth" />

        {/* Live reading */}
        <g ref={live} className="mt__live">
          <line x1={CX} y1={CY} x2={CX} y2={CY - ROD - 8} />
        </g>
        {/* One-second mean, with the weight */}
        <g ref={mean} className="mt__rod">
          <line x1={CX} y1={CY} x2={CX} y2={CY - ROD} />
          <path
            className="mt__bob"
            d={`M${CX - 11} ${CY - 96} L${CX + 11} ${CY - 96} L${CX + 8} ${CY - 78} L${CX - 8} ${CY - 78} Z`}
          />
        </g>
        <circle cx={CX} cy={CY} r={6} className="mt__pivot" />
      </svg>
      <figcaption className="mt__read" aria-live="off">
        {children}
        <span className="mt__text">
          <span className="mt__num" ref={num} />
          <span className="mt__word" ref={word}>
            Camera off
          </span>
          <span className="mt__avg" ref={avg} />
        </span>
      </figcaption>
    </figure>
  );
}
