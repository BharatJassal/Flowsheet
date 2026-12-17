import { memo } from 'react';

// The built-in score, so anyone can try page turns without a PDF of their own: a title page with
// the instructions, then five pages of études. The music is generated, not composed, from a
// seeded random walk, so it looks the same on every visit. Pages are letter-sized SVG.

export const SAMPLE = {
  id: 'sample',
  title: 'Études for head and hands',
  kind: 'sample',
  pages: 6,
};

const W = 850;
const H = 1100;
const LEFT = 78;
const RIGHT = 790;
const GAP = 10; // space between staff lines

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rhythms that fill one 4/4 bar: q quarter, e eighth, h half, w whole.
const BARS = [
  ['q', 'q', 'q', 'q'],
  ['h', 'h'],
  ['q', 'e', 'e', 'q', 'q'],
  ['e', 'e', 'e', 'e', 'q', 'q'],
  ['h', 'q', 'q'],
  ['q', 'q', 'h'],
  ['e', 'e', 'q', 'e', 'e', 'q'],
];
const BEATS = { w: 4, h: 2, q: 1, e: 0.5 };
const DYNAMICS = ['p', 'mp', 'mf', 'f', 'pp'];
const TEMPI = ['Andante', 'Allegretto', 'Moderato', 'Adagio cantabile', 'Allegro'];

// Staff position 0 is the bottom line; each step is half a space. y grows downward.
const posY = (top, pos) => top + 4 * GAP - pos * (GAP / 2);

function Staff({ top, first, last, rand, pitch, final, dynamic }) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    out.push(<line key={`l${i}`} x1={LEFT} x2={RIGHT} y1={top + i * GAP} y2={top + i * GAP} className="st" />);
  }
  // Clef and, on the first system, the time signature.
  out.push(
    <text key="clef" x={LEFT + 2} y={top + 3 * GAP + 1} className="clef">
      {'\u{1D11E}'}
    </text>,
  );
  let x0 = LEFT + 44;
  if (first) {
    out.push(
      <g key="time" className="time">
        <text x={x0 + 8} y={top + 2 * GAP - 1}>
          4
        </text>
        <text x={x0 + 8} y={top + 4 * GAP - 1}>
          4
        </text>
      </g>,
    );
    x0 += 30;
  }

  const bars = 4;
  const barW = (RIGHT - x0) / bars;
  let p = pitch.value;
  for (let b = 0; b < bars; b++) {
    const bx = x0 + b * barW;
    const rhythm = BARS[Math.floor(rand() * BARS.length)];
    let beat = 0;
    const notes = [];
    rhythm.forEach((d) => {
      // A gentle random walk, kept roughly on the staff.
      const step = Math.round((rand() - 0.5) * 5);
      p = Math.max(-3, Math.min(11, p + step + (p > 7 ? -1 : p < 1 ? 1 : 0)));
      notes.push({ d, pos: p, x: bx + 16 + (beat / 4) * (barW - 26) });
      beat += BEATS[d];
    });

    // Eighths come in beamed pairs.
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (n.d === 'e' && notes[i + 1] && notes[i + 1].d === 'e' && !n.paired) {
        n.pair = notes[i + 1];
        notes[i + 1].paired = true;
      }
    }

    notes.forEach((n, i) => {
      const y = posY(top, n.pos);
      const open = n.d === 'h' || n.d === 'w';
      // Ledger lines below and above the staff.
      for (let lp = -2; lp >= n.pos; lp -= 2) {
        out.push(<line key={`lg${b}-${i}-${lp}`} x1={n.x - 9} x2={n.x + 9} y1={posY(top, lp)} y2={posY(top, lp)} className="st" />);
      }
      for (let lp = 10; lp <= n.pos; lp += 2) {
        out.push(<line key={`lg${b}-${i}-${lp}`} x1={n.x - 9} x2={n.x + 9} y1={posY(top, lp)} y2={posY(top, lp)} className="st" />);
      }
      out.push(
        <ellipse
          key={`n${b}-${i}`}
          cx={n.x}
          cy={y}
          rx={6.3}
          ry={4.3}
          transform={`rotate(-22 ${n.x} ${y})`}
          className={open ? 'nh nh--open' : 'nh'}
        />,
      );
      if (n.d === 'w') return;
      const group = n.pair ? [n, n.pair] : n.paired ? null : [n];
      if (!group) return;
      const avg = group.reduce((a, g) => a + g.pos, 0) / group.length;
      const up = avg < 4;
      const stemX = (g) => (up ? g.x + 5.6 : g.x - 5.6);
      const tipY = (g) => posY(top, g.pos) + (up ? -34 : 34);
      if (group.length === 2) {
        const [a, c] = group;
        const ya = tipY(a);
        const yc = tipY(c);
        const beamY = up ? Math.min(ya, yc) : Math.max(ya, yc);
        group.forEach((g) => {
          out.push(
            <line key={`s${b}-${g.x}`} x1={stemX(g)} x2={stemX(g)} y1={posY(top, g.pos)} y2={beamY} className="stem" />,
          );
        });
        out.push(
          <line key={`bm${b}-${i}`} x1={stemX(a)} x2={stemX(c)} y1={beamY} y2={beamY} className="beam" />,
        );
      } else {
        out.push(<line key={`s${b}-${i}`} x1={stemX(n)} x2={stemX(n)} y1={y} y2={tipY(n)} className="stem" />);
        if (n.d === 'e') {
          const fx = stemX(n);
          const fy = tipY(n);
          out.push(
            <path
              key={`f${b}-${i}`}
              d={up ? `M${fx} ${fy} c 2 8 12 10 9 22` : `M${fx} ${fy} c 2 -8 12 -10 9 -22`}
              className="flag"
            />,
          );
        }
      }
    });

    // Barline, or the final double bar.
    const xb = bx + barW;
    if (final && b === bars - 1) {
      out.push(<line key={`bf1`} x1={xb - 7} x2={xb - 7} y1={top} y2={top + 4 * GAP} className="st" />);
      out.push(<rect key={`bf2`} x={xb - 4} y={top} width={4} height={4 * GAP} className="ink" />);
    } else {
      out.push(<line key={`b${b}`} x1={xb} x2={xb} y1={top} y2={top + 4 * GAP} className="st" />);
    }
  }
  if (dynamic) {
    out.push(
      <text key="dyn" x={x0 + 6} y={top + 4 * GAP + 30} className="dyn">
        {dynamic}
      </text>,
    );
  }
  pitch.value = p;
  return <g>{out}</g>;
}

function TitlePage() {
  const steps = [
    'Press Switch camera on and allow the camera.',
    'Face the page until the needle settles.',
    'Turn your head right and hold it a moment.',
  ];
  return (
    <>
      <rect x={110} y={150} width={630} height={330} className="frame" />
      <rect x={120} y={160} width={610} height={310} className="frame frame--thin" />
      <text x={W / 2} y={248} className="t-edition">
        FLOWSHEET
      </text>
      <text x={W / 2} y={330} className="t-title">
        Études for head
      </text>
      <text x={W / 2} y={392} className="t-title">
        and hands
      </text>
      <text x={W / 2} y={438} className="t-sub">
        for any instrument, in six pages
      </text>

      {steps.map((s, i) => (
        <g key={s}>
          <text x={150} y={610 + i * 64} className="t-num">
            {i + 1}
          </text>
          <text x={190} y={610 + i * 64} className="t-body">
            {s}
          </text>
        </g>
      ))}
      <text x={190} y={610 + 3 * 64 + 6} className="t-body t-body--quiet">
        The page turns. Turn left to go back.
      </text>

      <line x1={150} x2={700} y1={900} y2={900} className="st" />
      <text x={150} y={940} className="t-small">
        No camera? Tap the right side of the page or press the right arrow key.
      </text>
      <text x={150} y={970} className="t-small">
        For your own music, open a PDF from the top bar. It stays in this tab.
      </text>
    </>
  );
}

function MusicPage({ index, total }) {
  const rand = rng(1000 + index * 7919);
  const etude = index; // pages 1..5 carry études 1..5
  const pitch = { value: 3 + Math.floor(rand() * 4) };
  const final = index === total - 1;
  const systems = [];
  const top0 = 250;
  const step = 96;
  const n = 8;
  for (let s = 0; s < n; s++) {
    const dyn = s === 0 ? DYNAMICS[index % DYNAMICS.length] : rand() < 0.18 ? DYNAMICS[Math.floor(rand() * DYNAMICS.length)] : null;
    systems.push(
      <Staff
        key={s}
        top={top0 + s * step}
        first={s === 0}
        final={final && s === n - 1}
        rand={rand}
        pitch={pitch}
        dynamic={dyn}
      />,
    );
  }
  return (
    <>
      <text x={W / 2} y={140} className="t-etude">
        Étude No. {etude}
      </text>
      <text x={LEFT} y={205} className="t-tempo">
        {TEMPI[(index - 1) % TEMPI.length]}
      </text>
      {systems}
      {final ? (
        <text x={RIGHT} y={top0 + n * step + 4} className="t-vs">
          Fine
        </text>
      ) : (
        <text x={RIGHT} y={top0 + n * step + 4} className="t-vs">
          V.S.
        </text>
      )}
    </>
  );
}

function SampleScore({ page }) {
  const index = page - 1;
  return (
    <svg className="sample" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${SAMPLE.title}, page ${page} of ${SAMPLE.pages}`}>
      <rect width={W} height={H} className="paper" />
      {index === 0 ? <TitlePage /> : <MusicPage index={index} total={SAMPLE.pages} />}
      {index > 0 ? (
        <text x={index % 2 ? RIGHT : LEFT} y={70} className={index % 2 ? 't-folio t-folio--r' : 't-folio'}>
          {page}
        </text>
      ) : null}
    </svg>
  );
}

export const SAMPLE_ASPECT = W / H;
export default memo(SampleScore);
