import { PoseLandmarker } from "@mediapipe/tasks-vision";

export function drawSkeleton(
  drawingUtils,
  landmarks,
  status
) {
  // Màu mặc định
  let color = "#3b82f6";

  // Chọn màu dựa trên tư thế
  if (status === "good") {
    color = "#22c55e";
  } else if (status !== "unknown") {
    color = "#ef4444";
  }

  // Vẽ đường nối giữa các điểm
  drawingUtils.drawConnectors(
    landmarks,
    PoseLandmarker.POSE_CONNECTIONS,
    {
      color: color,
      lineWidth: 4,
    }
  );

  // Vẽ các điểm trên cơ thể
  drawingUtils.drawLandmarks(
    landmarks,
    {
      color: "#ffffff",
      fillColor: color,
      radius: 5,
      lineWidth: 2,
    }
  );
}