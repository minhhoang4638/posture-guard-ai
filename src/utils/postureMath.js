import { getBodyMetrics } from "./calibration";

export function getDistance(p1, p2) {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
}

export function analyzePosture(landmarks, baseline = null) {
  const metrics = getBodyMetrics(landmarks);

  if (!metrics) {
    return {
      status: "unknown",
      message: "Chưa nhận diện được",
      advice: "Hãy để khuôn mặt và hai vai trong khung hình.",
    };
  }

  const { shoulderWidth, shoulderTilt, headDistance } = metrics;

  // Ngưỡng mặc định
  let widthLimit = 0.55;
  let tiltLimit = 0.06;
  let headLimit = 0.18;
  let referenceTilt = 0;

  // Ngưỡng cá nhân hóa
  if (
    baseline &&
    Number.isFinite(baseline.shoulderWidth) &&
    Number.isFinite(baseline.shoulderTilt) &&
    Number.isFinite(baseline.headDistance) &&
    baseline.shoulderWidth > 0 &&
    baseline.headDistance > 0
  ) {
    widthLimit = baseline.shoulderWidth * 1.25;

    tiltLimit = 0.05;

    headLimit = baseline.headDistance * 0.8;

    referenceTilt = baseline.shoulderTilt;
  }

  // Kiểm tra khoảng cách
  if (shoulderWidth > widthLimit) {
    return {
      status: "too_close",
      message: "Ngồi quá gần!",
      advice: "Hãy lùi ra xa màn hình một chút.",
    };
  }

  // Kiểm tra độ nghiêng vai
  if (Math.abs(shoulderTilt - referenceTilt) > tiltLimit) {
    return {
      status: "tilted",
      message: "Bạn đang nghiêng người!",
      advice: "Hãy điều chỉnh hai vai cân bằng.",
    };
  }

  // Kiểm tra cúi đầu
  if (headDistance < headLimit) {
    return {
      status: "slouching",
      message: "Có dấu hiệu cúi đầu!",
      advice: "Hãy ngẩng đầu và điều chỉnh lưng.",
    };
  }

  return {
    status: "good",
    message: "Tư thế tốt!",
    advice: "Hãy tiếp tục duy trì tư thế này.",
  };
}