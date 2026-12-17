import { useEffect, useRef, useState } from "react";
import { getBodyMetrics } from "../utils/calibration";
import {
  FilesetResolver,
  PoseLandmarker,
  DrawingUtils,
} from "@mediapipe/tasks-vision";

import { analyzePosture } from "../utils/postureMath";
import { drawSkeleton } from "../utils/drawSkeleton";

import { CameraOff } from "lucide-react";

export default function WebcamMonitor({
  isRunning,
  onPostureChange,
  baselineRef,
  calibrationSamples,
}) {

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isRunning) return;

    let stream = null;
    let landmarker = null;
    let animationId = null;
    let cancelled = false;

    let lastTime = -Infinity;
    let lastVideoTime = -1;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const drawingUtils = new DrawingUtils(ctx);

   
    function cleanup() {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
      }

      if (stream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });

        stream = null;
      }

      if (video) {
        video.srcObject = null;
      }

      if (landmarker) {
        landmarker.close();
        landmarker = null;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

   
    function handleError(err) {
      if (cancelled) return;

      console.error(err);

      cleanup();

      setLoading(false);

      if (err.name === "NotAllowedError") {
        setError("Bạn cần cấp quyền camera.");
      } else if (err.name === "NotFoundError") {
        setError("Không tìm thấy camera.");
      } else {
        setError("Không thể khởi động camera hoặc AI.");
      }

      onPostureChange({
        status: "unknown",
        message: "Không thể theo dõi",
        advice: "Kiểm tra camera và kết nối Internet.",
      });
    }

   
    function detectPose() {
      if (cancelled || !landmarker || !video) return;

      try {
        const now = performance.now();

        if (
          video.readyState >= 2 &&
          now - lastTime >= 100 &&
          video.currentTime !== lastVideoTime
        ) {
          
          if (
            canvas.width !== video.videoWidth ||
            canvas.height !== video.videoHeight
          ) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

         
          const result = landmarker.detectForVideo(
            video,
            now
          );

        
          ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
          );

          if (result.landmarks?.length > 0) {
            const landmarks = result.landmarks[0];

           
const isCalibrating =
  calibrationSamples.current !== null;


if (isCalibrating) {
  const metrics = getBodyMetrics(landmarks);

  if (
    metrics &&
    metrics.shoulderWidth > 0 &&
    metrics.headDistance > 0
  ) {
    calibrationSamples.current.push(metrics);
  }
}


const posture = isCalibrating
  ? {
      status: "unknown",
      message: "Đang hiệu chỉnh...",
      advice: "Hãy giữ tư thế ngồi ổn định.",
    }
  : analyzePosture(landmarks, baselineRef.current);

            
            onPostureChange(posture);

            
            drawSkeleton(
              drawingUtils,
              landmarks,
              posture.status
            );
          } else {
            onPostureChange({
              status: "unknown",
              message: "Chưa thấy người",
              advice: "Hãy ngồi vào giữa khung hình.",
            });
          }

          lastTime = now;
          lastVideoTime = video.currentTime;
        }

        animationId = requestAnimationFrame(detectPose);
      } catch (err) {
        handleError(err);
      }
    }

    
    async function initializeAI() {
      try {
        setLoading(true);
        setError("");

        const vision =
          await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm"
          );

        if (cancelled) return;

        const modelPath =
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

        async function createModel(delegate) {
          return PoseLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                modelAssetPath: modelPath,
                delegate: delegate,
              },
              runningMode: "VIDEO",
              numPoses: 1,
            }
          );
        }

        
        try {
          landmarker = await createModel("GPU");
        } catch {
          if (cancelled) return;

          landmarker = await createModel("CPU");
        }

        if (cancelled) {
          landmarker.close();
          return;
        }

        
        stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: "user",
            },
            audio: false,
          });

        if (cancelled) {
          stream.getTracks().forEach((track) => {
            track.stop();
          });

          return;
        }

        video.srcObject = stream;

        await video.play();

        if (cancelled) return;

        setLoading(false);

        detectPose();
      } catch (err) {
        handleError(err);
      }
    }

    initializeAI();

    return () => {
      cancelled = true;
      cleanup();
      drawingUtils.close();
    };
  }, [
  isRunning,
  onPostureChange,
  baselineRef,
  calibrationSamples,
]);

  return (
    <div className="camera-box">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="camera-video"
      />

      <canvas
        ref={canvasRef}
        className="camera-canvas"
      />

      {!isRunning && (
        <div className="camera-overlay">
          <CameraOff size={54} />
          <h3>Camera đang tắt</h3>
          <p>Nhấn bắt đầu để theo dõi tư thế.</p>
        </div>
      )}

      {isRunning && loading && (
        <div className="camera-overlay">
          <div className="spinner"></div>
          <p>Đang khởi động AI...</p>
        </div>
      )}

      {isRunning && error && (
        <div className="camera-overlay">
          <CameraOff size={48} />
          <p>{error}</p>
        </div>
      )}

      {isRunning && !loading && !error && (
        <div className="live-badge">
          <span></span>
          LIVE
        </div>
      )}
    </div>
  );
}