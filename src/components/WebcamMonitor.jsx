import { useEffect, useRef, useState } from "react";

import { getBodyMetrics } from "../utils/calibration";

import {
  FilesetResolver,
  PoseLandmarker,
  DrawingUtils,
} from "@mediapipe/tasks-vision";

import { analyzePosture } from "../utils/postureMath";

import { drawSkeleton } from "../utils/drawSkeleton";

import {
  CameraOff,
  ScanFace,
  AlertTriangle,
} from "lucide-react";

import { translations } from "../utils/translations";

export default function WebcamMonitor({
  isRunning,
  onPostureChange,
  baselineRef,
  calibrationSamples,
  language = "vi",
}) {

  // =========================
  // LANGUAGE
  // =========================

  const t = translations[language];

  // =========================
  // REF
  // =========================

  const videoRef = useRef(null);

  const canvasRef = useRef(null);

  // =========================
  // STATE
  // =========================

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // =========================
  // CAMERA & AI
  // =========================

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

    // =========================
    // CLEANUP
    // =========================

    function cleanup() {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);

        animationId = null;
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

      ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );
    }

    // =========================
    // ERROR HANDLING
    // =========================

    function handleError(err) {
      if (cancelled) return;

      console.error(err);

      cleanup();

      setLoading(false);

      if (err.name === "NotAllowedError") {
        setError("permissionError");

      } else if (err.name === "NotFoundError") {
        setError("cameraError");

      } else {
        setError("aiError");
      }

      onPostureChange({
        status: "unknown",
        messageKey: "trackingError",
      });
    }

    // =========================
    // POSE DETECTION
    // =========================

    function detectPose() {
      if (cancelled || !landmarker || !video) {
        return;
      }

      try {
        const now = performance.now();

        if (
          video.readyState >= 2 &&
          now - lastTime >= 100 &&
          video.currentTime !== lastVideoTime
        ) {

          // Đồng bộ kích thước canvas và video

          if (
            canvas.width !== video.videoWidth ||
            canvas.height !== video.videoHeight
          ) {
            canvas.width = video.videoWidth;

            canvas.height = video.videoHeight;
          }

          // MediaPipe nhận diện tư thế

          const result = landmarker.detectForVideo(
            video,
            now
          );

          // Xóa skeleton của khung hình trước

          ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
          );

          if (result.landmarks?.length > 0) {
            const landmarks = result.landmarks[0];

            // =========================
            // PERSONAL CALIBRATION
            // =========================

            const isCalibrating =
              calibrationSamples.current !== null;

            if (isCalibrating) {
              const metrics =
                getBodyMetrics(landmarks);

              if (
                metrics &&
                metrics.shoulderWidth > 0 &&
                metrics.headDistance > 0
              ) {
                calibrationSamples.current.push(
                  metrics
                );
              }
            }

            // =========================
            // POSTURE ANALYSIS
            // =========================

            const posture = isCalibrating
              ? {
                  status: "unknown",
                  messageKey: "calibrating",
                }
              : analyzePosture(
                  landmarks,
                  baselineRef.current
                );

            // Gửi trạng thái về App.jsx

            onPostureChange({
              ...posture,
              messageKey:
                posture.messageKey ||
                posture.status,
            });

            // =========================
            // DRAW SKELETON
            // =========================

            drawSkeleton(
              drawingUtils,
              landmarks,
              posture.status
            );

          } else {

            // Không phát hiện người

            onPostureChange({
              status: "unknown",
              messageKey: "noPerson",
            });
          }

          lastTime = now;

          lastVideoTime = video.currentTime;
        }

        animationId =
          requestAnimationFrame(detectPose);

      } catch (err) {
        handleError(err);
      }
    }

    // =========================
    // INITIALIZE MEDIAPIPE
    // =========================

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

        // =========================
        // CREATE AI MODEL
        // =========================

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

        // GPU AND CPU FALLBACK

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

        // =========================
        // START CAMERA
        // =========================

        stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              width: {
                ideal: 1280,
              },

              height: {
                ideal: 720,
              },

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

    // =========================
    // RELEASE RESOURCES
    // =========================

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

  // =========================
  // USER INTERFACE
  // =========================

  return (
    <div className="camera-box ai-camera">

      {/* CAMERA VIDEO */}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="camera-video"
      />

      {/* SKELETON CANVAS */}

      <canvas
        ref={canvasRef}
        className="camera-canvas"
      />

      {/* AI FRAME CORNERS */}

      <div
        className="ai-frame"
        aria-hidden="true"
      >
        <span className="corner top-left" />

        <span className="corner top-right" />

        <span className="corner bottom-left" />

        <span className="corner bottom-right" />
      </div>

      {/* CAMERA OFF */}

      {!isRunning && (

        <div className="camera-overlay camera-idle">

          <div
            className="camera-grid"
            aria-hidden="true"
          />

          <div className="camera-icon-wrapper">

            <CameraOff
              size={40}
              strokeWidth={1.6}
            />

          </div>

          <h3>{t.cameraOff}</h3>

          <p>{t.cameraHint}</p>

        </div>

      )}

      {/* LOADING AI */}

      {isRunning && loading && (

        <div
          className="camera-overlay camera-loading"
          role="status"
        >

          <div
            className="camera-grid"
            aria-hidden="true"
          />

          <div className="ai-scanner">

            <ScanFace
              size={54}
              strokeWidth={1.5}
            />

            <div
              className="ai-scan-line"
              aria-hidden="true"
            />

          </div>

          <p>{t.loading}</p>

          <div
            className="ai-loading-track"
            aria-hidden="true"
          >
            <div className="ai-loading-progress" />
          </div>

        </div>

      )}

      {/* CAMERA ERROR */}

      {isRunning && error && (

        <div
          className="camera-overlay camera-error"
          role="alert"
        >

          <div className="camera-error-icon">

            <AlertTriangle
              size={38}
              strokeWidth={1.8}
            />

          </div>

          <p>{t[error] || t.aiError}</p>

        </div>

      )}

      {/* LIVE BADGE */}

      {isRunning && !loading && !error && (

        <div className="live-badge">

          <span className="live-dot" />

          {language === "vi"
            ? "TRỰC TIẾP"
            : "LIVE"}

        </div>

      )}

    </div>
  );
}