const STORAGE_KEY = "postureHistory";

export function getHistory() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);

    if (!data) return [];

    const history = JSON.parse(data);

    return Array.isArray(history) ? history : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}


export function saveHistory(goodTime, badTime) {
  const totalTime = goodTime + badTime;

  if (totalTime === 0) return null;

  const score = Math.round(
    (goodTime / totalTime) * 100
  );

  const newSession = {
    id: Date.now(),
    date: new Date().toLocaleString("vi-VN"),
    goodTime,
    badTime,
    totalTime,
    score,
  };

  const history = getHistory();

  history.unshift(newSession);

  const updatedHistory = history.slice(0, 100);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedHistory)
  );

  return updatedHistory;
}

export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
}