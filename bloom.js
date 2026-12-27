(function () {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d', { alpha: false });

  const cellW = 3.2;
  const cellH = 5.0;
  let width = 300;
  let height = 300;
  let cols = 80;
  let rows = 50;
  let dpr = 1;

  let zBuffer = new Float32Array(1000);
  let lumBuffer = new Float32Array(1000);
  let rBuffer = new Uint8Array(1000);
  let varBuffer = new Uint8Array(1000);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    const total = cols * rows;
    zBuffer = new Float32Array(total);
    lumBuffer = new Float32Array(total);
    rBuffer = new Uint8Array(total);
    varBuffer = new Uint8Array(total);
  }

  window.addEventListener('resize', resize);
  resize();

  const ramp = ' .,-~:;=+*!?$#%&0123456789ABCDEFWMB8@✿♥❀✦';
  const atlas = document.createElement('canvas');
  const tileW = 14;
  const tileH = 22;
  const colorSteps = 24;
  atlas.width = ramp.length * tileW;
  atlas.height = colorSteps * tileH;
  const actx = atlas.getContext('2d');
  actx.font = 'bold 22px "Courier New", monospace';
  actx.textAlign = 'center';
  actx.textBaseline = 'middle';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  for (let rowIdx = 0; rowIdx < colorSteps; rowIdx++) {
    const k = rowIdx / (colorSteps - 1);
    let r, g, b;
    if (k < 0.14) {
      const m = k / 0.14;
      r = lerp(135, 195, m);
      g = lerp(195, 235, m);
      b = lerp(90, 135, m);
    } else if (k < 0.50) {
      const m = (k - 0.14) / 0.36;
      r = lerp(225, 255, m);
      g = lerp(92, 148, m);
      b = lerp(112, 162, m);
    } else if (k < 0.84) {
      const m = (k - 0.50) / 0.34;
      r = 255;
      g = lerp(148, 224, m);
      b = lerp(162, 222, m);
    } else {
      const m = (k - 0.84) / 0.16;
      r = 255;
      g = lerp(224, 252, m);
      b = lerp(222, 255, m);
    }

    const cr = r | 0;
    const cg = g | 0;
    const cb = b | 0;
    actx.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
    actx.shadowColor = 'rgba(' + cr + ',' + cg + ',' + cb + ',0.75)';
    actx.shadowBlur = 4;

    for (let colIdx = 1; colIdx < ramp.length; colIdx++) {
      actx.fillText(ramp[colIdx], colIdx * tileW + 7, rowIdx * tileH + 11);
    }
  }

  const rawPts = [];
  const goldenAngle = 2.399963229728653;

  const domeFlowers = [
    { cx: 0,   cy: 24, cz: 6,   size: 1.38, rx: 0.04,  rz: 0.02,  shift: 0.00 },
    { cx: -36, cy: 16, cz: 42,  size: 1.32, rx: 0.28,  rz: 0.24,  shift: 0.03 },
    { cx: 28,  cy: 14, cz: 46,  size: 1.30, rx: 0.32,  rz: -0.20, shift: 0.05 },
    { cx: -54, cy: 10, cz: -4,  size: 1.28, rx: -0.04, rz: 0.38,  shift: 0.07 },
    { cx: 54,  cy: 12, cz: 4,   size: 1.28, rx: 0.06,  rz: -0.36, shift: 0.09 },
    { cx: -30, cy: 16, cz: -42, size: 1.26, rx: -0.30, rz: 0.22,  shift: 0.11 },
    { cx: 32,  cy: 16, cz: -40, size: 1.26, rx: -0.28, rz: -0.24, shift: 0.13 },
    { cx: -70, cy: 0,  cz: 28,  size: 1.20, rx: 0.24,  rz: 0.48,  shift: 0.15 },
    { cx: 70,  cy: 0,  cz: 30,  size: 1.20, rx: 0.26,  rz: -0.46, shift: 0.17 },
    { cx: -68, cy: -2, cz: -32, size: 1.18, rx: -0.26, rz: 0.46,  shift: 0.19 },
    { cx: 68,  cy: -2, cz: -30, size: 1.18, rx: -0.24, rz: -0.48, shift: 0.21 },
    { cx: 0,   cy: 4,  cz: 68,  size: 1.16, rx: 0.52,  rz: 0.00,  shift: 0.23 },
    { cx: 0,   cy: 4,  cz: -68, size: 1.16, rx: -0.52, rz: 0.00,  shift: 0.25 }
  ];

  function transformFlowerPt(fl, cosRx, sinRx, cosRz, sinRz, dist, side, cup, curl, tilt, azim, yBase) {
    const sinT = Math.sin(tilt);
    const cosT = Math.cos(tilt);
    const radial = dist * sinT + (cup - curl) * cosT;
    const heightUp = dist * cosT - (cup - curl) * sinT + yBase;
    const cosA = Math.cos(azim);
    const sinA = Math.sin(azim);
    const lx = radial * cosA - side * sinA;
    const lz = radial * sinA + side * cosA;
    const y1 = heightUp * cosRx - lz * sinRx;
    const z1 = heightUp * sinRx + lz * cosRx;
    const x2 = lx * cosRz - y1 * sinRz;
    const y2 = lx * sinRz + y1 * cosRz;
    return [fl.cx + x2, -(fl.cy + y2), fl.cz + z1];
  }

  domeFlowers.forEach(function (fl, fIdx) {
    const cosRx = Math.cos(fl.rx);
    const sinRx = Math.sin(fl.rx);
    const cosRz = Math.cos(fl.rz);
    const sinRz = Math.sin(fl.rz);

    const petalCount = 34;
    for (let p = 0; p < petalCount; p++) {
      const tIdx = p / (petalCount - 1);
      const azim = p * goldenAngle;

      const maxLen = (9 + Math.pow(tIdx, 0.78) * 32) * fl.size;
      const maxWid = (9 + Math.pow(tIdx, 0.72) * 23) * fl.size;

      const closedTilt = 0.05 + tIdx * 0.22;
      const openTilt = 0.12 + Math.pow(tIdx, 0.82) * 1.08;
      const yBase = (15 - Math.pow(tIdx, 1.05) * 22) * fl.size;

      const uSteps = 22;
      for (let iu = 1; iu <= uSteps; iu++) {
        const u = iu / uSteps;
        const dist = u * maxLen;

        const roundProfile = Math.pow(Math.sin(Math.pow(u, 0.48) * Math.PI), 0.62);
        const halfW = roundProfile * maxWid;
        const vSteps = Math.max(1, Math.floor(halfW / 0.78));

        for (let iv = -vSteps; iv <= vSteps; iv++) {
          const v = iv / vSteps;
          const side = v * halfW;

          const bowlCup = (1 - v * v) * Math.sin(u * Math.PI) * (6 + tIdx * 6) * fl.size;
          const inwardLip = Math.pow(u, 2.2) * (8 - tIdx * 5) * fl.size;

          const topLip = smoothstep(0.84, 1.0, u);
          const sideRim = smoothstep(0.86, 1.0, Math.abs(v));
          const greenCore = (1 - smoothstep(0.06, 0.22, tIdx)) * (1 - smoothstep(0.42, 0.85, u));

          const bicolorMix = smoothstep(0.26, 0.76, tIdx);
          let tone = lerp(0.16, 0.48, Math.pow(u, 1.1)) * (1 - bicolorMix) + lerp(0.52, 0.82, Math.pow(u, 1.1)) * bicolorMix;
          tone = lerp(tone, 0.83, Math.max(topLip, sideRim * 0.55));
          tone = lerp(tone, 0.06, greenCore);

          const deepCrease = lerp(0.32, 0.96, Math.pow(u, 1.15));
          const petalPillow = 1.0 - v * v * 0.20;
          let baseShade = deepCrease * petalPillow;
          baseShade = lerp(baseShade, 1.0, topLip);
          baseShade = lerp(baseShade, 0.96, greenCore);

          const pClosed = transformFlowerPt(fl, cosRx, sinRx, cosRz, sinRz, dist, side, bowlCup, inwardLip, closedTilt, azim + 0.65, yBase);
          const pOpen = transformFlowerPt(fl, cosRx, sinRx, cosRz, sinRz, dist, side, bowlCup, inwardLip, openTilt, azim, yBase);

          rawPts.push({
            x0: pClosed[0] * 0.35, y0: pClosed[1] + 35, z0: pClosed[2] * 0.35,
            x1: pOpen[0],          y1: pOpen[1],      z1: pOpen[2],
            t0: fl.shift + tIdx * 0.18,
            t1: Math.min(1.0, fl.shift + 0.65 + tIdx * 0.25),
            tone: tone,
            shade: baseShade,
            glyphVar: (p * 3 + iu * 2 + Math.abs(iv) + fIdx) % 5
          });
        }
      }
    }
  });
  const totalPts = rawPts.length;
  const arrX0 = new Float32Array(totalPts);
  const arrY0 = new Float32Array(totalPts);
  const arrZ0 = new Float32Array(totalPts);
  const arrDX = new Float32Array(totalPts);
  const arrDY = new Float32Array(totalPts);
  const arrDZ = new Float32Array(totalPts);
  const arrT0 = new Float32Array(totalPts);
  const arrInvSpan = new Float32Array(totalPts);
  const arrTone = new Float32Array(totalPts);
  const arrShade = new Float32Array(totalPts);
  const arrVar = new Uint8Array(totalPts);

  for (let i = 0; i < totalPts; i++) {
    const p = rawPts[i];
    arrX0[i] = p.x0;
    arrY0[i] = p.y0;
    arrZ0[i] = p.z0;
    arrDX[i] = p.x1 - p.x0;
    arrDY[i] = p.y1 - p.y0;
    arrDZ[i] = p.z1 - p.z0;
    arrT0[i] = p.t0;
    arrInvSpan[i] = 1 / Math.max(0.05, p.t1 - p.t0);
    arrTone[i] = p.tone;
    arrShade[i] = p.shade;
    arrVar[i] = p.glyphVar;
  }
  rawPts.length = 0;

  const startTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);

    zBuffer.fill(-99999);
    lumBuffer.fill(0);

    const sec = (now - startTime) / 1000;
    const bloom = smoothstep(0.0, 3.6, sec);
    const breathe = sec > 3.6 ? Math.sin((sec - 3.6) * 1.2) * 0.022 : 0;
    const totalBloom = bloom + breathe;

    const rotY = sec * 0.34;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);

    const tiltX = 0.76;
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);

    const baseDim = Math.min(width, height * 0.92);
    const scale = (baseDim / 192) * (0.45 + totalBloom * 0.55);
    const halfW = width * 0.5;
    const halfH = height * 0.52;
    const invCellW = 1 / cellW;
    const invCellH = 1 / cellH;
    const maxToneIdx = colorSteps - 1;

    for (let i = 0; i < totalPts; i++) {
      let k = (totalBloom - arrT0[i]) * arrInvSpan[i];
      if (k < 0) k = 0;
      else if (k > 1) k = 1;
      const ease = k * k * (3 - 2 * k);

      const x = arrX0[i] + arrDX[i] * ease;
      const y = arrY0[i] + arrDY[i] * ease;
      const z = arrZ0[i] + arrDZ[i] * ease;

      const rx = x * cosY - z * sinY;
      const rz0 = x * sinY + z * cosY;
      const ry = y * cosX - rz0 * sinX;
      const rz = y * sinX + rz0 * cosX;

      const pr = 360 / (420 + rz);
      const sx = halfW + rx * pr * scale;
      const sy = halfH + ry * pr * scale;

      const col = (sx * invCellW) | 0;
      const row = (sy * invCellH) | 0;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

      const cellIdx = row * cols + col;
      const depth = -rz;

      if (depth > zBuffer[cellIdx]) {
        zBuffer[cellIdx] = depth;

        let depthShade = (depth + 135) * 0.0072;
        if (depthShade < 0.82) depthShade = 0.82;
        else if (depthShade > 1.25) depthShade = 1.25;

        let lum = arrShade[i] * depthShade;
        if (lum < 0.42) lum = 0.42;
        else if (lum > 1.0) lum = 1.0;

        lumBuffer[cellIdx] = lum;
        rBuffer[cellIdx] = (arrTone[i] * maxToneIdx) | 0;
        varBuffer[cellIdx] = arrVar[i];
      }
    }

    ctx.fillStyle = '#020103';
    ctx.fillRect(0, 0, width, height);

    const maxRamp = ramp.length - 1;
    for (let r = 0; r < rows; r++) {
      const py = r * cellH;
      const rowOffset = r * cols;
      for (let c = 0; c < cols; c++) {
        const idx = rowOffset + c;
        const lum = lumBuffer[idx];
        if (lum > 0.05) {
          let cIdx = ((lum * (maxRamp - 8)) | 0) + 4 + varBuffer[idx];
          if (cIdx < 8) cIdx = 8;
          else if (cIdx > maxRamp) cIdx = maxRamp;
          const rowTone = rBuffer[idx];
          ctx.drawImage(atlas, cIdx * tileW, rowTone * tileH, tileW, tileH, c * cellW, py, cellW, cellH);
        }
      }
    }
  }

  requestAnimationFrame(animate);
})();
