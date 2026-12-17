import { ChartColumn } from "lucide-react";

export default function PostureChart({ history }) {
  const recentHistory = history.slice(0, 7).reverse();

  if (recentHistory.length === 0) {
    return null;
  }

  const averageScore = Math.round(
    recentHistory.reduce(
      (sum, item) => sum + item.score,
      0
    ) / recentHistory.length
  );

  return (
    <section className="chart-card">
      <div className="card-title">
        <ChartColumn size={22} />
        <h3>Thống kê tư thế</h3>
      </div>

      <div className="chart-summary">
        <p>Điểm trung bình các phiên gần nhất</p>
        <h2>{averageScore}/100</h2>
      </div>

      <div className="chart-container">
        {recentHistory.map((item, index) => (
          <div className="chart-item" key={item.id}>
            <span className="chart-score">
              {item.score}
            </span>

            <div className="chart-track">
              <div
                className="chart-bar"
                title={item.date}
                style={{
                  height: `${item.score}%`,
                  backgroundColor:
                    item.score >= 80
                      ? "#22c55e"
                      : item.score >= 50
                      ? "#f59e0b"
                      : "#ef4444",
                }}
              ></div>
            </div>

            <span className="chart-label">
              P{index + 1}
            </span>
          </div>
        ))}
      </div>

      <div className="chart-legend">
        <span>🟢 80–100 điểm</span>
        <span>🟠 50–79 điểm</span>
        <span>🔴 0–49 điểm</span>
      </div>
    </section>
  );
}