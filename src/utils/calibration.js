

export function getBodyMetrics(landmarks) {
  const nose = landmarks?.[0];
  const leftShoulder = landmarks?.[11];
  const rightShoulder = landmarks?.[12];



  if (
    !nose ||
    !leftShoulder ||
    !rightShoulder
  ) {
    return null;
  }
  if (
    (nose.visibility ?? 1) < 0.6 ||
    (leftShoulder.visibility ?? 1) < 0.6 ||
    (rightShoulder.visibility ?? 1) < 0.6
  ) {
    return null;
  }

  const shoulderWidth = Math.abs(
    leftShoulder.x - rightShoulder.x
  );

  const shoulderTilt =
    leftShoulder.y - rightShoulder.y;


  const midShoulderY =
    (leftShoulder.y + rightShoulder.y) / 2;


  const headDistance =
    midShoulderY - nose.y;

  return {
    shoulderWidth,
    shoulderTilt,
    headDistance,
  };
}



export function calculateBaseline(samples) {
  if (samples.length === 0) {
    return null;
  }

  let totalWidth = 0;
  let totalTilt = 0;
  let totalHeadDistance = 0;

  for (let i = 0; i < samples.length; i++) {
    totalWidth += samples[i].shoulderWidth;

    totalTilt += samples[i].shoulderTilt;

    totalHeadDistance += samples[i].headDistance;
  }

  const baseline = {
    shoulderWidth: totalWidth / samples.length,

    shoulderTilt: totalTilt / samples.length,

    headDistance:
      totalHeadDistance / samples.length,
  };

  return baseline;
}



export function saveCalibration(baseline) {
  localStorage.setItem(
    "postureCalibration",
    JSON.stringify(baseline)
  );
}

export function loadCalibration() {
  try {
    const data = localStorage.getItem(
      "postureCalibration"
    );

    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function clearCalibration() {
  localStorage.removeItem("postureCalibration");
}