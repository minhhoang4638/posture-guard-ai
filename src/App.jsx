import { useState } from "react";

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

import "./App.css";

const initialPosture = {
  status: "unknown",
  message: "Sẵn sàng theo dõi",
  advice: "Bật camera để bắt đầu nhận diện tư thế.",
};

export default function App() {
  const [isRunning, setIsRunning] = useState(false);

  const [posture, setPosture] = useState(initialPosture);

  const isGood = posture.status === "good";

  const isUnknown = posture.status === "unknown";

  function toggleCamera() {
    if (isRunning) {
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

  return (
    <div className="app">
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

        <div className="dashboard">
          <section className="camera-card">
            <div className="card-title">
              <Camera size={22} />
              <h3>Camera theo dõi</h3>
            </div>

            <WebcamMonitor
              isRunning={isRunning}
              onPostureChange={setPosture}
            />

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
          </section>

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

            <section className="tips-card">
              <div className="card-title">
                <Lightbulb size={22} />
                <h3>Mẹo sử dụng</h3>
              </div>

              <ul>
                <li>Đặt camera ngang tầm mắt.</li>
                <li>Đảm bảo khuôn mặt đủ ánh sáng.</li>
                <li>Để cả hai vai trong khung hình.</li>
                <li>Đặt camera chính diện cơ thể.</li>
              </ul>
            </section>
          </aside>
        </div>
      </main>

      <footer>
        PostureGuard AI • React & MediaPipe
      </footer>
    </div>
  );
}