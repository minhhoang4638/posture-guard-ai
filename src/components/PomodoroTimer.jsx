import { useEffect, useRef, useState } from "react";

import {
  Timer,
  RotateCcw,
  Play,
  Pause,
} from "lucide-react";

import "./Pomodoro.css";


const FOCUS = 10;
const BREAK = 10;

export default function PomodoroTimer({
  language,
  camera,
  posture,
  voice,
  calibrating,
}) {


  const en = language === "en";

  

  const [rest, setRest] = useState(false);

  const [seconds, setSeconds] = useState(FOCUS);

  const [running, setRunning] = useState(false);

  const [away, setAway] = useState(false);

  const [count, setCount] = useState(0);

  const deadline = useRef(null);

  

  const missing =
    posture.messageKey === "noPerson";

  const present = [
    "good",
    "slouching",
    "tilted",
    "too_close",
  ].includes(posture.status);

  const duration = rest ? BREAK : FOCUS;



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

 

  function reset() {
    deadline.current = null;

    setRunning(false);
    setAway(false);
    setRest(false);
    setSeconds(FOCUS);
  }

  

  function formatTime(value) {
    const minutes = Math.floor(value / 60);

    const remainingSeconds = value % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  }

  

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

  

  return (
    <section className="pomo">

      <div className="card-title">

        <Timer size={22} />

        <h3>Pomodoro</h3>

        <small>
          {en ? "Completed" : "Đã xong"} · {count}
        </small>

      </div>

      <div
        className={
          rest
            ? "pomo-face resting"
            : "pomo-face"
        }
      >

        <strong role="status">
          {rest
            ? en
              ? "Break"
              : "Nghỉ giải lao"
            : en
            ? "Focus"
            : "Tập trung"}
        </strong>

        <div role="timer">
          {formatTime(seconds)}
        </div>

        <progress
          value={duration - seconds}
          max={duration}
          aria-label={en ? "Progress" : "Tiến độ"}
        />

      </div>

      {/* STATUS MESSAGE */}

      <p role="status">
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
          onClick={() => setRunning(!running)}
        >
          {running ? (
            <Pause size={17} />
          ) : (
            <Play size={17} />
          )}

          {label}

        </button>

        <button onClick={reset}>

          <RotateCcw size={17} />

          {en ? "Reset" : "Đặt lại"}

        </button>

      </div>

    </section>
  );
}