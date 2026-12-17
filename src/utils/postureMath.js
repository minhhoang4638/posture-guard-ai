export function getDistance(p1, p2) {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
}

export function analyzePosture(landmarks) {
  const nose = landmarks?.[0];
  const leftShoulder = landmarks?.[11];
  const rightShoulder = landmarks?.[12];


  if (
    !nose ||
    !leftShoulder ||
    !rightShoulder ||
    (nose.visibility ?? 1) < 0.6 ||
    (leftShoulder.visibility ?? 1) < 0.6 ||
    (rightShoulder.visibility ?? 1) < 0.6
  ) {
    return {
      status: "unknown",
      message: "Chưa nhận diện được",
      advice: "Hãy để khuôn mặt và hai vai trong khung hình.",
    };
  }

  const shoulderWidth = Math.abs(
    leftShoulder.x - rightShoulder.x
  );

  const shoulderTilt = Math.abs(
    leftShoulder.y - rightShoulder.y
  );

  const midShoulderY =
    (leftShoulder.y + rightShoulder.y) / 2;

  const headDistance = midShoulderY - nose.y;

  if (shoulderWidth > 0.55) {
    return {
      status: "too_close",
      message: "Ngồi quá gần!",
      advice: "Hãy lùi ra xa màn hình một chút.",
    };
  }

 
  if (shoulderTilt > 0.06) {
    return {
      status: "tilted",
      message: "Bạn đang nghiêng người!",
      advice: "Hãy điều chỉnh hai vai cân bằng.",
    };
  }

  
  if (headDistance < 0.18) {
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