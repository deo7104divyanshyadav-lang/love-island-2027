import * as THREE from 'three';

export function createNeonSignTexture(title, subtitle = '', opts = {}) {
  const {
    width = 1024,
    height = 320,
    color = '#ff8bd1',
    glow = '#ff2e93',
    subColor = '#ffe9f7',
    font = 'italic bold 108px "Great Vibes", "Playfair Display", Georgia, serif',
    subFont = '600 34px "Plus Jakarta Sans", sans-serif',
    bg = 'transparent',
    border = false,
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (bg !== 'transparent') {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  if (border) {
    ctx.save();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 10;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 28;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.font = font;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 32;
  ctx.fillStyle = color;
  const titleY = subtitle ? height * 0.44 : height * 0.5;
  ctx.fillText(title, width / 2, titleY);
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fff5fb';
  ctx.fillText(title, width / 2, titleY);
  ctx.restore();

  if (subtitle) {
    ctx.save();
    ctx.font = subFont;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = subColor;
    ctx.fillText(subtitle, width / 2, height * 0.76);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPlaceholderPhotoTexture(index, caption) {
  const palettes = [
    ['#2a1144', '#ff5fb2', '#ffd27a'],
    ['#10234d', '#7c9cff', '#ff99cc'],
    ['#36123a', '#e879f9', '#fde68a'],
    ['#1d1140', '#c084fc', '#fb7185'],
    ['#0f2b46', '#38bdf8', '#f472b6'],
    ['#3a142d', '#fb7185', '#fcd34d'],
  ];
  const [bg, c1, c2] = palettes[index % palettes.length];

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, bg);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Soft stars / sparkles
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 280;
    const r = 1 + Math.random() * 2.5;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heart silhouette
  ctx.save();
  ctx.translate(256, 165);
  ctx.scale(1.85, 1.85);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.shadowColor = '#ff5fb2';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.bezierCurveTo(-45, -18, -50, -52, -20, -52);
  ctx.bezierCurveTo(-6, -52, 0, -40, 0, -34);
  ctx.bezierCurveTo(0, -40, 6, -52, 20, -52);
  ctx.bezierCurveTo(50, -52, 45, -18, 0, 20);
  ctx.fill();
  ctx.restore();

  // Caption bar
  ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
  ctx.fillRect(0, 304, 512, 80);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5fb';
  ctx.font = 'italic 600 28px "Playfair Display", Georgia, serif';
  ctx.fillText(caption, 256, 336);
  ctx.fillStyle = 'rgba(255, 200, 232, 0.85)';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Drop your photo into /public/photos/', 256, 366);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCinemaCanvasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (t, label = 'Our Story') => {
    const grad = ctx.createLinearGradient(0, 0, 640, 360);
    grad.addColorStop(0, '#140a2e');
    grad.addColorStop(0.5, '#3b1557');
    grad.addColorStop(1, '#7c2465');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 360);

    // Floating hearts/bokeh
    for (let i = 0; i < 18; i++) {
      const x = (i * 73 + t * 20 * ((i % 3) + 1)) % 680 - 20;
      const y = 360 - ((i * 59 + t * 35) % 390);
      const r = 6 + (i % 5) * 4;
      ctx.fillStyle = `rgba(255, ${130 + (i % 4) * 30}, 205, 0.25)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe5f4';
    ctx.shadowColor = '#ff5fb2';
    ctx.shadowBlur = 24;
    ctx.font = 'italic bold 58px "Playfair Display", Georgia, serif';
    ctx.fillText(label, 320, 155);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd6eb';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Tap "Play Our Song" to watch our video ♥', 320, 222);

    // Progress bar
    const progress = (t * 0.08) % 1;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(140, 278, 360, 6);
    ctx.fillStyle = '#ff6fb5';
    ctx.fillRect(140, 278, 360 * progress, 6);

    tex.needsUpdate = true;
  };

  draw(0);
  return { texture: tex, draw };
}

export function createWaterBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const wave =
        Math.sin((x / size) * Math.PI * 8 + Math.cos((y / size) * Math.PI * 4)) * 0.5 +
        Math.sin((y / size) * Math.PI * 12) * 0.35 +
        Math.cos(((x + y) / size) * Math.PI * 6) * 0.15;
      const v = Math.floor(128 + wave * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

export function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5c3c31';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    ctx.fillStyle = i % 2 === 0 ? '#694538' : '#53352b';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#2d1a15';
    ctx.fillRect(0, y + 30, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyTextPoints(text = 'LOVE YOU BACCHA', count = 900) {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 106px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = [];
  const step = 4;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const idx = (y * canvas.width + x) * 4;
      if (img[idx + 3] > 140) {
        pixels.push([
          (x - canvas.width / 2) * 0.025, // ~27.5 units wide
          (canvas.height / 2 - y) * 0.025, // ~5.5 units tall
        ]);
      }
    }
  }

  // Randomly sample up to `count` points so text looks crisp & sparkly
  const result = [];
  if (pixels.length === 0) return result;
  for (let i = 0; i < count; i++) {
    const pick = pixels[Math.floor((i / count) * pixels.length) % pixels.length];
    result.push([
      pick[0] + (Math.random() - 0.5) * 0.06,
      pick[1] + (Math.random() - 0.5) * 0.06,
    ]);
  }
  return result;
}
