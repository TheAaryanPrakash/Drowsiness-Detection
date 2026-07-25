(function () {
  const POLL_MS = 400;

  const flashOverlay = document.getElementById("flash-overlay");
  const flashText = document.getElementById("flash-text");
  const statusPill = document.getElementById("status-pill");
  const statusLabel = document.getElementById("status-label");
  const alertBanner = document.getElementById("alert-banner");
  const errorBanner = document.getElementById("error-banner");
  const videoFeed = document.getElementById("video-feed");
  const videoPlaceholder = document.getElementById("video-placeholder");

  const earValue = document.getElementById("ear-value");
  const earThreshold = document.getElementById("ear-threshold");
  const counterValue = document.getElementById("counter-value");
  const consecFrames = document.getElementById("consec-frames");
  const alertCount = document.getElementById("alert-count");
  const faceValue = document.getElementById("face-value");

  let audioCtx = null;
  let beepTimer = null;
  let wasDrowsy = false;

  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch (e) {
      /* audio unavailable, ignore */
    }
  }

  function setDrowsy(active) {
    flashOverlay.classList.toggle("active", active);
    flashText.classList.toggle("active", active);
    alertBanner.classList.toggle("show", active);

    if (active && !wasDrowsy) {
      beep();
      beepTimer = setInterval(beep, 900);
    } else if (!active && wasDrowsy) {
      clearInterval(beepTimer);
    }
    wasDrowsy = active;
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
        setDrowsy(false);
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

      setDrowsy(!!data.drowsy);
    } catch (e) {
      setPill("warn", "Connecting...");
    }
  }

  poll();
  setInterval(poll, POLL_MS);
})();
