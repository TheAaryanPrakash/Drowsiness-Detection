(function () {
  const POLL_MS = 400;
  const REDUCE_FLASH_KEY = "drowsiness-reduce-flash";

  const flashOverlay = document.getElementById("flash-overlay");
  const flashText = document.getElementById("flash-text");
  const statusPill = document.getElementById("status-pill");
  const statusLabel = document.getElementById("status-label");
  const alertBanner = document.getElementById("alert-banner");
  const errorBanner = document.getElementById("error-banner");
  const videoFeed = document.getElementById("video-feed");
  const videoPlaceholder = document.getElementById("video-placeholder");
  const startGate = document.getElementById("start-gate");
  const startButton = document.getElementById("start-button");
  const reduceFlashToggle = document.getElementById("reduce-flash-toggle");

  const earValue = document.getElementById("ear-value");
  const earThreshold = document.getElementById("ear-threshold");
  const counterValue = document.getElementById("counter-value");
  const consecFrames = document.getElementById("consec-frames");
  const alertCount = document.getElementById("alert-count");
  const faceValue = document.getElementById("face-value");

  let audioCtx = null;
  let beepTimer = null;
  let monitoringStarted = false;
  let currentDrowsy = false;
  let effectsOn = false;

  // ---- Accessibility: reduce/disable the flashing alert ----
  const storedPref = localStorage.getItem(REDUCE_FLASH_KEY);
  let reduceFlash = storedPref === null
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : storedPref === "true";
  reduceFlashToggle.checked = reduceFlash;
  document.body.classList.toggle("reduce-flash", reduceFlash);

  reduceFlashToggle.addEventListener("change", () => {
    reduceFlash = reduceFlashToggle.checked;
    document.body.classList.toggle("reduce-flash", reduceFlash);
    localStorage.setItem(REDUCE_FLASH_KEY, String(reduceFlash));
  });

  // ---- Audio (must be unlocked by a real user gesture) ----
  function getAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function beep() {
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {
      /* audio unavailable, ignore */
    }
  }

  startButton.addEventListener("click", () => {
    getAudioCtx(); // unlock within this click, before any alert can fire
    monitoringStarted = true;
    startGate.classList.add("dismissed");
    applyEffects();
  });

  // ---- Drowsiness effects (screen flash + alarm loop) ----
  function applyEffects() {
    const shouldShow = monitoringStarted && currentDrowsy;
    flashOverlay.classList.toggle("active", shouldShow);
    flashText.classList.toggle("active", shouldShow);

    if (shouldShow && !effectsOn) {
      beep();
      beepTimer = setInterval(beep, 900);
      effectsOn = true;
    } else if (!shouldShow && effectsOn) {
      clearInterval(beepTimer);
      effectsOn = false;
    }
  }

  function setPill(state, label) {
    statusPill.className = "status-pill " + state;
    statusLabel.textContent = label;
  }

  async function poll() {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const data = await res.json();

      if (data.error) {
        errorBanner.textContent = data.error;
        errorBanner.classList.add("show");
        setPill("warn", "Camera unavailable");
        currentDrowsy = false;
        alertBanner.classList.remove("show");
        applyEffects();
        videoFeed.style.display = "none";
        videoPlaceholder.style.display = "flex";
        return;
      }
      errorBanner.classList.remove("show");
      videoFeed.style.display = "block";
      videoPlaceholder.style.display = "none";

      earValue.textContent = data.ear.toFixed(3);
      earThreshold.textContent = data.ear_threshold.toFixed(2);
      counterValue.textContent = data.counter;
      consecFrames.textContent = data.consec_frames;
      alertCount.textContent = data.alert_count;
      faceValue.textContent = data.face_detected ? "Detected" : "Not detected";

      if (data.drowsy) {
        setPill("alert", "Drowsiness alert");
      } else if (data.face_detected) {
        setPill("ok", "Alert & awake");
      } else {
        setPill("warn", "No face detected");
      }

      currentDrowsy = !!data.drowsy;
      alertBanner.classList.toggle("show", currentDrowsy);
      applyEffects();
    } catch (e) {
      setPill("warn", "Connecting...");
    }
  }

  poll();
  setInterval(poll, POLL_MS);
})();
