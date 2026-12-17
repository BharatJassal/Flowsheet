# Flowsheet

A sheet-music reader that turns the page when you turn your head, so your hands stay on the
instrument. Face tracking runs entirely in the browser with TensorFlow.js; the camera picture and
your scores never leave the device.

**Live demo:** [flowsheet-qafn.vercel.app](https://flowsheet-qafn.vercel.app/)

No account needed. It opens on a built-in sample score; switch the camera on, turn your head
right, and the page turns. To read your own music, open a PDF. It is held in the tab's memory only:
nothing is uploaded, and a refresh clears it.

## How it works

1. **Find the face.** Each camera frame goes through [BlazeFace](https://github.com/tensorflow/tfjs-models/tree/master/blazeface)
   on TensorFlow.js's WebGL backend, which returns six facial landmarks. Flowsheet uses three:
   both eyes and the tip of the nose.
2. **Measure the yaw.** Yaw is the nose's horizontal distance from the midpoint between the eyes,
   divided by the distance between the eyes, times 45°. Dividing by the eye distance keeps the
   angle the same whether you lean toward the camera or sit back
   ([`src/tracking/calculate.js`](src/tracking/calculate.js)).
3. **Decide when to turn.** A bare threshold would turn the page on every glance at the conductor
   and keep turning it while the head is held. Instead, ten times a second the latest reading
   joins a one-second window. When the window is full and its average passes ±15°, the page turns
   forward (right) or back (left), and the trigger ignores the head for 5 seconds
   ([`src/tracking/trigger.js`](src/tracking/trigger.js)).

The side panel shows all of it live: a metronome whose pendulum follows the one-second average,
a faint needle for the raw reading, and a mirrored camera view with the eye and nose points and
the offset that becomes the angle. **Set straight ahead** re-zeroes the angle for a camera that
sits off to one side.

Pages also turn with the arrow keys, Page Up/Down, the space bar, or a tap on either side of the
page.

## Stack

React 19 and Vite. TensorFlow.js with BlazeFace for the face, pdf.js for PDFs. Both load only
when first needed, so the sample score opens without them.

| Path | What it does |
|---|---|
| `src/tracking/HeadTracker.js` | Camera, model, per-frame loop, page-turn callback |
| `src/tracking/trigger.js` | The one-second average, ±15° threshold and 5 s rest |
| `src/tracking/calculate.js` | Yaw from the landmarks |
| `src/components/Metronome.jsx` | The pendulum gauge |
| `src/components/Mirror.jsx` | Mirrored camera with the landmark overlay |
| `src/score/SampleScore.jsx` | The built-in score, drawn in SVG |
| `src/score/pdf.js` | Opening and drawing PDFs in memory |

## Run it locally

Requires Node 20 or newer.

```bash
git clone https://github.com/BharatJassal/Flowsheet.git
cd Flowsheet
npm install
npm run dev
```

Then open the address it prints. Browsers only allow the camera on `localhost` or HTTPS.

`npm run build` writes the production site to `build/`. `vercel.json` tells Vercel to build it
with Vite.

## Feedback

jassal.bharat18@gmail.com
