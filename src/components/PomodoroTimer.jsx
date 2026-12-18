import { useEffect, useRef, useState } from "react";

import {
  Timer,
  RotateCcw,
  Play,
  Pause,
  Trophy,
  Coffee,
  UserRoundX,
  Brain,
} from "lucide-react";

import "./Pomodoro.css";

// =========================
// TIME SETTINGS
// =========================

const FOCUS = 25*60;
const BREAK = 5*60;

export default function PomodoroTimer({
  language,
  camera,
  posture,
  voice,
  calibrating,
}) {

  // LANGUAGE

  const en = language === "en";

  // STATE

  const [rest, setRest] = useState(false);

  const [seconds, setSeconds] = useState(FOCUS);

  const [running, setRunning] = useState(false);

  const [away, setAway] = useState(false);

  const [count, setCount] = useState(0);

  const deadline = useRef(null);

  // =========================
  // PRESENCE DETECTION
  // =========================

  const missing =
    posture.messageKey === "noPerson";

  const present = [
    "good",
    "slouching",
    "tilted",
    "too_close",
  ].includes(posture.status);

  const duration = rest ? BREAK : FOCUS;

  // =========================
  // CIRCULAR PROGRESS
  // =========================

  const radius = 90;

  const circumference =
    2 * Math.PI * radius;

  const progress =
    seconds / duration;

  const offset =
    circumference * (1 - progress);

  // =========================
  // AUTO PAUSE
  // =========================

  useEffect(() => {
    if (
      !camera ||
      rest ||
      !running ||
      calibrating ||
      present
    ) {
      if (!away) return;

      const resume = setTimeout(() => {
        setAway(false);
      }, 0);

      return () => clearTimeout(resume);
    }

    if (!missing || away) return;

    const id = setTimeout(() => {
      setAway(true);
    }, 10000);

    return () => clearTimeout(id);

  }, [
    camera,
    rest,
    running,
    calibrating,
    present,
    missing,
    away,
  ]);

  // =========================
  // COUNTDOWN TIMER
  // =========================

  useEffect(() => {
    if (!running || away || seconds === 0) {
      deadline.current = null;
      return;
    }

    deadline.current ??=
      Date.now() + seconds * 1000;

    const end = deadline.current;

    const id = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((end - Date.now()) / 1000)
      );

      setSeconds(remaining);

    }, 250);

    return () => clearInterval(id);

  }, [running, away, rest, seconds]);

  // =========================
  // SWITCH SESSION
  // =========================

  useEffect(() => {
    if (seconds !== 0) return;

    const transition = setTimeout(() => {

      if (
        voice &&
        window.speechSynthesis &&
        window.SpeechSynthesisUtterance
      ) {
        const message = rest
          ? en
            ? "Break over. Ready for another session?"
            : "Hết giờ nghỉ. Bạn đã sẵn sàng học tiếp chưa?"
          : en
          ? "Time for a five minute break."
          : "Đến giờ nghỉ năm phút rồi.";

        const speech =
          new SpeechSynthesisUtterance(message);

        speech.lang = en ? "en-US" : "vi-VN";

        window.speechSynthesis.speak(speech);
      }

      if (!rest) {
        setCount((prev) => prev + 1);
      }

      setRest(!rest);

      setRunning(!rest);

      setSeconds(rest ? FOCUS : BREAK);

    }, 0);

    return () => clearTimeout(transition);

  }, [seconds, rest, voice, en]);

  // =========================
  // RESET TIMER
  // =========================

  function reset() {
    deadline.current = null;

    setRunning(false);
    setAway(false);
    setRest(false);
    setSeconds(FOCUS);
  }

  // =========================
  // FORMAT TIME
  // =========================

  function formatTime(value) {
    const minutes = Math.floor(value / 60);

    const remainingSeconds = value % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  }

  // =========================
  // BUTTON LABEL
  // =========================

  const label = away
    ? en
      ? "Stay paused"
      : "Giữ tạm dừng"
    : running
    ? en
      ? "Pause"
      : "Tạm dừng"
    : seconds < duration
    ? en
      ? "Resume"
      : "Tiếp tục"
    : en
    ? "Start"
    : "Bắt đầu";

  // =========================
  // USER INTERFACE
  // =========================

  return (
    <section
      className={`pomo ${
        away
          ? "pomo-away"
          : rest
          ? "pomo-break"
          : "pomo-focus"
      }`}
    >

      {/* HEADER */}

      <div className="card-title">

        <Timer size={22} />

        <h3>Pomodoro</h3>

        <div className="pomo-completed">

          <Trophy size={16} />

          <span>
            {en ? "Completed" : "Đã xong"} · {count}
          </span>

        </div>

      </div>

      {/* CIRCULAR TIMER */}

      <div className="pomo-display">

        <div className="pomo-circle">

          <svg
            viewBox="0 0 220 220"
            className="pomo-svg"
            role="progressbar"
            aria-label={
              en ? "Time remaining" : "Thời gian còn lại"
            }
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={seconds}
          >

            {/* BACKGROUND RING */}

            <circle
              cx="110"
              cy="110"
              r={radius}
              className="pomo-ring-bg"
            />

            {/* PROGRESS RING */}

            <circle
              cx="110"
              cy="110"
              r={radius}
              className="pomo-ring-progress"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />

          </svg>

          {/* TIMER CENTER */}

          <div className="pomo-center">

            <div
              className={`pomo-mode-icon ${
                running && !away
                  ? "pomo-animated"
                  : ""
              }`}
            >

              {away ? (
                <UserRoundX size={25} />
              ) : rest ? (
                <Coffee size={25} />
              ) : (
                <Brain size={25} />
              )}

            </div>

            <div
              className="pomo-countdown"
              role="timer"
            >
              {formatTime(seconds)}
            </div>

            <span
              className="pomo-mode-label"
              role="status"
            >
              {rest
                ? en
                  ? "Break"
                  : "Nghỉ giải lao"
                : en
                ? "Focus"
                : "Tập trung"}
            </span>

          </div>

        </div>

      </div>

      {/* STATUS MESSAGE */}

      <p
        className="pomo-message"
        role="status"
      >
        {away
          ? en
            ? "Paused until you return."
            : "Đã tạm dừng. Đồng hồ sẽ chạy khi bạn quay lại."
          : rest
          ? en
            ? "Your next session starts when you press Start."
            : "Nhấn Bắt đầu sau giờ nghỉ để học tiếp."
          : camera
          ? en
            ? "Auto-pause after 10 seconds away."
            : "Tự dừng sau 10 giây rời khung hình."
          : en
          ? "Enable the camera for auto-pause."
          : "Bật camera để tự dừng khi rời bàn."}
      </p>

      {/* BUTTONS */}

      <div className="pomo-actions">

        <button
          className="pomo-main-btn"
          onClick={() => setRunning(!running)}
        >
          {running ? (
            <Pause size={18} />
          ) : (
            <Play size={18} />
          )}

          {label}

        </button>

        <button
          className="pomo-reset-btn"
          onClick={reset}
        >

          <RotateCcw size={18} />

          {en ? "Reset" : "Đặt lại"}

        </button>

      </div>

    </section>
  );
}