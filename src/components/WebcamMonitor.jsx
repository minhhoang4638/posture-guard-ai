import { useEffect, useRef, useState } from "react";
import {
  FilesetResolver,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";

import { analyzePosture } from "../utils/postureMath";
import { CameraOff } from "lucide-react";

export default function WebcamMonitor({
  isRunning,
  onPostureChange,
}) {
  const videoRef = useRef(null);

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

    function cleanup() {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
      }

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      if (video && video.srcObject === stream) {
        video.srcObject = null;
      }

      if (landmarker) {
        landmarker.close();
        landmarker = null;
      }
    }

    function handleError(err) {
      if (cancelled) return;

      console.error(err);

      cleanup();

      setLoading(false);

      if (err.name === "NotAllowedError") {
        setError("Bạn cần cấp quyền sử dụng camera.");
      } else if (err.name === "NotFoundError") {
        setError("Không tìm thấy camera trên thiết bị.");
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
          now - lastTime >= 200 &&
          video.currentTime !== lastVideoTime
        ) {
          const result = landmarker.detectForVideo(
            video,
            now
          );

          if (result.landmarks?.length > 0) {
            const posture = analyzePosture(
              result.landmarks[0]
            );

            onPostureChange(posture);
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
                delegate,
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
          cleanup();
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
          cleanup();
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
    };
  }, [isRunning, onPostureChange]);

  return (
    <div className="camera-box">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="camera-video"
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