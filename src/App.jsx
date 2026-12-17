import { useState, useEffect, useRef } from "react";

import {
  Activity,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ScanFace,
  Lightbulb,
} from "lucide-react";

import WebcamMonitor from "./components/WebcamMonitor";
import PostureChart from "./components/PostureChart";
import PostureHistory from "./components/PostureHistory";

import { speakAlert } from "./utils/voiceAlert";

import {
  getHistory,
  saveHistory,
  clearHistory,
} from "./utils/storage";

import {
  calculateBaseline,
  saveCalibration,
  loadCalibration,
  clearCalibration,
} from "./utils/calibration";

import "./App.css";

// Trạng thái ban đầu
const initialPosture = {
  status: "unknown",
  message: "Sẵn sàng theo dõi",
  advice: "Bật camera để bắt đầu nhận diện tư thế.",
};

export default function App() {
  // Camera
  const [isRunning, setIsRunning] = useState(false);

  // Trạng thái tư thế
  const [posture, setPosture] = useState(initialPosture);

  // Thống kê
  const [goodTime, setGoodTime] = useState(0);
  const [badTime, setBadTime] = useState(0);

  // Lịch sử
  const [history, setHistory] = useState(getHistory);

  // Giọng nói
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const badPostureStart = useRef(null);
  const lastAlertTime = useRef(null);

  // Calibration
  const [baseline, setBaseline] = useState(loadCalibration);

  const [countdown, setCountdown] = useState(0);

  const baselineRef = useRef(baseline);
  const calibrationSamples = useRef(null);
  const calibrationTimer = useRef(null);

  // Trạng thái hiện tại
  const postureStatus = useRef(posture.status);

  const isGood = posture.status === "good";
  const isUnknown = posture.status === "unknown";

  // =========================
  // VOICE ALERT
  // =========================

  useEffect(() => {
    const isBadPosture = [
      "slouching",
      "tilted",
      "too_close",
    ].includes(posture.status);

    if (!isRunning || !voiceEnabled || !isBadPosture) {
      badPostureStart.current = null;
      lastAlertTime.current = null;

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      return;
    }

    if (badPostureStart.current === null) {
      badPostureStart.current = Date.now();
    }

    const timer = setInterval(() => {
      const now = Date.now();

      const badDuration =
        now - badPostureStart.current;

      const canAlert =
        lastAlertTime.current === null ||
        now - lastAlertTime.current >= 15000;

      if (badDuration >= 5000 && canAlert) {
        speakAlert(posture.status);

        lastAlertTime.current = now;
      }
    }, 500);

    return () => clearInterval(timer);
  }, [posture.status, isRunning, voiceEnabled]);

  // =========================
  // TIME TRACKING
  // =========================

  useEffect(() => {
    postureStatus.current = posture.status;
  }, [posture.status]);

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      if (calibrationSamples.current !== null) {
        return;
      }

      const status = postureStatus.current;

      if (status === "good") {
        setGoodTime((prev) => prev + 1);
      } else if (
        status === "slouching" ||
        status === "tilted" ||
        status === "too_close"
      ) {
        setBadTime((prev) => prev + 1);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning]);

  // Tổng thời gian
  const totalTime = goodTime + badTime;

  // Tính điểm tư thế
  const score =
    totalTime > 0
      ? Math.round((goodTime / totalTime) * 100)
      : 0;

  // Định dạng thời gian
  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  }

  // Reset thống kê
  function resetStats() {
    setGoodTime(0);
    setBadTime(0);
  }

  // =========================
  // LOCAL STORAGE
  // =========================

  function handleSave() {
    if (totalTime === 0 || isRunning) return;

    try {
      const updatedHistory = saveHistory(
        goodTime,
        badTime
      );

      setHistory(updatedHistory);

      resetStats();

      alert("Đã lưu kết quả thành công!");
    } catch {
      alert("Không thể lưu dữ liệu.");
    }
  }

  function handleClearHistory() {
    const confirmed = window.confirm(
      "Bạn có chắc muốn xóa toàn bộ lịch sử?"
    );

    if (confirmed) {
      try {
        clearHistory();

        setHistory([]);
      } catch {
        alert("Không thể xóa lịch sử.");
      }
    }
  }

  // =========================
  // PERSONAL CALIBRATION
  // =========================

  function startCalibration() {
    if (
      !isRunning ||
      isUnknown ||
      calibrationSamples.current !== null
    ) {
      return;
    }

    // Tạo mảng để thu thập dữ liệu
    calibrationSamples.current = [];

    let remaining = 5;

    setCountdown(remaining);

    postureStatus.current = "unknown";

    setPosture({
      status: "unknown",
      message: "Đang hiệu chỉnh...",
      advice: "Hãy giữ tư thế ngồi ổn định.",
    });

    calibrationTimer.current = setInterval(() => {
      remaining--;

      setCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(calibrationTimer.current);

        calibrationTimer.current = null;

        const samples = calibrationSamples.current;

        calibrationSamples.current = null;

        // Kiểm tra số lượng mẫu
        if (!samples || samples.length < 15) {
          alert(
            "Không đủ dữ liệu. Hãy để rõ mặt và hai vai rồi thử lại."
          );

          return;
        }

        // Tính giá trị trung bình
        const result = calculateBaseline(samples);

        if (!result) return;

        baselineRef.current = result;

        setBaseline(result);

        try {
          saveCalibration(result);

          alert("Hiệu chỉnh thành công!");
        } catch {
          alert(
            "Đã hiệu chỉnh nhưng không thể lưu dữ liệu."
          );
        }
      }
    }, 1000);
  }

  // Xóa dữ liệu hiệu chỉnh
  function resetCalibration() {
    try {
      clearCalibration();

      baselineRef.current = null;

      setBaseline(null);

      alert("Đã khôi phục ngưỡng mặc định.");
    } catch {
      alert("Không thể xóa dữ liệu hiệu chỉnh.");
    }
  }

  // Giải phóng bộ đếm
  useEffect(() => {
    return () => {
      clearInterval(calibrationTimer.current);

      calibrationSamples.current = null;

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // =========================
  // CAMERA CONTROL
  // =========================

  function toggleCamera() {
    if (isRunning) {
      clearInterval(calibrationTimer.current);

      calibrationTimer.current = null;

      calibrationSamples.current = null;

      setCountdown(0);

      postureStatus.current = "unknown";

      setPosture(initialPosture);
    } else {
      setPosture({
        status: "unknown",
        message: "Đang khởi động...",
        advice: "Vui lòng chờ AI nhận diện.",
      });
    }

    setIsRunning(!isRunning);
  }

  // =========================
  // USER INTERFACE
  // =========================

  return (
    <div className="app">
      {/* HEADER */}

      <header className="header">
        <div className="logo">
          <div className="logo-icon">
            <Activity size={28} />
          </div>

          <h2>
            PostureGuard <span>AI</span>
          </h2>
        </div>

        <div className="privacy">
          <ShieldCheck size={18} />
          Xử lý trên thiết bị
        </div>
      </header>

      <main>
        {/* HERO */}

        <div className="hero">
          <h1>
            Ngồi đúng tư thế.
            <br />
            <span>Làm việc thoải mái hơn.</span>
          </h1>

          <p>
            Theo dõi tư thế ngồi theo thời gian thực
            bằng trí tuệ nhân tạo.
          </p>
        </div>

        {/* STATISTICS */}

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue-icon">
              ⏱️
            </div>

            <p>Tổng thời gian</p>

            <h2>{formatTime(totalTime)}</h2>
          </div>

          <div className="stat-card">
            <div className="stat-icon green-icon">
              ✅
            </div>

            <p>Ngồi đúng</p>

            <h2 className="green-text">
              {formatTime(goodTime)}
            </h2>
          </div>

          <div className="stat-card">
            <div className="stat-icon red-icon">
              ⚠️
            </div>

            <p>Ngồi sai</p>

            <h2 className="red-text">
              {formatTime(badTime)}
            </h2>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple-icon">
              🏆
            </div>

            <p>Điểm tư thế</p>

            <h2 className="purple-text">
              {totalTime > 0 ? score : "--"}/100
            </h2>

            <div className="score-bar">
              <div
                className="score-progress"
                style={{ width: `${score}%` }}
              ></div>
            </div>
          </div>
        </section>

        {/* DASHBOARD */}

        <div className="dashboard">
          <section className="camera-card">
            <div className="card-title">
              <Camera size={22} />

              <h3>Camera theo dõi</h3>
            </div>

            {/* WEBCAM */}

            <WebcamMonitor
              isRunning={isRunning}
              onPostureChange={setPosture}
              baselineRef={baselineRef}
              calibrationSamples={calibrationSamples}
            />

            {/* CAMERA BUTTON */}

            <button
              className={
                isRunning
                  ? "control-btn stop"
                  : "control-btn start"
              }
              onClick={toggleCamera}
            >
              {isRunning ? (
                <CameraOff size={20} />
              ) : (
                <Camera size={20} />
              )}

              {isRunning
                ? "Dừng theo dõi"
                : "Bắt đầu theo dõi"}
            </button>

            {/* PERSONAL CALIBRATION */}

            <div className="calibration-panel">
              <div className="calibration-status">
                <strong>
                  Hiệu chỉnh cá nhân
                </strong>

                <span
                  className={
                    baseline
                      ? "calibrated"
                      : "not-calibrated"
                  }
                >
                  {baseline
                    ? "Đã hiệu chỉnh"
                    : "Mặc định"}
                </span>
              </div>

              <p aria-live="polite">
                {countdown > 0
                  ? `Giữ nguyên tư thế trong ${countdown} giây...`
                  : "Ngồi thẳng, giữ hai vai cân bằng và nhìn vào camera."}
              </p>

              <button
                className="calibration-btn"
                onClick={startCalibration}
                disabled={
                  !isRunning ||
                  countdown > 0 ||
                  isUnknown
                }
              >
                {countdown > 0
                  ? `Đang hiệu chỉnh: ${countdown}s`
                  : baseline
                  ? "🎯 Hiệu chỉnh lại"
                  : "🎯 Hiệu chỉnh tư thế"}
              </button>

              {baseline && (
                <button
                  className="clear-calibration-btn"
                  onClick={resetCalibration}
                  disabled={countdown > 0}
                >
                  Khôi phục ngưỡng mặc định
                </button>
              )}
            </div>

            {/* VOICE ALERT */}

            <button
              className={`voice-btn ${
                voiceEnabled
                  ? "voice-on"
                  : "voice-off"
              }`}
              onClick={() =>
                setVoiceEnabled(!voiceEnabled)
              }
              aria-pressed={voiceEnabled}
            >
              {voiceEnabled
                ? "🔊 Cảnh báo giọng nói: BẬT"
                : "🔇 Cảnh báo giọng nói: TẮT"}
            </button>

            {/* SAVE BUTTON */}

            <button
              className="save-btn"
              onClick={handleSave}
              disabled={
                isRunning || totalTime === 0
              }
            >
              💾 Lưu kết quả
            </button>

            {/* RESET BUTTON */}

            <button
              className="reset-btn"
              onClick={resetStats}
            >
              ↻ Đặt lại thống kê
            </button>
          </section>

          {/* SIDEBAR */}

          <aside className="sidebar">
            <section className="status-card">
              <div className="card-title">
                <Activity size={22} />

                <h3>Trạng thái hiện tại</h3>
              </div>

              <div
                className={`status-content ${
                  isGood
                    ? "good"
                    : isUnknown
                    ? "unknown"
                    : "bad"
                }`}
                aria-live="polite"
              >
                {isGood ? (
                  <CheckCircle2 size={60} />
                ) : isUnknown ? (
                  <ScanFace size={60} />
                ) : (
                  <AlertTriangle size={60} />
                )}

                <h2>{posture.message}</h2>

                <p>{posture.advice}</p>
              </div>
            </section>

            {/* TIPS */}

            <section className="tips-card">
              <div className="card-title">
                <Lightbulb size={22} />

                <h3>Mẹo sử dụng</h3>
              </div>

              <ul>
                <li>Đặt camera ngang tầm mắt.</li>

                <li>
                  Đảm bảo khuôn mặt đủ ánh sáng.
                </li>

                <li>
                  Để cả hai vai trong khung hình.
                </li>

                <li>
                  Đặt camera chính diện cơ thể.
                </li>

                <li>
                  Hiệu chỉnh lại khi thay đổi vị trí
                  camera.
                </li>
              </ul>
            </section>
          </aside>
        </div>

        {/* CHART */}

        <PostureChart history={history} />

        {/* HISTORY */}

        <PostureHistory
          history={history}
          onClear={handleClearHistory}
          formatTime={formatTime}
        />
      </main>

      {/* FOOTER */}

      <footer>
        PostureGuard AI • React & MediaPipe
      </footer>
    </div>
  );
}