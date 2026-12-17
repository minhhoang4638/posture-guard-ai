import { History, Trash2 } from "lucide-react";

import { translations } from "../utils/translations";

export default function PostureHistory({
  history,
  onClear,
  formatTime,
  language = "vi",
}) {

  // LANGUAGE

  const t = translations[language];

  return (
    <section className="history-card">

      {/* HISTORY HEADER */}

      <div className="history-header">

        <div className="card-title">

          <History size={22} />

          <h3>{t.history}</h3>

        </div>

        {history.length > 0 && (
          <button
            className="clear-btn"
            onClick={onClear}
          >
            <Trash2 size={16} />

            {t.clearHistory}

          </button>
        )}

      </div>

      {/* EMPTY HISTORY */}

      {history.length === 0 ? (

        <div className="empty-history">

          <History size={40} />

          <p>{t.noHistory}</p>

        </div>

      ) : (

        <div className="table-container">

          <table className="history-table">

            {/* TABLE HEADER */}

            <thead>
              <tr>
                <th>{t.date}</th>
                <th>{t.totalTime}</th>
                <th>{t.goodTime}</th>
                <th>{t.badTime}</th>
                <th>{t.points}</th>
              </tr>
            </thead>

            {/* TABLE DATA */}

            <tbody>
              {history.map((item) => (

                <tr key={item.id}>

                  <td>{item.date}</td>

                  <td>
                    {formatTime(item.totalTime)}
                  </td>

                  <td className="green-text">
                    {formatTime(item.goodTime)}
                  </td>

                  <td className="red-text">
                    {formatTime(item.badTime)}
                  </td>

                  <td>
                    <span
                      className={
                        item.score >= 80
                          ? "score-good"
                          : "score-bad"
                      }
                    >
                      {item.score}/100
                    </span>
                  </td>

                </tr>

              ))}
            </tbody>

          </table>

        </div>

      )}

    </section>
  );
}