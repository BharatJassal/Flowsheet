/*  Bharat Jassal
Head angles from BlazeFace's six landmarks: [right eye, left eye, nose tip, mouth, right ear, left ear],
each [x, y] in video pixels. Only the eyes and the nose tip are used.
*/

// Yaw in degrees, as seen in the raw (unmirrored) camera frame: how far the nose sits from the
// midpoint between the eyes, divided by the distance between the eyes so leaning toward or away
// from the camera does not change it. Positive means the nose is to the right of the frame.
export function calculateYaw(landmarks) {
  if (!landmarks || landmarks.length < 3) return null;
  const [rightEye, leftEye, noseTip] = landmarks;
  if (!rightEye || !leftEye || !noseTip) return null;

  const eyeCenter = [(rightEye[0] + leftEye[0]) / 2, (rightEye[1] + leftEye[1]) / 2];
  const eyeDistance = Math.hypot(leftEye[0] - rightEye[0], leftEye[1] - rightEye[1]);
  if (eyeDistance < 1) return null;

  const noseOffset = noseTip[0] - eyeCenter[0];
  return (noseOffset / eyeDistance) * 45;
}

// Roll in degrees: the tilt of the line between the eyes.
export function calculateHeadTilt(landmarks) {
  if (!landmarks || landmarks.length < 2) return 0;
  const [rightEye, leftEye] = landmarks;
  return (Math.atan2(rightEye[1] - leftEye[1], rightEye[0] - leftEye[0]) * 180) / Math.PI;
}
