import { useCallback, useEffect, useRef, useState } from 'react';
import ScoreView from './components/ScoreView.jsx';
import StandRail from './components/StandRail.jsx';
import { SAMPLE } from './score/SampleScore.jsx';
import { isPdf, openPdf, closePdf } from './score/pdf.js';
import { HeadTracker } from './tracking/HeadTracker.js';

// No accounts and no server. Scores you open live in this tab's memory and are gone when you
// refresh; the sample score is always there.

export default function App() {
  const [scores, setScores] = useState([SAMPLE]);
  const [scoreId, setScoreId] = useState(SAMPLE.id);
  const [page, setPage] = useState(1);
  const [dir, setDir] = useState(null);
  const [status, setStatus] = useState('idle');
  const [detail, setDetail] = useState('');
  const [notice, setNotice] = useState('');
  const [opening, setOpening] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef(null);

  const score = scores.find((s) => s.id === scoreId) || SAMPLE;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const pageRef = useRef(page);
  pageRef.current = page;

  const turn = useCallback((d) => {
    const total = scoreRef.current.pages;
    const p = pageRef.current;
    const next = d === 'next' ? Math.min(total, p + 1) : Math.max(1, p - 1);
    if (next === p) return;
    pageRef.current = next;
    setDir(d);
    setPage(next);
  }, []);

  // One tracker for the life of the app. Its callbacks go through refs so they never go stale.
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const trackerRef = useRef(null);
  if (!trackerRef.current) {
    trackerRef.current = new HeadTracker({
      onTurn: (d) => turnRef.current(d),
      onStatus: (s, d) => {
        setStatus(s);
        setDetail(d || '');
      },
    });
  }
  const tracker = trackerRef.current;
  useEffect(() => () => tracker.stop(), [tracker]);

  // Arrow keys, Page Up/Down and the space bar turn pages too.
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (t && t.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        turn('next');
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        turn('prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn]);

  const choose = (id) => {
    setScoreId(id);
    setPage(1);
    setDir(null);
  };

  const open = useCallback(async (file) => {
    if (!file) return;
    if (!isPdf(file)) {
      setNotice(`${file.name} can't be opened. Flowsheet opens PDF files only.`);
      return;
    }
    setOpening(true);
    setNotice('');
    try {
      const s = await openPdf(file);
      setScores((list) => [...list, s]);
      setScoreId(s.id);
      setPage(1);
      setDir(null);
    } catch {
      setNotice(`${file.name} could not be opened. It may be damaged or password-protected.`);
    } finally {
      setOpening(false);
    }
  }, []);

  const closeScore = () => {
    if (score.kind !== 'pdf') return;
    closePdf(score);
    setScores((list) => list.filter((s) => s.id !== score.id));
    choose(SAMPLE.id);
  };

  // Drop a PDF anywhere on the window to open it.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    const enter = (e) => {
      if (!hasFiles(e)) return;
      depth += 1;
      setDragging(true);
    };
    const leave = (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const over = (e) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      open(e.dataTransfer.files[0]);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, [open]);

  return (
    <div className="app">
      <header className="bar">
        <p className="bar__mark">Flowsheet</p>

        <div className="bar__score">
          <label className="sr-only" htmlFor="score-pick">
            Score
          </label>
          <select id="score-pick" className="bar__pick" value={score.id} onChange={(e) => choose(e.target.value)}>
            {scores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          {score.kind === 'pdf' ? (
            <button type="button" className="bar__close" onClick={closeScore}>
              Close
            </button>
          ) : null}
        </div>

        <nav className="bar__pages" aria-label="Pages">
          <button type="button" className="bar__step" onClick={() => turn('prev')} disabled={page <= 1} aria-label="Previous page">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <span className="bar__count" aria-live="polite">
            <span className="bar__pw">Page </span>
            {page} of {score.pages}
          </span>
          <button
            type="button"
            className="bar__step"
            onClick={() => turn('next')}
            disabled={page >= score.pages}
            aria-label="Next page"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </nav>

        <div className="bar__open">
          <button type="button" className="btn btn--paper" onClick={() => fileInput.current.click()} disabled={opening}>
            {opening ? 'Opening…' : 'Open a PDF'}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => {
              open(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <p className="bar__note">Stays in this tab. Nothing is uploaded.</p>
        </div>
      </header>

      {notice ? (
        <p className="notice" role="alert">
          {notice}
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss">
            ×
          </button>
        </p>
      ) : null}

      <main className="stage">
        <ScoreView score={score} page={page} dir={dir} onTurn={turn} loading={opening} />
      </main>

      <StandRail
        tracker={tracker}
        status={status}
        detail={detail}
        onStart={() => tracker.start()}
        onStop={() => tracker.stop()}
        onCenter={() => tracker.setCenter()}
      />

      {dragging ? (
        <div className="drop" aria-hidden="true">
          <p>Drop the PDF to open it</p>
        </div>
      ) : null}
    </div>
  );
}
