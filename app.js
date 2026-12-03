const state = {
  sourceMode: 'demo',
  activeFilter: 'none',
  activeTone: 'natural',
  snowEnabled: true,
  soundEnabled: true,
  slotCount: 3,
  photos: [null, null, null, null],
  paperTheme: 'cream',
  borderStyle: 'lights',
  caption: 'Merry Christmas 2026 🎄',
  showDate: true,
  stickers: [],
  manualAnchor: { x: 320, y: 235, scale: 1.0, angle: 0 },
  isDraggingAnchor: false,
  dragOffset: { x: 0, y: 0 },
  latestLandmarks: null,
  uploadedImg: null,
  isBusy: false
};

const videoEl = document.getElementById('webcamVideo');
const boothCanvas = document.getElementById('boothCanvas');
const boothCtx = boothCanvas.getContext('2d');
const stripCanvas = document.getElementById('stripCanvas');
const stripCtx = stripCanvas.getContext('2d');
const countdownOverlay = document.getElementById('countdownOverlay');
const flashOverlay = document.getElementById('flashOverlay');
const trackingBadge = document.getElementById('trackingBadge');

const snowflakes = Array.from({ length: 55 }, () => ({
  x: Math.random() * 640,
  y: Math.random() * 480,
  r: 1.5 + Math.random() * 3,
  speedY: 0.7 + Math.random() * 1.5,
  drift: (Math.random() - 0.5) * 0.8
}));

function playTone(type) {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'shutter') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.19);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch (e) {}
}

let faceMesh = null;
let webcamStream = null;

function initFaceMesh() {
  if (typeof FaceMesh === 'undefined') return;
  faceMesh = new FaceMesh({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
  });
  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  faceMesh.onResults((results) => {
    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      state.latestLandmarks = results.multiFaceLandmarks[0];
      trackingBadge.textContent = '🟢 Face Tracked';
    } else {
      state.latestLandmarks = null;
      if (state.sourceMode === 'webcam') {
        trackingBadge.textContent = '🔍 Looking for face...';
      }
    }
  });
}

async function startWebcam() {
  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' },
      audio: false
    });
    videoEl.srcObject = webcamStream;
    await videoEl.play();
    state.sourceMode = 'webcam';
    trackingBadge.textContent = '📷 Webcam Live';
  } catch (err) {
    alert('Could not access webcam. Using Demo Portrait mode instead!');
    state.sourceMode = 'demo';
  }
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach((t) => t.stop());
    webcamStream = null;
  }
}

function getFaceAnchor() {
  if (state.sourceMode === 'webcam' && state.latestLandmarks) {
    const lm = state.latestLandmarks;
    const nose = { x: (1 - lm[1].x) * 640, y: lm[1].y * 480 };
    const forehead = { x: (1 - lm[10].x) * 640, y: lm[10].y * 480 };
    const chin = { x: (1 - lm[152].x) * 640, y: lm[152].y * 480 };
    const leftCheek = { x: (1 - lm[234].x) * 640, y: lm[234].y * 480 };
    const rightCheek = { x: (1 - lm[454].x) * 640, y: lm[454].y * 480 };

    const faceWidth = Math.hypot(rightCheek.x - leftCheek.x, rightCheek.y - leftCheek.y);
    const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);
    const angle = Math.atan2(rightCheek.y - leftCheek.y, rightCheek.x - leftCheek.x);

    return {
      x: nose.x,
      y: nose.y,
      forehead,
      chin,
      scale: faceWidth / 190,
      faceWidth,
      faceHeight,
      angle
    };
  }

  const m = state.manualAnchor;
  return {
    x: m.x,
    y: m.y,
    forehead: { x: m.x, y: m.y - 85 * m.scale },
    chin: { x: m.x, y: m.y + 95 * m.scale },
    scale: m.scale,
    faceWidth: 190 * m.scale,
    faceHeight: 210 * m.scale,
    angle: m.angle
  };
}

function drawDemoPortrait(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, '#1e3c34');
  grad.addColorStop(1, '#0f201c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 480);

  const lights = [
    [90, 80, '#f4c95d'], [540, 95, '#d9383a'], [140, 360, '#4ad295'],
    [510, 340, '#f4c95d'], [320, 55, '#d9383a']
  ];
  lights.forEach(([lx, ly, color]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fillStyle = color + '33';
    ctx.fill();
  });

  ctx.save();
  ctx.translate(320, 250);
  ctx.fillStyle = '#b8292b';
  ctx.beginPath();
  ctx.ellipse(0, 185, 145, 95, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f5cbb0';
  ctx.beginPath();
  ctx.ellipse(0, -10, 82, 102, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2b211c';
  ctx.beginPath();
  ctx.arc(-28, -22, 6, 0, Math.PI * 2);
  ctx.arc(28, -22, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8c3b3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 14, 26, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawARFilter(ctx, anchor) {
  if (state.activeFilter === 'none') return;

  ctx.save();
  ctx.translate(anchor.x, anchor.y);
  ctx.rotate(anchor.angle);
  const s = anchor.scale;
  ctx.scale(s, s);

  if (state.activeFilter === 'santa') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-78, 15);
    ctx.quadraticCurveTo(-90, 110, 0, 128);
    ctx.quadraticCurveTo(90, 110, 78, 15);
    ctx.quadraticCurveTo(40, 42, 0, 32);
    ctx.quadraticCurveTo(-40, 42, -78, 15);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-24, 24, 28, 11, -0.18, 0, Math.PI * 2);
    ctx.ellipse(24, 24, 28, 11, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d9383a';
    ctx.beginPath();
    ctx.moveTo(-88, -75);
    ctx.quadraticCurveTo(-15, -205, 105, -135);
    ctx.lineTo(88, -75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-94, -88, 188, 28, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(108, -132, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.activeFilter === 'rudolph') {
    ctx.strokeStyle = '#6e472b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-45, -85);
    ctx.lineTo(-75, -165);
    ctx.moveTo(-60, -125);
    ctx.lineTo(-95, -138);
    ctx.moveTo(-66, -142);
    ctx.lineTo(-42, -165);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(45, -85);
    ctx.lineTo(75, -165);
    ctx.moveTo(60, -125);
    ctx.lineTo(95, -138);
    ctx.moveTo(66, -142);
    ctx.lineTo(42, -165);
    ctx.stroke();

    const glow = ctx.createRadialGradient(0, 4, 2, 0, 4, 26);
    glow.addColorStop(0, '#ff595e');
    glow.addColorStop(0.6, '#d90429');
    glow.addColorStop(1, 'rgba(217, 4, 41, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 4, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.activeFilter === 'elf') {
    ctx.fillStyle = '#f3c3a5';
    ctx.beginPath();
    ctx.moveTo(-82, -15);
    ctx.lineTo(-125, -35);
    ctx.lineTo(-80, 12);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(82, -15);
    ctx.lineTo(125, -35);
    ctx.lineTo(80, 12);
    ctx.fill();

    ctx.fillStyle = '#1f7a4c';
    ctx.beginPath();
    ctx.moveTo(-88, -75);
    ctx.lineTo(0, -195);
    ctx.lineTo(88, -75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f4c95d';
    ctx.beginPath();
    ctx.roundRect(-92, -86, 184, 22, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -198, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.activeFilter === 'snowqueen') {
    ctx.fillStyle = '#9be7ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-75, -78);
    ctx.lineTo(-55, -135);
    ctx.lineTo(-28, -98);
    ctx.lineTo(0, -155);
    ctx.lineTo(28, -98);
    ctx.lineTo(55, -135);
    ctx.lineTo(75, -78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (state.activeFilter === 'shades') {
    ctx.fillStyle = '#d9383a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-78, -42, 66, 38, 10);
    ctx.roundRect(12, -42, 66, 38, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-72, -36, 54, 26, 6);
    ctx.roundRect(18, -36, 54, 26, 6);
    ctx.fill();

    ctx.fillStyle = '#f4c95d';
    ctx.fillRect(-12, -30, 24, 8);
  }

  ctx.restore();
}

function getCanvasFilterString() {
  switch (state.activeTone) {
    case 'warm':
      return 'sepia(0.24) saturate(1.25) contrast(1.05) brightness(1.03)';
    case 'frost':
      return 'hue-rotate(12deg) saturate(0.92) contrast(1.08) brightness(1.06)';
    case 'vintage':
      return 'sepia(0.42) contrast(1.15) brightness(0.96)';
    default:
      return 'none';
  }
}

async function renderLoop() {
  boothCtx.save();
  boothCtx.clearRect(0, 0, 640, 480);
  boothCtx.filter = getCanvasFilterString();

  if (state.sourceMode === 'webcam' && videoEl.readyState >= 2) {
    boothCtx.save();
    boothCtx.translate(640, 0);
    boothCtx.scale(-1, 1);
    boothCtx.drawImage(videoEl, 0, 0, 640, 480);
    boothCtx.restore();

    if (faceMesh && !state.isBusy) {
      state.isBusy = true;
      faceMesh.send({ image: videoEl }).finally(() => {
        state.isBusy = false;
      });
    }
  } else if (state.sourceMode === 'upload' && state.uploadedImg) {
    const img = state.uploadedImg;
    const scale = Math.max(640 / img.width, 480 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    boothCtx.drawImage(img, (640 - w) / 2, (480 - h) / 2, w, h);
  } else {
    drawDemoPortrait(boothCtx);
  }

  boothCtx.filter = 'none';

  const anchor = getFaceAnchor();
  drawARFilter(boothCtx, anchor);

  if (state.snowEnabled) {
    boothCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    snowflakes.forEach((f) => {
      f.y += f.speedY;
      f.x += f.drift;
      if (f.y > 480) f.y = -5;
      if (f.x > 640) f.x = 0;
      if (f.x < 0) f.x = 640;
      boothCtx.beginPath();
      boothCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      boothCtx.fill();
    });
  }

  boothCtx.restore();
  requestAnimationFrame(renderLoop);
}

function captureToSlot(slotIndex) {
  playTone('shutter');
  flashOverlay.classList.add('flash');
  setTimeout(() => flashOverlay.classList.remove('flash'), 120);

  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = 640;
  snapCanvas.height = 480;
  snapCanvas.getContext('2d').drawImage(boothCanvas, 0, 0);

  state.photos[slotIndex] = snapCanvas;
  renderStrip();
  updateRetakeButtons();
}

function getNextEmptySlot() {
  for (let i = 0; i < state.slotCount; i++) {
    if (!state.photos[i]) return i;
  }
  return 0;
}

function runCountdownAndSnap(slotIndex) {
  return new Promise((resolve) => {
    let count = 3;
    countdownOverlay.textContent = count;
    countdownOverlay.classList.remove('hidden');
    playTone('beep');

    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        countdownOverlay.textContent = count;
        playTone('beep');
      } else {
        clearInterval(timer);
        countdownOverlay.classList.add('hidden');
        captureToSlot(slotIndex);
        resolve();
      }
    }, 750);
  });
}

async function runAutoBurst() {
  for (let i = 0; i < state.slotCount; i++) {
    await runCountdownAndSnap(i);
    if (i < state.slotCount - 1) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

function renderStrip() {
  const width = 380;
  const slotHeight = 225;
  const padding = 28;
  const gap = 18;
  const footerHeight = 115;
  const height = padding + state.slotCount * slotHeight + (state.slotCount - 1) * gap + footerHeight;

  stripCanvas.width = width;
  stripCanvas.height = height;

  const themes = {
    cream: { bg: '#fcf7ec', text: '#24302c', frame: '#e6dcc8' },
    candycane: { bg: '#fff5f5', text: '#a61c1e', frame: '#f2c6c7' },
    evergreen: { bg: '#133128', text: '#f4c95d', frame: '#255244' },
    festivered: { bg: '#9e1b1e', text: '#fff5e4', frame: '#c9383b' },
    kraft: { bg: '#c8a986', text: '#2e1f14', frame: '#a88763' },
    starry: { bg: '#101829', text: '#f4c95d', frame: '#243454' }
  };
  const theme = themes[state.paperTheme] || themes.cream;

  stripCtx.fillStyle = theme.bg;
  stripCtx.fillRect(0, 0, width, height);

  if (state.paperTheme === 'candycane') {
    stripCtx.save();
    stripCtx.strokeStyle = 'rgba(217, 56, 58, 0.14)';
    stripCtx.lineWidth = 16;
    for (let i = -height; i < width + height; i += 44) {
      stripCtx.beginPath();
      stripCtx.moveTo(i, 0);
      stripCtx.lineTo(i + height, height);
      stripCtx.stroke();
    }
    stripCtx.restore();
  }

  const slotWidth = width - padding * 2;
  for (let i = 0; i < state.slotCount; i++) {
    const y = padding + i * (slotHeight + gap);
    stripCtx.fillStyle = theme.frame;
    stripCtx.fillRect(padding - 4, y - 4, slotWidth + 8, slotHeight + 8);

    if (state.photos[i]) {
      stripCtx.drawImage(state.photos[i], padding, y, slotWidth, slotHeight);
    } else {
      stripCtx.fillStyle = 'rgba(0,0,0,0.08)';
      stripCtx.fillRect(padding, y, slotWidth, slotHeight);
      stripCtx.fillStyle = theme.text;
      stripCtx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      stripCtx.textAlign = 'center';
      stripCtx.fillText(`Photo #${i + 1}`, width / 2, y + slotHeight / 2 + 5);
    }
  }

  drawStripEdgeBorder(stripCtx, width, height, state.borderStyle);

  const footerY = height - footerHeight + 48;
  stripCtx.fillStyle = theme.text;
  stripCtx.textAlign = 'center';
  stripCtx.font = '700 24px "Mountains of Christmas", cursive';
  stripCtx.fillText(state.caption || 'Merry Christmas 🎄', width / 2, footerY);

  if (state.showDate) {
    const dateStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    stripCtx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    stripCtx.globalAlpha = 0.78;
    stripCtx.fillText(`NORTH POLE SNAP • ${dateStr.toUpperCase()}`, width / 2, footerY + 28);
    stripCtx.globalAlpha = 1;
  }

  state.stickers.forEach((st) => {
    stripCtx.font = '32px serif';
    stripCtx.textAlign = 'center';
    stripCtx.textBaseline = 'middle';
    stripCtx.fillText(st.emoji, st.x, st.y);
  });
}

function drawStripEdgeBorder(ctx, w, h, style) {
  if (style === 'minimal') {
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    return;
  }

  if (style === 'gold') {
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    return;
  }

  const perimeterPoints = [];
  const step = 36;
  for (let x = 14; x <= w - 14; x += step) {
    perimeterPoints.push([x, 13]);
    perimeterPoints.push([x, h - 13]);
  }
  for (let y = 46; y <= h - 46; y += step) {
    perimeterPoints.push([13, y]);
    perimeterPoints.push([w - 13, y]);
  }

  const bulbColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'];
  perimeterPoints.forEach(([px, py], idx) => {
    ctx.save();
    if (style === 'lights') {
      ctx.fillStyle = bulbColors[idx % bulbColors.length];
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'holly') {
      ctx.font = '16px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx % 2 === 0 ? '🌿' : '🍒', px, py);
    } else if (style === 'snowflakes') {
      ctx.font = '16px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('❄️', px, py);
    } else if (style === 'gingerbread') {
      ctx.font = '16px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx % 2 === 0 ? '🍪' : '🍬', px, py);
    }
    ctx.restore();
  });
}

function updateRetakeButtons() {
  const bar = document.getElementById('slotRetakeControls');
  bar.innerHTML = '';
  for (let i = 0; i < state.slotCount; i++) {
    const btn = document.createElement('button');
    btn.className = 'retake-mini-btn';
    btn.textContent = `Retake #${i + 1}`;
    btn.onclick = () => runCountdownAndSnap(i);
    bar.appendChild(btn);
  }
}

document.getElementById('startCamBtn').addEventListener('click', startWebcam);
document.getElementById('demoModeBtn').addEventListener('click', () => {
  stopWebcam();
  state.sourceMode = 'demo';
  trackingBadge.textContent = '🎅 Demo Portrait';
});

document.getElementById('photoUploadInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      stopWebcam();
      state.uploadedImg = img;
      state.sourceMode = 'upload';
      trackingBadge.textContent = '🖼️ Uploaded Photo';
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

boothCanvas.addEventListener('mousedown', (e) => {
  if (state.sourceMode === 'webcam' && state.latestLandmarks) return;
  const rect = boothCanvas.getBoundingClientRect();
  const scaleX = 640 / rect.width;
  const scaleY = 480 / rect.height;
  const cx = (e.clientX - rect.left) * scaleX;
  const cy = (e.clientY - rect.top) * scaleY;
  state.isDraggingAnchor = true;
  state.dragOffset = { x: cx - state.manualAnchor.x, y: cy - state.manualAnchor.y };
});

window.addEventListener('mousemove', (e) => {
  if (!state.isDraggingAnchor) return;
  const rect = boothCanvas.getBoundingClientRect();
  const scaleX = 640 / rect.width;
  const scaleY = 480 / rect.height;
  state.manualAnchor.x = (e.clientX - rect.left) * scaleX - state.dragOffset.x;
  state.manualAnchor.y = (e.clientY - rect.top) * scaleY - state.dragOffset.y;
});

window.addEventListener('mouseup', () => {
  state.isDraggingAnchor = false;
});

document.querySelectorAll('.filter-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeFilter = btn.dataset.filter;
  });
});

document.querySelectorAll('.tone-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tone-chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeTone = btn.dataset.tone;
  });
});

document.querySelectorAll('.slot-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.slotCount = Number(btn.dataset.slots);
    renderStrip();
    updateRetakeButtons();
  });
});

document.getElementById('snapSingleBtn').addEventListener('click', () => {
  runCountdownAndSnap(getNextEmptySlot());
});
document.getElementById('burstBtn').addEventListener('click', runAutoBurst);
document.getElementById('clearStripBtn').addEventListener('click', () => {
  state.photos = [null, null, null, null];
  state.stickers = [];
  renderStrip();
});

document.querySelectorAll('.swatch-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.paperTheme = btn.dataset.theme;
    renderStrip();
  });
});

document.querySelectorAll('.border-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.border-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.borderStyle = btn.dataset.border;
    renderStrip();
  });
});

let selectedSticker = '🎄';
document.querySelectorAll('.sticker-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedSticker = btn.dataset.sticker;
    state.stickers.push({
      emoji: selectedSticker,
      x: 60 + Math.random() * 260,
      y: 80 + Math.random() * (stripCanvas.height - 160)
    });
    renderStrip();
  });
});

stripCanvas.addEventListener('click', (e) => {
  const rect = stripCanvas.getBoundingClientRect();
  const scaleX = stripCanvas.width / rect.width;
  const scaleY = stripCanvas.height / rect.height;
  state.stickers.push({
    emoji: selectedSticker,
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  });
  renderStrip();
});

document.getElementById('undoStickerBtn').addEventListener('click', () => {
  state.stickers.pop();
  renderStrip();
});

document.getElementById('stripCaptionInput').addEventListener('input', (e) => {
  state.caption = e.target.value;
  renderStrip();
});

document.getElementById('showDateCheckbox').addEventListener('change', (e) => {
  state.showDate = e.target.checked;
  renderStrip();
});

document.getElementById('snowToggleBtn').addEventListener('click', (e) => {
  state.snowEnabled = !state.snowEnabled;
  e.target.textContent = state.snowEnabled ? '❄️ Snow: ON' : '❄️ Snow: OFF';
  e.target.classList.toggle('active', state.snowEnabled);
});

document.getElementById('soundToggleBtn').addEventListener('click', (e) => {
  state.soundEnabled = !state.soundEnabled;
  e.target.textContent = state.soundEnabled ? '🔔 Sound: ON' : '🔕 Sound: OFF';
});

document.getElementById('downloadStripBtn').addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `north-pole-snap-strip-${Date.now()}.png`;
  link.href = stripCanvas.toDataURL('image/png');
  link.click();
});

initFaceMesh();
updateRetakeButtons();
renderStrip();
renderLoop();