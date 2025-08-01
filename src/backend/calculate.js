/*  Bharat Jassal 
This file calculates angles and head movements based on face landmarks. Functions include: CalculateYaw, CalculateHeadTilt, CalculateHPosition.
*/

export function calculateAngle(p1, p2) {
  const dx = p2[0] - p1[0];  // p1[0] = x, p1[1] = y
  const dy = p2[1] - p1[1];
  const radians = Math.atan2(dy, dx);
  const degrees = radians * (180 / Math.PI);
  return degrees;
}

export function calculateYaw(landmarks) {
  if (!landmarks || landmarks.length < 6) {
    console.log('Insufficient landmarks for yaw calculation');
    return 0;
  }
  const rightEye = landmarks[0];
  const leftEye = landmarks[1];    
  const noseTip = landmarks[2];    
  
  if (!rightEye || !leftEye || !noseTip) {
    console.log('Missing critical landmarks for yaw');
    return 0;
  }

  const eyeCenter = [
    (rightEye[0] + leftEye[0]) / 2,
    (rightEye[1] + leftEye[1]) / 2
  ];

  const eyeDistance = Math.sqrt(
    Math.pow(leftEye[0] - rightEye[0], 2) + 
    Math.pow(leftEye[1] - rightEye[1], 2)
  );

  const noseOffset = noseTip[0] - eyeCenter[0];
  const normalizedOffset = noseOffset / eyeDistance;
  const yawAngle = normalizedOffset * 45;
  return yawAngle;
}

export function calculateHeadTilt(landmarks) {
  if (!landmarks || landmarks.length < 3) {
    console.log('Invalid landmarks:', landmarks?.length || 'undefined');
    return 0;
  }
  const rightEye = landmarks[0];
  const leftEye = landmarks[1];
  if (!rightEye || !leftEye) {
    console.log('Missing eye landmarks');
    return 0;
  }
  return calculateAngle(leftEye, rightEye);
}

export function calculateHorizontalPosition(landmarks, canvasWidth) {
  if (!landmarks || landmarks.length < 3) {
    console.log('Invalid landmarks for horizontal position:', landmarks?.length || 'undefined');
    return 0.5;
  }
  const noseTip = landmarks[2];
  
  if (!noseTip || typeof noseTip[0] !== 'number') {
    console.log('Invalid nose tip data');
    return 0.5;
  }
  const normalizedX = noseTip[0] / canvasWidth; 
  return normalizedX;
}

export function detectMovementDirection(positionHistory, threshold = 0.05) {
  if (positionHistory.length < 10) return 'none';
  const recent = positionHistory.slice(-5);
  const older = positionHistory.slice(-10, -5);
  const recentAvg = recent.reduce((sum, pos) => sum + pos, 0) / recent.length;
  const olderAvg = older.reduce((sum, pos) => sum + pos, 0) / older.length;
  const movement = recentAvg - olderAvg;
  
  if (movement > threshold) return 'right';
  if (movement < -threshold) return 'left';
  return 'none';
}

export function detectYawMovement(yawHistory, threshold = 8) {
  if (yawHistory.length < 5) return 'none';
  const recent = yawHistory.slice(-3);
  const recentAvg = recent.reduce((sum, yaw) => sum + yaw, 0) / recent.length;
  if (recentAvg > threshold) return 'right';
  if (recentAvg < -threshold) return 'left';
  return 'none';
}

export function smoothPosition(positions, windowSize = 5) {
  if (positions.length < windowSize) return positions[positions.length - 1] || 0.5;
  
  const recent = positions.slice(-windowSize);
  return recent.reduce((sum, pos) => sum + pos, 0) / recent.length;
}