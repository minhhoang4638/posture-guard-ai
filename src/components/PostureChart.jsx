import { ChartColumn } from "lucide-react";

import { translations } from "../utils/translations";

export default function PostureChart({
  history,
  language = "vi",
}) {

  // =========================
  // LANGUAGE
  // =========================

  const t = translations[language];

  // =========================
  // RECENT HISTORY
  // =========================

  const recentHistory = history.slice(0, 7).reverse();

  if (recentHistory.length === 0) {
    return null;
  }

  // =========================
  // AVERAGE SCORE
  // =========================

  const averageScore = Math.round(
    recentHistory.reduce(
      (sum, item) => sum + item.score,
      0
    ) / recentHistory.length
  );

  // =========================
  // USER INTERFACE
  // =========================

  return (
    <section className="chart-card">

      {/* CHART TITLE */}

      <div className="card-title">

        <ChartColumn size={22} />

        <h3>{t.chart}</h3>

      </div>

      {/* AVERAGE SCORE */}

      <div className="chart-summary">

        <p>{t.average}</p>

        <h2>{averageScore}/100</h2>

      </div>

      {/* BAR CHART */}

      <div className="chart-container">

        {recentHistory.map((item, index) => (

          <div
            className="chart-item"
            key={item.id}
          >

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
              />

            </div>

            {/* SESSION LABEL */}

            <span className="chart-label">
              {language === "vi" ? "P" : "S"}
              {index + 1}
            </span>

          </div>

        ))}

      </div>

      {/* CHART LEGEND */}

      <div className="chart-legend">

        <span>
          🟢 80–100 {language === "vi" ? "điểm" : "points"}
        </span>

        <span>
          🟠 50–79 {language === "vi" ? "điểm" : "points"}
        </span>

        <span>
          🔴 0–49 {language === "vi" ? "điểm" : "points"}
        </span>

      </div>

    </section>
  );
}