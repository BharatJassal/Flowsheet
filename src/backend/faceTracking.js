import { useRef, useEffect, useState, useCallback } from 'react';
import { loadModel } from './tensorflow';
import { 
  calculateHeadTilt, 
  calculateHorizontalPosition, 
  calculateYaw 
} from './calculate';

function FaceTracking({ onAction }) {
  const videoRef = useRef(document.createElement('video'));
  const streamRef = useRef(null);
  const modelRef = useRef(null);
  const positionHistoryRef = useRef([]);
  const tiltHistoryRef = useRef([]);
  const yawHistoryRef = useRef([]);
  const noFaceCounterRef = useRef(0);
  const detectionIntervalRef = useRef(null);
  const movementCooldownRef = useRef(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const goToNextPage = useCallback(() => {
    if (onAction) onAction('right');
  }, [onAction]);

  const goToPreviousPage = useCallback(() => {
    if (onAction) onAction('left');
  }, [onAction]);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' }
        });

        if (!isMounted) return;
        streamRef.current = stream;

        const video = videoRef.current;
        video.srcObject = stream;
        video.muted = true;
        video.setAttribute('playsinline', '');
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Video load timeout')), 10000);
          video.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve();
          };
          video.onerror = (e) => {
            clearTimeout(timeout);
            reject(e);
          };
        });
        await video.play();

        const model = await loadModel();
        if (!isMounted) return;
        modelRef.current = model;

        setIsLoading(false);
        startDetection();
      } catch (err) {
        if (isMounted) {
          setError(err.message);
          setIsLoading(false);
        }
      }
    };

    const startDetection = () => {
      const detectFaces = async () => {
        if (!videoRef.current || !modelRef.current) return;

        try {
          const faces = await modelRef.current.estimateFaces(videoRef.current, { flipHorizontal: false });

          if (faces && faces.length > 0) {
            noFaceCounterRef.current = 0;

            const face = faces[0];
            const landmarks = face.landmarks || face.keypoints;
            let landmarkArray;
            if (landmarks?.array instanceof Function) {
              landmarkArray = await landmarks.array();
            } else if (Array.isArray(landmarks)) {
              landmarkArray = landmarks;
            } else {
              return;
            }

            const tilt = calculateHeadTilt(landmarkArray);
            const yaw = calculateYaw(landmarkArray);
            const hPos = calculateHorizontalPosition(landmarkArray, 640); // width placeholder

            yawHistoryRef.current.push(yaw);
            if (yawHistoryRef.current.length > 10) {
              yawHistoryRef.current.shift();
            }
            const smoothYaw = yawHistoryRef.current.reduce((a, b) => a + b, 0) / yawHistoryRef.current.length;

            const YAW_THRESHOLD = 15;
            if (!movementCooldownRef.current) {
              if (smoothYaw > YAW_THRESHOLD) {
                goToPreviousPage();
                movementCooldownRef.current = true;
                setTimeout(() => {
                  movementCooldownRef.current = false;
                }, 5000);
              } else if (smoothYaw < -YAW_THRESHOLD) {
                goToNextPage();
                movementCooldownRef.current = true;
                setTimeout(() => {
                  movementCooldownRef.current = false;
                }, 5000);
              }
            }

            positionHistoryRef.current.push(hPos);
            if (positionHistoryRef.current.length > 10) {
              positionHistoryRef.current.shift();
            }
          } else {
            noFaceCounterRef.current++;
            if (noFaceCounterRef.current >= 3) {
              positionHistoryRef.current = [];
              tiltHistoryRef.current = [];
              yawHistoryRef.current = [];
            }
          }
        } catch (err) {
          console.error('Detection error:', err);
        }
      };

      detectionIntervalRef.current = setInterval(detectFaces, 100);
    };

    init();

    return () => {
      isMounted = false;
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [goToNextPage, goToPreviousPage]);

  if (error) {
    return (
      <div style={{ padding: '20px', color: 'red', textAlign: 'center' }}>
        <h3>Error: {error}</h3>
        <button onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }

  return null;
}

export default FaceTracking;
