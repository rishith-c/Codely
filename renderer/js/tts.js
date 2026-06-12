'use strict';

// Listen to a lesson: NVIDIA Magpie TTS (via main process gRPC), with the
// system voice as a fallback so the button always works.

(function (C) {

  let audio = null;
  let activeBtn = null;
  let busy = false;

  function setBtn(state) {  // 'idle' | 'loading' | 'playing'
    if (!activeBtn || !activeBtn.isConnected) return;
    const icon = state === 'loading' ? 'loading codicon-modifier-spin'
      : state === 'playing' ? 'debug-stop' : 'unmute';
    activeBtn.innerHTML = `<i class="codicon codicon-${icon}"></i>`;
    activeBtn.title = state === 'playing' ? 'Stop reading' : 'Read this lesson aloud';
  }

  C.ttsStop = function () {
    if (audio) { audio.pause(); audio = null; }
    try { speechSynthesis.cancel(); } catch { /* unsupported */ }
    setBtn('idle');
    activeBtn = null;
  };

  C.ttsToggle = async function (getText, btn) {
    if (audio || speechSynthesis.speaking || busy) { C.ttsStop(); return; }
    activeBtn = btn;
    busy = true;
    setBtn('loading');
    const text = getText().replace(/\s+/g, ' ').trim().slice(0, 2800);
    try {
      const res = await window.codley.ai.tts(text);
      busy = false;
      if (res.ok) {
        audio = new Audio(`data:${res.mime};base64,${res.audio}`);
        audio.onended = () => C.ttsStop();
        await audio.play();
        setBtn('playing');
        return;
      }
      // fallback: system voice
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      u.onend = () => C.ttsStop();
      speechSynthesis.speak(u);
      setBtn('playing');
    } catch {
      busy = false;
      C.ttsStop();
      C.toast('Couldn\'t read aloud right now');
    }
  };

})(window.Codley);
