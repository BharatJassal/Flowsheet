import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import SampleScore, { SAMPLE_ASPECT } from '../score/SampleScore.jsx';
import { renderPage, releasePages } from '../score/pdf.js';

// One page at a time, as large as the stage allows. A turn slides the new page in from the side
// it came from. Tapping the left or right part of the page turns it too.

function useBoxSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        setSize((s) => (Math.abs(s.w - r.width) < 1 && Math.abs(s.h - r.height) < 1 ? s : { w: r.width, h: r.height }));
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
  return size;
}

// What a page looks like before it is drawn: blank paper with faint staves where the music goes.
function SheetSkeleton({ w, h, label }) {
  return (
    <div className="sheet sheet--skeleton" style={{ width: w, height: h }} role="status" aria-label={label}>
      <span className="sk sk--title" />
      {Array.from({ length: 7 }, (_, i) => (
        <span className="sk-staff" key={i}>
          {Array.from({ length: 5 }, (_, j) => (
            <span className="sk sk--line" key={j} />
          ))}
        </span>
      ))}
    </div>
  );
}

const LETTER = 8.5 / 11;

export default function ScoreView({ score, page, dir, onTurn, loading }) {
  const box = useRef(null);
  const size = useBoxSize(box);
  const aspect = loading ? LETTER : score.kind === 'sample' ? SAMPLE_ASPECT : score.aspect;
  const pw = Math.max(0, Math.floor(Math.min(size.w, size.h * aspect)));
  const ph = Math.max(0, Math.floor(pw / aspect));

  // PDF pages: keep showing the last drawn page until the next one is ready, then swap.
  const [shown, setShown] = useState(null);
  const sizeKey = `${pw}x${ph}`;

  useEffect(() => {
    if (score.kind !== 'pdf' || !pw || !ph) return undefined;
    let live = true;
    releasePages(score, sizeKey);
    renderPage(score, page, pw, ph)
      .then((img) => {
        if (live) setShown({ id: score.id, page, img });
      })
      .catch(() => {
        if (live) setShown({ id: score.id, page, img: null, failed: true });
      });
    // Draw the neighbours ahead of time so a head turn lands instantly.
    [page + 1, page - 1].forEach((n) => {
      if (n >= 1 && n <= score.pages) renderPage(score, n, pw, ph).catch(() => {});
    });
    return () => {
      live = false;
    };
  }, [score, page, pw, ph, sizeKey]);

  const sample = score.kind === 'sample';
  const current = sample ? { id: score.id, page } : shown && shown.id === score.id ? shown : null;

  if (loading || !current) {
    return (
      <div className="stage__box" ref={box}>
        {pw > 0 ? <SheetSkeleton w={pw} h={ph} label={loading ? 'Opening the PDF' : 'Drawing the page'} /> : null}
      </div>
    );
  }

  return (
    <div className="stage__box" ref={box}>
      {pw > 0 ? (
        <div
          className="sheet"
          data-dir={dir || undefined}
          key={`${current.id}:${current.page}`}
          style={{ width: pw, height: ph }}
        >
          {sample ? (
            <SampleScore page={page} />
          ) : current.img ? (
            <img src={current.img.url} alt={`${score.title}, page ${current.page} of ${score.pages}`} draggable="false" />
          ) : (
            <p className="sheet__note">Page {current.page} could not be drawn.</p>
          )}
          <button
            type="button"
            className="sheet__hit sheet__hit--prev"
            onClick={() => onTurn('prev')}
            disabled={page <= 1}
            aria-label="Previous page"
          />
          <button
            type="button"
            className="sheet__hit sheet__hit--next"
            onClick={() => onTurn('next')}
            disabled={page >= score.pages}
            aria-label="Next page"
          />
        </div>
      ) : null}
    </div>
  );
}
