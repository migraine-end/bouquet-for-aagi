// Smooth fade-in / fade-out background music controller for "Sun Mere Humsafar"
export function initAudio() {
  const audio = document.getElementById("bgm");
  const buttons = [
    document.getElementById("musicBtn"),
    document.getElementById("envMusicBtn"),
  ].filter(Boolean);

  if (!audio) {
    return { start() {}, toggle() {}, isPlaying: () => false };
  }

  const TARGET_VOL = 0.72;
  let fadeRaf = 0;
  let userMuted = false;

  audio.volume = 0;
  audio.loop = true;

  function setButtonsState(playing) {
    for (const btn of buttons) {
      btn.classList.toggle("is-playing", playing);
      btn.setAttribute("aria-pressed", String(playing));
      const label = btn.querySelector(".music-label");
      const icon = btn.querySelector(".music-icon");
      if (icon) icon.textContent = playing ? "♪" : "♪̸";
      if (label) {
        label.textContent = btn.id === "envMusicBtn"
          ? (playing ? "playing" : "music")
          : (playing ? "music on" : "music off");
      }
      btn.title = playing ? "Pause music (M)" : "Play Sun Mere Humsafar (M)";
    }
  }

  function fadeTo(target, durationMs, onDone) {
    cancelAnimationFrame(fadeRaf);
    const startVol = audio.volume;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / durationMs);
      const ease = k * k * (3 - 2 * k);
      audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * ease));
      if (k < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function start(force = false) {
    if (userMuted && !force) return;
    userMuted = false;
    if (!audio.paused && audio.volume > 0.05) {
      fadeTo(TARGET_VOL, 600);
      setButtonsState(true);
      return;
    }
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          setButtonsState(true);
          fadeTo(TARGET_VOL, 1400);
        })
        .catch(() => {
          // Autoplay blocked until the next user gesture
          setButtonsState(false);
        });
    } else {
      setButtonsState(!audio.paused);
      fadeTo(TARGET_VOL, 1400);
    }
  }

  function pause() {
    userMuted = true;
    setButtonsState(false);
    if (audio.paused) return;
    fadeTo(0, 420, () => {
      audio.pause();
    });
  }

  function toggle() {
    if (audio.paused || userMuted) start(true);
    else pause();
  }

  for (const btn of buttons) {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggle();
    });
  }

  audio.addEventListener("play", () => setButtonsState(true));
  audio.addEventListener("pause", () => setButtonsState(false));

  setButtonsState(false);

  return {
    start,
    pause,
    toggle,
    isPlaying: () => !audio.paused && !userMuted,
  };
}
