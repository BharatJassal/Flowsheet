import { useEffect, useRef } from 'react';

// The camera, mirrored, with the three points the angle comes from: both eyes and the tip of the
// nose. The red stroke is the nose's offset from the midpoint between the eyes; divide it by the
// eye distance and you have the yaw.

function css(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export default function Mirror({ tracker, active, loading }) {
  const canvas = useRef(null);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext('2d');
    const ink = css('--ink');
    const paper = css('--paper');
    const red = css('--pencil');

    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
    };

    const draw = (f) => {
      const video = tracker.getVideo();
      if (!f || !video) return clear();
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      // Cover the box with the video, centred, mirrored.
      const vw = f.width || video.videoWidth;
      const vh = f.height || video.videoHeight;
      if (!vw || !vh) return undefined;
      const s = Math.max(w / vw, h / vh);
      const ox = (w - vw * s) / 2;
      const oy = (h - vh * s) / 2;
      const X = (x) => w - (ox + x * s);
      const Y = (y) => oy + y * s;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.filter = 'grayscale(1) contrast(1.08) brightness(1.04)';
      ctx.drawImage(video, ox, oy, vw * s, vh * s);
      ctx.restore();
      ctx.filter = 'none';

      if (!f.face) return undefined;
      const [re, le, nose] = f.face.landmarks;
      const ex = (X(re[0]) + X(le[0])) / 2;
      const ey = (Y(re[1]) + Y(le[1])) / 2;
      const u = dpr;

      // Line between the eyes and a plumb line from their midpoint.
      ctx.lineCap = 'round';
      ctx.strokeStyle = paper;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(X(re[0]), Y(re[1]));
      ctx.lineTo(X(le[0]), Y(le[1]));
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();

      ctx.setLineDash([3 * u, 3 * u]);
      ctx.strokeStyle = paper;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex, Y(nose[1]));
      ctx.stroke();
      ctx.setLineDash([]);

      // The offset that becomes the yaw.
      ctx.strokeStyle = red;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(ex, Y(nose[1]));
      ctx.lineTo(X(nose[0]), Y(nose[1]));
      ctx.stroke();

      const dot = (x, y, fill) => {
        ctx.beginPath();
        ctx.arc(x, y, 4 * u, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 1.5 * u;
        ctx.strokeStyle = ink;
        ctx.stroke();
      };
      dot(X(re[0]), Y(re[1]), paper);
      dot(X(le[0]), Y(le[1]), paper);
      dot(X(nose[0]), Y(nose[1]), red);
      return undefined;
    };

    clear();
    const off = tracker.subscribe(draw);
    return () => {
      off();
      clear();
    };
  }, [tracker]);

  return (
    <div className="mirror" data-on={active || undefined}>
      <canvas ref={canvas} className="mirror__cv" aria-hidden="true" />
      {loading ? (
        // While the camera and model start: the outline of a face and the three points to come.
        <svg className="mirror__sk" viewBox="0 0 120 90" aria-hidden="true">
          <ellipse cx="60" cy="46" rx="22" ry="29" />
          <circle cx="51" cy="40" r="2.6" />
          <circle cx="69" cy="40" r="2.6" />
          <circle cx="60" cy="51" r="2.6" />
        </svg>
      ) : active ? null : (
        <p className="mirror__off">Camera picture. It stays on this device.</p>
      )}
    </div>
  );
}
