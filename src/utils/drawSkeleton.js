import { PoseLandmarker } from "@mediapipe/tasks-vision";

export function drawSkeleton(
  drawingUtils,
  landmarks,
  status
) {
  
  let color = "#3b82f6";

  if (status === "good") {
    color = "#22c55e";
  } else if (status !== "unknown") {
    color = "#ef4444";
  }


  drawingUtils.drawConnectors(
    landmarks,
    PoseLandmarker.POSE_CONNECTIONS,
    {
      color: color,
      lineWidth: 4,
    }
  );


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