// Ambient floating pastel petals & celebratory blush/lilac burst on #envFx
function createEnvelopeFx(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { burst() {}, stop() {}, resume() {} };

  let W = 0;
  let H = 0;
  let raf = 0;
  let running = true;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const petalCols = [
    "rgba(235, 192, 208, 0.85)", // blush pink
    "rgba(214, 152, 178, 0.78)", // rose petal
    "rgba(196, 178, 212, 0.78)", // lilac mist
    "rgba(247, 237, 242, 0.86)", // orchid ivory
  ];

  // Delicate falling floating petals
  const petals = Array.from({ length: 42 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    rx: 3.2 + Math.random() * 4.2,
    ry: 1.8 + Math.random() * 2.4,
    vy: 0.24 + Math.random() * 0.52,
    vx: (Math.random() - 0.5) * 0.25,
    ang: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.018,
    phase: Math.random() * Math.PI * 2,
    col: petalCols[Math.floor(Math.random() * petalCols.length)],
    a: 0.28 + Math.random() * 0.42,
  }));

  // Burst particles (hearts + petals + pearls)
  const sparks = [];

  function drawHeart(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0.3);
    ctx.bezierCurveTo(0, -0.35, -0.8, -0.35, -0.8, 0.25);
    ctx.bezierCurveTo(-0.8, 0.72, 0, 1.0, 0, 1.25);
    ctx.bezierCurveTo(0, 1.0, 0.8, 0.72, 0.8, 0.25);
    ctx.bezierCurveTo(0.8, -0.35, 0, -0.35, 0, 0.3);
    ctx.fill();
    ctx.restore();
  }

  function burst(cx, cy) {
    const colors = ["#f2cad9", "#d7a2b5", "#c8b4d6", "#fff4f8", "#cf6f95", "#e7b2c6"];
    for (let i = 0; i < 64; i++) {
      const ang = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.25;
      const spd = 2.0 + Math.random() * 6.4;
      const roll = Math.random();
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.3,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        size: roll < 0.35 ? 6 + Math.random() * 6 : 3 + Math.random() * 4.5,
        life: 1,
        decay: 0.011 + Math.random() * 0.012,
        col: colors[Math.floor(Math.random() * colors.length)],
        shape: roll < 0.35 ? "heart" : roll < 0.78 ? "petal" : "dot",
      });
    }
  }

  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    const now = performance.now() * 0.001;

    for (const p of petals) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(now * 0.7 + p.phase) * 0.28;
      p.ang += p.spin;
      if (p.y > H + 12) { p.y = -12; p.x = Math.random() * W; }
      if (p.x > W + 12) p.x = -12;
      if (p.x < -12) p.x = W + 12;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.ang);
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.13;
      s.vx *= 0.985;
      s.rot += s.vrot;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.col;
      if (s.shape === "heart") {
        drawHeart(s.x, s.y, s.size, s.rot * 0.25);
      } else if (s.shape === "petal") {
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, s.size * 1.25, s.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    raf = requestAnimationFrame(tick);
  }
  tick();

  return {
    burst,
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resume() {
      if (running) return;
      running = true;
      tick();
    },
  };
}

const TEASES = [
  "wait… these flowers never wilt! 🌸",
  "nice try, Aagi 💐",
  "the orchids got shy and moved it",
  "just accept them for now? 🥹",
  "real bouquet loading… click yes meanwhile!",
  "the 'no' button is allergic to saying no",
  "even in 117 languages, the answer is yes",
  "pretty please, Aagi? 🌷",
];

export function initEnvelope({ startHidden = false, onOpen, onAccept }) {
  const overlay = document.getElementById("envOverlay");
  const envelope = document.getElementById("envelope");
  const seal = document.getElementById("waxSeal");
  const btnYes = document.getElementById("btnYes");
  const btnNo = document.getElementById("btnNo");
  const teaseEl = document.getElementById("letterTease");
  const fxCanvas = document.getElementById("envFx");

  if (!overlay || !envelope || !seal || !btnYes || !btnNo) {
    return { show() {}, isActive: () => false };
  }

  const fx = createEnvelopeFx(fxCanvas);
  let state = startHidden ? "hidden" : "sealed"; // sealed | opening | prompt | accepted | hidden
  let dodges = 0;

  if (startHidden) {
    overlay.classList.add("is-hidden", "is-gone");
    fx.stop();
  }

  function openEnvelope() {
    if (state !== "sealed") return;
    state = "opening";
    onOpen?.();
    overlay.classList.add("is-opening");
    setTimeout(() => {
      if (state !== "opening") return;
      overlay.classList.add("is-open");
      state = "prompt";
    }, 520);
  }

  function moveNoButton() {
    if (state !== "prompt") return;
    dodges++;

    const r = btnNo.getBoundingClientRect();
    const bw = Math.max(82, r.width);
    const bh = Math.max(44, r.height);
    const pad = 22;

    if (!btnNo.classList.contains("is-running")) {
      // Reparent directly under overlay so card transforms don't trap fixed coordinates
      overlay.appendChild(btnNo);
      btnNo.classList.add("is-running");
      btnNo.style.left = `${Math.round(r.left)}px`;
      btnNo.style.top = `${Math.round(r.top)}px`;
      void btnNo.offsetWidth;
    }

    const yesR = btnYes.getBoundingClientRect();
    const maxX = Math.max(pad, window.innerWidth - bw - pad);
    const maxY = Math.max(pad, window.innerHeight - bh - pad);

    let bestX = pad;
    let bestY = pad;
    for (let attempt = 0; attempt < 24; attempt++) {
      const cx = pad + Math.random() * Math.max(1, maxX - pad);
      const cy = pad + Math.random() * Math.max(1, maxY - pad);
      const distFromCur = Math.hypot(cx - r.left, cy - r.top);
      const hitsYes =
        cx < yesR.right + 28 &&
        cx + bw > yesR.left - 28 &&
        cy < yesR.bottom + 24 &&
        cy + bh > yesR.top - 24;
      if (!hitsYes && distFromCur > 110) {
        bestX = cx;
        bestY = cy;
        if (distFromCur > 210) break;
      }
    }

    btnNo.style.left = `${Math.round(bestX)}px`;
    btnNo.style.top = `${Math.round(bestY)}px`;

    const shrink = Math.max(0.84, 1 - dodges * 0.02);
    btnNo.style.transform = `scale(${shrink.toFixed(2)}) rotate(${((Math.random() - 0.5) * 14).toFixed(1)}deg)`;

    teaseEl.textContent = TEASES[(dodges - 1) % TEASES.length];
    teaseEl.classList.add("is-show");
  }

  function resetNoButton() {
    const actions = document.querySelector(".letter-actions");
    btnNo.classList.remove("is-running");
    btnNo.style.left = "";
    btnNo.style.top = "";
    btnNo.style.transform = "";
    if (actions && btnNo.parentElement !== actions) {
      actions.appendChild(btnNo);
    }
    dodges = 0;
    teaseEl.textContent = "";
    teaseEl.classList.remove("is-show");
  }

  function accept() {
    if (state !== "prompt") return;
    state = "accepted";
    const r = btnYes.getBoundingClientRect();
    fx.burst(r.left + r.width / 2, r.top + r.height / 2);
    btnNo.style.opacity = "0";
    btnNo.style.pointerEvents = "none";

    // Start the 3D bouquet bloom immediately as the envelope dissolves
    onAccept?.();

    setTimeout(() => {
      overlay.classList.add("is-hidden");
      setTimeout(() => {
        state = "hidden";
        overlay.classList.add("is-gone");
        btnNo.style.opacity = "";
        btnNo.style.pointerEvents = "";
        fx.stop();
      }, 860);
    }, 360);
  }

  function show() {
    resetNoButton();
    state = "sealed";
    overlay.classList.remove("is-gone", "is-hidden", "is-opening", "is-open");
    fx.resume();
  }

  seal.addEventListener("click", (e) => {
    e.stopPropagation();
    openEnvelope();
  });
  envelope.addEventListener("click", () => {
    if (state === "sealed") openEnvelope();
  });

  const blockAndRun = (e) => {
    e.preventDefault();
    e.stopPropagation();
    moveNoButton();
  };
  btnNo.addEventListener("mouseenter", moveNoButton);
  btnNo.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") moveNoButton();
  });
  btnNo.addEventListener("pointerdown", blockAndRun);
  btnNo.addEventListener("touchstart", blockAndRun, { passive: false });
  btnNo.addEventListener("click", blockAndRun);
  btnNo.addEventListener("focus", () => {
    if (state === "prompt") {
      moveNoButton();
      btnYes.focus({ preventScroll: true });
    }
  });

  overlay.addEventListener("pointermove", (e) => {
    if (state !== "prompt" || e.pointerType === "touch") return;
    const r = btnNo.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 62) {
      moveNoButton();
    }
  });

  btnYes.addEventListener("click", accept);

  return {
    show,
    isActive: () => state !== "hidden",
  };
}
