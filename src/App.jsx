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
  Moon,
  Sun,
  Clock3,
  Trophy,
} from "lucide-react";

import WebcamMonitor from "./components/WebcamMonitor";
import PostureChart from "./components/PostureChart";
import PostureHistory from "./components/PostureHistory";
import PomodoroTimer from "./components/PomodoroTimer";

import { translations } from "./utils/translations";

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
import "./theme.css";

// =========================
// INITIAL POSTURE
// =========================

const initialPosture = {
  status: "unknown",
  messageKey: "ready",
};

export default function App() {

  // =========================
  // LANGUAGE
  // =========================

  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem("language") === "en"
        ? "en"
        : "vi";
    } catch {
      return "vi";
    }
  });

  const t = translations[language];

  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;

    document.documentElement.lang = language;

    try {
      localStorage.setItem("language", language);
    } catch {
      console.log("Unable to save language.");
    }
  }, [language]);

  function changeLanguage(newLanguage) {
    if (newLanguage === language) return;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    languageRef.current = newLanguage;

    setLanguage(newLanguage);
  }

  // =========================
  // DARK MODE
  // =========================

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const theme = darkMode ? "dark" : "light";

    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    try {
      localStorage.setItem("theme", theme);
    } catch {
      console.log("Unable to save theme.");
    }
  }, [darkMode]);

  // =========================
  // STATE
  // =========================

  const [isRunning, setIsRunning] = useState(false);

  const [posture, setPosture] =
    useState(initialPosture);

  const [goodTime, setGoodTime] = useState(0);

  const [badTime, setBadTime] = useState(0);

  const [history, setHistory] = useState(getHistory);

  const [voiceEnabled, setVoiceEnabled] =
    useState(true);

  const [baseline, setBaseline] =
    useState(loadCalibration);

  const [countdown, setCountdown] = useState(0);

  // =========================
  // REF
  // =========================

  const badPostureStart = useRef(null);

  const lastAlertTime = useRef(null);

  const baselineRef = useRef(baseline);

  const calibrationSamples = useRef(null);

  const calibrationTimer = useRef(null);

  const postureStatus = useRef(posture.status);

  // =========================
  // POSTURE STATUS
  // =========================

  const isCalibrating = countdown > 0;

  const isGood =
    !isCalibrating && posture.status === "good";

  const isUnknown =
    isCalibrating || posture.status === "unknown";

  const statusKey = !isRunning
    ? "ready"
    : isCalibrating
    ? "calibrating"
    : posture.messageKey || posture.status;

  const statusMessage =
    t[statusKey] || t.unknown;

  const statusAdvice = isCalibrating
    ? t.calibrationGuide
    : t[statusKey + "Advice"] || t.unknownAdvice;

  useEffect(() => {
    postureStatus.current = isCalibrating
      ? "unknown"
      : posture.status;

  }, [posture.status, isCalibrating]);

  // =========================
  // VOICE ALERT
  // =========================

  useEffect(() => {
    const isBadPosture = [
      "slouching",
      "tilted",
      "too_close",
    ].includes(posture.status);

    if (
      !isRunning ||
      !voiceEnabled ||
      !isBadPosture ||
      isCalibrating
    ) {
      badPostureStart.current = null;

      lastAlertTime.current = null;

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      return;
    }

    // Ghi lại thời điểm bắt đầu ngồi sai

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

      // Cảnh báo sau 5 giây

      if (badDuration >= 5000 && canAlert) {
        speakAlert(
          postureStatus.current,
          languageRef.current
        );

        lastAlertTime.current = now;
      }

    }, 500);

    return () => clearInterval(timer);

  }, [
    posture.status,
    isRunning,
    voiceEnabled,
    isCalibrating,
  ]);

  // =========================
  // TIME TRACKING
  // =========================

  useEffect(() => {
    if (!isRunning || isCalibrating) return;

    const timer = setInterval(() => {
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

  }, [isRunning, isCalibrating]);

  // =========================
  // POSTURE SCORE
  // =========================

  const totalTime = goodTime + badTime;

  const score =
    totalTime > 0
      ? Math.round((goodTime / totalTime) * 100)
      : 0;

  // =========================
  // FORMAT TIME
  // =========================

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  }

  // =========================
  // RESET STATISTICS
  // =========================

  function resetStats() {
    setGoodTime(0);

    setBadTime(0);
  }

  // =========================
  // SAVE HISTORY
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

      alert(t.saveSuccess);

    } catch {
      alert(t.saveError);
    }
  }

  // =========================
  // CLEAR HISTORY
  // =========================

  function handleClearHistory() {
    const confirmed = window.confirm(
      t.deleteConfirm
    );

    if (!confirmed) return;

    try {
      clearHistory();

      setHistory([]);

    } catch {
      alert(t.deleteError);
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

    calibrationSamples.current = [];

    let remaining = 5;

    setCountdown(remaining);

    postureStatus.current = "unknown";

    setPosture({
      status: "unknown",
      messageKey: "calibrating",
    });

    calibrationTimer.current = setInterval(() => {
      remaining--;

      setCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(calibrationTimer.current);

        calibrationTimer.current = null;

        const samples = calibrationSamples.current;

        calibrationSamples.current = null;

        const currentText =
          translations[languageRef.current];

        setPosture({
          status: "unknown",
          messageKey: "unknown",
        });

        // Kiểm tra số lượng mẫu

        if (!samples || samples.length < 15) {
          alert(currentText.calibrationError);
          return;
        }

        // Tính giá trị tham chiếu cá nhân

        const result = calculateBaseline(samples);

        if (!result) {
          alert(currentText.calibrationError);
          return;
        }

        baselineRef.current = result;

        setBaseline(result);

        try {
          saveCalibration(result);

          alert(currentText.calibrationSuccess);

        } catch {
          alert(currentText.calibrationSaveError);
        }
      }

    }, 1000);
  }

  // =========================
  // RESET CALIBRATION
  // =========================

  function resetCalibration() {
    if (isCalibrating) return;

    try {
      clearCalibration();

      baselineRef.current = null;

      setBaseline(null);

      alert(t.restoreSuccess);

    } catch {
      alert(t.restoreError);
    }
  }

  // =========================
  // CLEANUP
  // =========================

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

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

    } else {
      setPosture({
        status: "unknown",
        messageKey: "starting",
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

        <div className="header-actions">

          {/* PRIVACY */}

          <div className="privacy">
            <ShieldCheck size={18} />

            {t.privacy}
          </div>

          {/* LANGUAGE SWITCH */}

          <div className="language-switch">

            <button
              className={
                language === "vi"
                  ? "language-active"
                  : ""
              }
              onClick={() => changeLanguage("vi")}
              aria-pressed={language === "vi"}
            >
              VI
            </button>

            <button
              className={
                language === "en"
                  ? "language-active"
                  : ""
              }
              onClick={() => changeLanguage("en")}
              aria-pressed={language === "en"}
            >
              EN
            </button>

          </div>

          {/* THEME SWITCH */}

          <button
            className="theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={
              darkMode ? t.lightMode : t.darkMode
            }
            title={
              darkMode ? t.lightMode : t.darkMode
            }
          >
            {darkMode ? (
              <Sun size={22} />
            ) : (
              <Moon size={22} />
            )}
          </button>

        </div>

      </header>

      <main>

        {/* HERO SECTION */}

        <div className="hero">

          <h1>
            {t.title1}

            <br />

            <span>{t.title2}</span>
          </h1>

          <p>{t.description}</p>

        </div>

        {/* =========================
            MODERN STATISTICS
        ========================= */}

        <section className="stats-grid">

          {/* TOTAL TIME */}

          <div className="stat-card">

            <div className="stat-icon blue-icon">

              <Clock3
                size={24}
                strokeWidth={2.2}
                color="#3b82f6"
                aria-hidden="true"
              />

            </div>

            <p>{t.totalTime}</p>

            <h2>
              {formatTime(totalTime)}
            </h2>

          </div>

          {/* GOOD POSTURE */}

          <div className="stat-card">

            <div className="stat-icon green-icon">

              <CheckCircle2
                size={24}
                strokeWidth={2.2}
                color="#10b981"
                aria-hidden="true"
              />

            </div>

            <p>{t.goodTime}</p>

            <h2 className="green-text">
              {formatTime(goodTime)}
            </h2>

          </div>

          {/* POOR POSTURE */}

          <div className="stat-card">

            <div className="stat-icon red-icon">

              <AlertTriangle
                size={24}
                strokeWidth={2.2}
                color="#f43f5e"
                aria-hidden="true"
              />

            </div>

            <p>{t.badTime}</p>

            <h2 className="red-text">
              {formatTime(badTime)}
            </h2>

          </div>

          {/* POSTURE SCORE */}

          <div className="stat-card">

            <div className="stat-icon purple-icon">

              <Trophy
                size={24}
                strokeWidth={2.2}
                color="#a78bfa"
                aria-hidden="true"
              />

            </div>

            <p>{t.score}</p>

            <h2 className="purple-text">
              {totalTime > 0 ? score : "--"}/100
            </h2>

            <div className="score-bar">

              <div
                className="score-progress"
                style={{
                  width: `${score}%`,
                }}
              />

            </div>

          </div>

        </section>

        {/* =========================
            DASHBOARD
        ========================= */}

        <div className="dashboard">

          {/* CAMERA CARD */}

          <section className="camera-card">

            <div className="card-title">

              <Camera size={22} />

              <h3>{t.camera}</h3>

            </div>

            {/* WEBCAM MONITOR */}

            <WebcamMonitor
              isRunning={isRunning}
              onPostureChange={setPosture}
              baselineRef={baselineRef}
              calibrationSamples={calibrationSamples}
              language={language}
              t={t}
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

              {isRunning ? t.stop : t.start}

            </button>

            {/* =========================
                PERSONAL CALIBRATION
            ========================= */}

            <div className="calibration-panel">

              <div className="calibration-status">

                <strong>
                  {t.calibration}
                </strong>

                <span
                  className={
                    baseline
                      ? "calibrated"
                      : "not-calibrated"
                  }
                >
                  {baseline
                    ? t.calibrated
                    : t.default}
                </span>

              </div>

              <p aria-live="polite">
                {isCalibrating
                  ? `${t.holdStill} ${countdown} ${t.seconds}...`
                  : t.calibrationGuide}
              </p>

              <button
                className="calibration-btn"
                onClick={startCalibration}
                disabled={
                  !isRunning ||
                  isCalibrating ||
                  isUnknown
                }
              >
                {isCalibrating
                  ? `${t.calibrating}: ${countdown}s`
                  : baseline
                  ? `🎯 ${t.recalibrate}`
                  : `🎯 ${t.calibrate}`}

              </button>

              {baseline && (

                <button
                  className="clear-calibration-btn"
                  onClick={resetCalibration}
                  disabled={isCalibrating}
                >
                  {t.restore}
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
                ? `🔊 ${t.voiceOn}`
                : `🔇 ${t.voiceOff}`}

            </button>

            {/* SAVE BUTTON */}

            <button
              className="save-btn"
              onClick={handleSave}
              disabled={
                isRunning || totalTime === 0
              }
            >
              💾 {t.save}

            </button>

            {/* RESET BUTTON */}

            <button
              className="reset-btn"
              onClick={resetStats}
            >
              ↻ {t.reset}

            </button>

          </section>

          {/* =========================
              SIDEBAR
          ========================= */}

          <aside className="sidebar">

            {/* POMODORO TIMER */}

            <PomodoroTimer
              language={language}
              camera={isRunning}
              posture={posture}
              voice={voiceEnabled}
              calibrating={isCalibrating}
            />

            {/* CURRENT STATUS */}

            <section className="status-card">

              <div className="card-title">

                <Activity size={22} />

                <h3>{t.currentStatus}</h3>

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

                <h2>{statusMessage}</h2>

                <p>{statusAdvice}</p>

              </div>

            </section>

            {/* QUICK TIPS */}

            <section className="tips-card">

              <div className="card-title">

                <Lightbulb size={22} />

                <h3>{t.tips}</h3>

              </div>

              <ul>
                <li>{t.tip1}</li>
                <li>{t.tip2}</li>
                <li>{t.tip3}</li>
                <li>{t.tip4}</li>
                <li>{t.tip5}</li>
              </ul>

            </section>

          </aside>

        </div>

        {/* =========================
            POSTURE CHART
        ========================= */}

        <PostureChart
          history={history}
          language={language}
          t={t}
        />

        {/* =========================
            POSTURE HISTORY
        ========================= */}

        <PostureHistory
          history={history}
          onClear={handleClearHistory}
          formatTime={formatTime}
          language={language}
          t={t}
        />

      </main>

      {/* FOOTER */}

      <footer>
        PostureGuard AI • React & MediaPipe
      </footer>

    </div>
  );
}