export function speakAlert(status) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  let message = "";

  if (status === "slouching") {
    message = "Bạn đang cúi đầu. Hãy ngồi thẳng lên nhé.";
  } else if (status === "tilted") {
    message = "Bạn đang nghiêng người. Hãy giữ hai vai cân bằng.";
  } else if (status === "too_close") {
    message = "Bạn đang ngồi quá gần màn hình. Hãy lùi lại một chút.";
  } else {
    return;
  }

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = "vi-VN";
  speech.rate = 1;
  speech.pitch = 1;
  speech.volume = 1;

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}