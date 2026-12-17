import { History, Trash2 } from "lucide-react";

export default function PostureHistory({
  history,
  onClear,
  formatTime,
}) {
  return (
    <section className="history-card">
      <div className="history-header">
        <div className="card-title">
          <History size={22} />
          <h3>Lịch sử theo dõi</h3>
        </div>

        {history.length > 0 && (
          <button
            className="clear-btn"
            onClick={onClear}
          >
            <Trash2 size={16} />
            Xóa lịch sử
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="empty-history">
          <History size={40} />
          <p>Chưa có dữ liệu theo dõi.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Tổng thời gian</th>
                <th>Ngồi đúng</th>
                <th>Ngồi sai</th>
                <th>Điểm</th>
              </tr>
            </thead>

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