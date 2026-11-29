/* =====================================================================
   textures.js — процедурные материалы для сезонной 3D-модели
   Все текстуры рисуются на canvas при загрузке: без внешних файлов,
   с бесшовной развёрткой по обеим осям.
   ===================================================================== */
'use strict';

const TEX = {};

function makeTex(w, h, draw, opts = {}){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const rep = opts.repeat ?? 1;
  t.repeat.set(rep, rep);
  t.anisotropy = opts.aniso ?? 8;
  if(opts.srgb !== false) t.encoding = THREE.sRGBEncoding;
  return t;
}

/* зерно: мелкий шум по всей площади */
function grain(x, w, h, n, alpha = .05, size = 2){
  for(let i = 0; i < n; i++){
    const g = Math.random() > .5 ? 255 : 0;
    x.fillStyle = `rgba(${g},${g},${g},${alpha * (.4 + Math.random())})`;
    x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * size, 1 + Math.random() * size);
  }
}
/* мягкое пятно с обёрткой по краям — бесшовность */
function blot(x, w, h, px, py, r, inner, outer){
  for(const dx of [-w, 0, w]) for(const dy of [-h, 0, h]){
    const cx = px + dx, cy = py + dy;
    if(cx < -r || cy < -r || cx > w + r || cy > h + r) continue;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
  }
}
/* травинка с обёрткой */
function blade(x, w, h, px, py, len, lean, color, width = 1.2){
  for(const dx of [-w, 0, w]) for(const dy of [-h, 0, h]){
    const cx = px + dx, cy = py + dy;
    if(cx < -4 || cy < -len || cx > w + 4 || cy > h + 4) continue;
    x.strokeStyle = color; x.lineWidth = width;
    x.beginPath(); x.moveTo(cx, cy);
    x.quadraticCurveTo(cx + lean * .5, cy - len * .6, cx + lean, cy - len);
    x.stroke();
  }
}
/* кирпичик коры с обёрткой */
function chip(x, w, h, px, py, len, wd, ang, fill, edge){
  for(const dx of [-w, 0, w]) for(const dy of [-h, 0, h]){
    const cx = px + dx, cy = py + dy;
    if(cx < -40 || cy < -40 || cx > w + 40 || cy > h + 40) continue;
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.fillStyle = fill; x.beginPath(); x.roundRect(-len / 2, -wd / 2, len, wd, wd / 2); x.fill();
    x.strokeStyle = edge; x.lineWidth = 1; x.stroke();
    x.restore();
  }
}

function buildTextures(){
  /* ---------------- луг за забором ---------------- */
  TEX.grassOutside = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7001);
    x.fillStyle = "#495c28"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 90; i++){
      blot(x, w, h, r() * w, r() * h, 30 + r() * 80,
        `rgba(${70 + r() * 40 | 0},${86 + r() * 34 | 0},${34 + r() * 22 | 0},.35)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 90; i++){
      blot(x, w, h, r() * w, r() * h, 24 + r() * 70,
        `rgba(${96 + r() * 40 | 0},${104 + r() * 34 | 0},${44 + r() * 26 | 0},.22)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 9000; i++){
      const g = 92 + r() * 62;
      blade(x, w, h, r() * w, r() * h, 5 + r() * 11, (r() - .5) * 5,
        `rgb(${(g * .72) | 0},${g | 0},${(g * .46) | 0})`, .8 + r() * .8);
    }
    for(let i = 0; i < 120; i++){
      x.fillStyle = `rgba(${210 + r() * 45 | 0},${200 + r() * 50 | 0},${140 + r() * 70 | 0},${.25 + r() * .4})`;
      x.beginPath(); x.arc(r() * w, r() * h, .8 + r() * 1.6, 0, 6.2832); x.fill();
    }
    grain(x, w, h, 2200, .05, 2);
  });
  TEX.grassOutside.repeat.set(34, 34);

  /* ---------------- газон ---------------- */
  TEX.lawn = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7002);
    x.fillStyle = "#54712c"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 16; i++){                       // полосы косилки
      x.fillStyle = i % 2 ? "rgba(214,232,170,.055)" : "rgba(20,40,10,.06)";
      x.fillRect(0, i * h / 16, w, h / 32);
    }
    for(let i = 0; i < 40; i++){
      blot(x, w, h, r() * w, r() * h, 40 + r() * 90,
        `rgba(${70 + r() * 30 | 0},${104 + r() * 40 | 0},${40 + r() * 20 | 0},.25)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 14000; i++){
      const g = 104 + r() * 70;
      blade(x, w, h, r() * w, r() * h, 4 + r() * 8, (r() - .5) * 3.2,
        `rgb(${(g * .66) | 0},${g | 0},${(g * .42) | 0})`, .7 + r() * .6);
    }
    for(let i = 0; i < 70; i++){                       // клевер и мелкие цветы
      x.fillStyle = r() > .5 ? "rgba(228,232,206,.5)" : "rgba(240,226,120,.45)";
      x.beginPath(); x.arc(r() * w, r() * h, .9 + r() * 1.5, 0, 6.2832); x.fill();
    }
    grain(x, w, h, 2600, .045, 2);
  });
  TEX.lawn.repeat.set(.42, .42);

  /* ---------------- тротуарная плитка «Шунгит» ---------------- */
  TEX.pave = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7003);
    x.fillStyle = "#23262a"; x.fillRect(0, 0, w, h);           // песчаный шов
    const cols = 5, rows = 10, tw = w / cols, th = h / rows;
    for(let j = 0; j < rows; j++){
      for(let i = -1; i <= cols; i++){
        const off = (j % 2) ? tw / 2 : 0;
        const px = i * tw + off, py = j * th;
        const g = 60 + r() * 24, warm = r() * .06;
        x.fillStyle = `rgb(${(g * (1 + warm)) | 0},${(g * 1.02) | 0},${(g * 1.05) | 0})`;
        x.fillRect(px + 1.4, py + 1.4, tw - 2.8, th - 2.8);
        const gr = x.createLinearGradient(0, py, 0, py + th);
        gr.addColorStop(0, "rgba(255,255,255,.13)");
        gr.addColorStop(.18, "rgba(255,255,255,.02)");
        gr.addColorStop(.82, "rgba(0,0,0,.04)");
        gr.addColorStop(1, "rgba(0,0,0,.18)");
        x.fillStyle = gr; x.fillRect(px + 1.4, py + 1.4, tw - 2.8, th - 2.8);
        for(let k = 0; k < 30; k++){                            // зерно камня
          const v = r() > .5 ? 255 : 0;
          x.fillStyle = `rgba(${v},${v},${v},${.03 + r() * .05})`;
          x.fillRect(px + 2 + r() * (tw - 4), py + 2 + r() * (th - 4), 1 + r() * 3, 1 + r() * 2);
        }
        if(r() > .82){                                          // скол
          x.fillStyle = "rgba(24,26,28,.85)";
          const cx = px + 2 + r() * (tw - 6), cy = py + 2 + r() * (th - 6);
          x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 3, cy + 1.5); x.lineTo(cx + 1, cy + 3); x.fill();
        }
      }
    }
    for(let i = 0; i < 34; i++){                                // загрязнения
      blot(x, w, h, r() * w, r() * h, 16 + r() * 60,
        `rgba(${26 + r() * 18 | 0},${34 + r() * 18 | 0},${24 + r() * 12 | 0},${.06 + r() * .12})`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 800; i++){                               // мох в швах
      x.fillStyle = `rgba(${72 + r() * 34 | 0},${104 + r() * 40 | 0},${52 + r() * 26 | 0},${.10 + r() * .3})`;
      x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    grain(x, w, h, 3600, .05, 2);
  });
  TEX.pave.repeat.set(.5, .5);

  TEX.paveBump = makeTex(512, 512, (x, w, h) => {
    x.fillStyle = "#4a4a4a"; x.fillRect(0, 0, w, h);
    const cols = 5, rows = 10, tw = w / cols, th = h / rows;
    for(let j = 0; j < rows; j++) for(let i = -1; i <= cols; i++){
      const off = (j % 2) ? tw / 2 : 0, px = i * tw + off, py = j * th;
      const g = x.createLinearGradient(0, py, 0, py + th);
      g.addColorStop(0, "#d6d6d6"); g.addColorStop(1, "#a8a8a8");
      x.fillStyle = g; x.fillRect(px + 1.4, py + 1.4, tw - 2.8, th - 2.8);
    }
    grain(x, w, h, 2000, .12, 2);
  }, { srgb: false });
  TEX.paveBump.repeat.set(.5, .5);

  /* ---------------- парковка ---------------- */
  TEX.park = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7004);
    x.fillStyle = "#1e2124"; x.fillRect(0, 0, w, h);
    const cols = 7, rows = 14, tw = w / cols, th = h / rows;
    for(let j = 0; j < rows; j++) for(let i = -1; i <= cols; i++){
      const off = (j % 2) ? tw / 2 : 0, px = i * tw + off, py = j * th;
      const g = 54 + r() * 20;
      x.fillStyle = `rgb(${g | 0},${(g * 1.02) | 0},${(g * 1.05) | 0})`;
      x.fillRect(px + 1, py + 1, tw - 2, th - 2);
      x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(px + 1, py + 1, tw - 2, 1);
      x.fillStyle = "rgba(0,0,0,.16)"; x.fillRect(px + 1, py + th - 2, tw - 2, 1);
    }
    for(let i = 0; i < 26; i++){                                // следы шин
      blot(x, w, h, r() * w, r() * h, 20 + r() * 60, `rgba(16,16,16,${.06 + r() * .1})`, "rgba(0,0,0,0)");
    }
    grain(x, w, h, 4000, .06, 2);
  });
  TEX.park.repeat.set(.55, .55);

  /* ---------------- мульча из коры ---------------- */
  TEX.mulch = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7005);
    x.fillStyle = "#3b2818"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 90; i++){
      blot(x, w, h, r() * w, r() * h, 12 + r() * 40, "rgba(12,8,6,.5)", "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 1500; i++){
      const len = 12 + r() * 44, wd = 4 + r() * 8;
      const g = 58 + r() * 58;
      chip(x, w, h, r() * w, r() * h, len, wd, r() * 6.283,
        `rgb(${(g * 1.42) | 0},${(g * .96) | 0},${(g * .62) | 0})`,
        `rgba(${(g * .5) | 0},${(g * .34) | 0},${(g * .2) | 0},.9)`);
    }
    for(let i = 0; i < 40; i++){                                 // опавшие листья
      const px = r() * w, py = r() * h;
      x.save(); x.translate(px, py); x.rotate(r() * 6.283);
      x.fillStyle = `rgba(${96 + r() * 60 | 0},${74 + r() * 40 | 0},${30 + r() * 26 | 0},.8)`;
      x.beginPath(); x.ellipse(0, 0, 9 + r() * 8, 4 + r() * 4, 0, 0, 6.2832); x.fill();
      x.restore();
    }
    grain(x, w, h, 3000, .09, 2);
  });
  TEX.mulch.repeat.set(.62, .62);

  /* ---------------- настил террасы ---------------- */
  TEX.deck = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7006);
    const planks = 6, ph = h / planks;
    for(let i = 0; i < planks; i++){
      const base = 96 + r() * 34;
      x.fillStyle = `rgb(${(base * 1.3) | 0},${(base * .98) | 0},${(base * .72) | 0})`;
      x.fillRect(0, i * ph, w, ph);
      for(let k = 0; k < 110; k++){
        const yy = i * ph + 3 + r() * (ph - 6);
        x.strokeStyle = `rgba(${(base * .58) | 0},${(base * .44) | 0},${(base * .3) | 0},${.08 + r() * .16})`;
        x.lineWidth = .6 + r() * 1.1;
        x.beginPath(); x.moveTo(0, yy);
        x.bezierCurveTo(w * .33, yy + (r() - .5) * 4, w * .66, yy + (r() - .5) * 4, w, yy + (r() - .5) * 3);
        x.stroke();
      }
      for(let k = 0; k < 2; k++){                                 // сучки
        const kx = r() * w, ky = i * ph + ph * .5 + (r() - .5) * ph * .5;
        blot(x, w, h, kx, ky, 8 + r() * 7, "rgba(58,36,20,.9)", "rgba(58,36,20,0)");
      }
      x.fillStyle = "rgba(22,14,8,.75)"; x.fillRect(0, i * ph, w, 2.2);
      x.fillStyle = "rgba(255,255,255,.1)"; x.fillRect(0, i * ph + 2.2, w, 1.2);
      x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(0, i * ph + ph - 3, w, 2);
    }
    grain(x, w, h, 2400, .06, 2);
  });
  TEX.deck.repeat.set(1.1, 1.1);

  /* ---------------- штукатурка фасада ---------------- */
  TEX.plaster = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7007);
    x.fillStyle = "#ded7c7"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 26; i++){                                  // следы тёрки
      blot(x, w, h, r() * w, r() * h, 30 + r() * 90,
        `rgba(${214 + r() * 26 | 0},${208 + r() * 24 | 0},${192 + r() * 22 | 0},.5)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 18; i++){
      blot(x, w, h, r() * w, r() * h, 26 + r() * 70, "rgba(168,158,140,.18)", "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 2600; i++){
      x.fillStyle = r() > .5 ? "rgba(255,255,255,.12)" : "rgba(150,142,124,.12)";
      x.beginPath(); x.arc(r() * w, r() * h, .7 + r() * 1.6, 0, 6.2832); x.fill();
    }
    grain(x, w, h, 5000, .055, 2);
  });
  TEX.plaster.repeat.set(.35, .35);

  /* ---------------- кровля: фальцевая сталь ---------------- */
  TEX.roof = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7008);
    x.fillStyle = "#3b4045"; x.fillRect(0, 0, w, h);
    const seams = 6, sw = w / seams;
    for(let i = 0; i < seams; i++){
      const g = x.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
      g.addColorStop(0, "rgba(0,0,0,.35)");
      g.addColorStop(.08, "rgba(255,255,255,.10)");
      g.addColorStop(.5, "rgba(255,255,255,.04)");
      g.addColorStop(.92, "rgba(255,255,255,.10)");
      g.addColorStop(1, "rgba(0,0,0,.4)");
      x.fillStyle = g; x.fillRect(i * sw, 0, sw, h);
      x.fillStyle = "rgba(18,20,22,.9)"; x.fillRect(i * sw - 1.6, 0, 3.2, h);
      x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(i * sw + 1.6, 0, 1.4, h);
    }
    for(let i = 0; i < 40; i++){                                   // потёки и пыль
      blot(x, w, h, r() * w, r() * h, 10 + r() * 50, `rgba(30,28,24,${.05 + r() * .12})`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 26; i++){                                   // ржавые точки
      blot(x, w, h, r() * w, r() * h, 2 + r() * 7, "rgba(120,66,34,.35)", "rgba(120,66,34,0)");
    }
    grain(x, w, h, 3000, .05, 2);
  });
  TEX.roof.repeat.set(1.4, 1.4);

  /* ---------------- кора лиственных ---------------- */
  TEX.bark = makeTex(256, 512, (x, w, h) => {
    const r = rnd(7009);
    x.fillStyle = "#5b4a3a"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 26; i++){
      blot(x, w, h, r() * w, r() * h, 12 + r() * 40, `rgba(${70 + r() * 30 | 0},${56 + r() * 24 | 0},${42 + r() * 18 | 0},.6)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 240; i++){                                  // продольные трещины
      const px = r() * w, wd = 1 + r() * 4, dark = 24 + r() * 30;
      x.strokeStyle = `rgba(${dark | 0},${(dark * .8) | 0},${(dark * .62) | 0},${.35 + r() * .4})`;
      x.lineWidth = wd;
      x.beginPath(); x.moveTo(px, -5);
      x.bezierCurveTo(px + (r() - .5) * 10, h * .3, px + (r() - .5) * 10, h * .7, px + (r() - .5) * 8, h + 5);
      x.stroke();
    }
    for(let i = 0; i < 30; i++){                                   // лишайник
      blot(x, w, h, r() * w, r() * h, 4 + r() * 12, `rgba(${150 + r() * 40 | 0},${150 + r() * 36 | 0},${120 + r() * 30 | 0},.22)`, "rgba(0,0,0,0)");
    }
    grain(x, w, h, 2500, .07, 2);
  });
  TEX.bark.repeat.set(1.2, 3);

  /* ---------------- кора сосны ---------------- */
  TEX.barkPine = makeTex(256, 512, (x, w, h) => {
    const r = rnd(7010);
    x.fillStyle = "#8a6a4a"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 150; i++){
      const px = r() * w, py = r() * h, rx = 8 + r() * 16, ry = 14 + r() * 34;
      for(const dx of [-w, 0, w]) for(const dy of [-h, 0, h]){
        x.fillStyle = `rgba(${118 + r() * 54 | 0},${72 + r() * 40 | 0},${44 + r() * 26 | 0},.92)`;
        x.beginPath(); x.ellipse(px + dx, py + dy, rx, ry, (r() - .5) * .4, 0, 6.2832); x.fill();
        x.strokeStyle = "rgba(38,24,16,.45)"; x.lineWidth = 1; x.stroke();
      }
    }
    for(let i = 0; i < 320; i++){
      const px = r() * w;
      x.strokeStyle = `rgba(40,26,18,${.2 + r() * .35})`; x.lineWidth = 1 + r() * 2.5;
      x.beginPath(); x.moveTo(px, -6); x.lineTo(px + (r() - .5) * 22, h + 6); x.stroke();
    }
    grain(x, w, h, 2200, .08, 2);
  });
  TEX.barkPine.repeat.set(1.2, 3);


  /* ---------------- фасад: панели с горизонтальными швами ---------------- */
  TEX.siding = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7201);
    x.fillStyle = "#c4bdae"; x.fillRect(0, 0, w, h);
    const rows = 3, rh = h / rows;
    for(let i = 0; i < rows; i++){
      const g = 186 + r() * 18;
      x.fillStyle = `rgb(${g | 0},${(g - 6) | 0},${(g - 18) | 0})`;
      x.fillRect(0, i * rh + 1.5, w, rh - 3);
      /* шов */
      x.fillStyle = "rgba(96,90,80,.8)"; x.fillRect(0, i * rh, w, 2.6);
      x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(0, i * rh + 2.2, w, 1.2);
      /* вертикальные стыки панелей */
      const joints = 2;
      for(let j = 0; j < joints; j++){
        const px = ((i * 0.37 + j / joints) % 1) * w;
        x.fillStyle = "rgba(120,114,102,.35)"; x.fillRect(px, i * rh + 2, 1.4, rh - 3);
      }
      /* лёгкая фактура */
      for(let k = 0; k < 700; k++){
        x.fillStyle = r() > .5 ? "rgba(255,255,255,.05)" : "rgba(110,104,92,.05)";
        x.fillRect(r() * w, i * rh + 2 + r() * (rh - 4), 1 + r() * 2, 1 + r() * 2);
      }
    }
    grain(x, w, h, 2600, .05, 2);
  });
  TEX.siding.repeat.set(1, 1);

  /* ---------------- цоколь: кирпич ---------------- */
  TEX.brick = makeTex(256, 256, (x, w, h) => {
    const r = rnd(7202);
    x.fillStyle = "#b9b3a6"; x.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, cols = 4, bw = w / cols;
    for(let j = 0; j < rows; j++){
      const off = (j % 2) ? bw / 2 : 0;
      for(let i = -1; i <= cols; i++){
        const g = 78 + r() * 34;
        x.fillStyle = `rgb(${g | 0},${(g * .72) | 0},${(g * .62) | 0})`;
        x.fillRect(i * bw + off + 1.5, j * rh + 1.5, bw - 3, rh - 3);
        for(let k = 0; k < 14; k++){
          x.fillStyle = r() > .5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.08)";
          x.fillRect(i * bw + off + 2 + r() * (bw - 4), j * rh + 2 + r() * (rh - 4), 1 + r() * 3, 1 + r() * 2);
        }
      }
    }
    grain(x, w, h, 1600, .07, 2);
  });
  TEX.brick.repeat.set(2, 2);

  /* ---------------- снег ---------------- */
  TEX.snowGround = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7011);
    x.fillStyle = "#e8eef4"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 60; i++){
      blot(x, w, h, r() * w, r() * h, 30 + r() * 90,
        `rgba(${246 + r() * 9 | 0},${248 + r() * 7 | 0},${252 + r() * 3 | 0},.8)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 40; i++){
      blot(x, w, h, r() * w, r() * h, 24 + r() * 70, `rgba(190,206,222,${.10 + r() * .14})`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 2600; i++){                                  // искры
      const a = .3 + r() * .7;
      x.fillStyle = `rgba(255,255,255,${a})`;
      x.fillRect(r() * w, r() * h, 1, 1);
    }
    for(let i = 0; i < 700; i++){
      x.fillStyle = `rgba(${186 + r() * 30 | 0},${202 + r() * 26 | 0},${218 + r() * 22 | 0},${.3 + r() * .4})`;
      x.fillRect(r() * w, r() * h, 1, 1);
    }
    grain(x, w, h, 900, .03, 1);
  });
  TEX.snowGround.repeat.set(10, 10);

  /* ---------------- камень ---------------- */
  TEX.stone = makeTex(256, 256, (x, w, h) => {
    const r = rnd(7012);
    x.fillStyle = "#8b8d8a"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 2600; i++){
      const g = 90 + r() * 90;
      x.fillStyle = `rgba(${g | 0},${g | 0},${g | 0},${.25 + r() * .5})`;
      x.beginPath(); x.arc(r() * w, r() * h, .6 + r() * 2.4, 0, 6.2832); x.fill();
    }
    for(let i = 0; i < 40; i++){
      blot(x, w, h, r() * w, r() * h, 6 + r() * 26, `rgba(${70 + r() * 30 | 0},${72 + r() * 30 | 0},${70 + r() * 30 | 0},.3)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 12; i++){                                    // трещинки
      x.strokeStyle = "rgba(48,50,48,.4)"; x.lineWidth = .8;
      const px = r() * w, py = r() * h;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 60, py + (r() - .5) * 60); x.stroke();
    }
  });
  TEX.stone.repeat.set(1, 1);

  /* ---------------- крашеный штакетник ---------------- */
  TEX.picket = makeTex(128, 256, (x, w, h) => {
    const r = rnd(7013);
    x.fillStyle = "#7e8276"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 40; i++){
      x.strokeStyle = `rgba(${150 + r() * 40 | 0},${154 + r() * 40 | 0},${140 + r() * 36 | 0},${.06 + r() * .12})`;
      x.lineWidth = .7 + r() * 1.4;
      x.beginPath(); x.moveTo(0, r() * h); x.lineTo(w, r() * h); x.stroke();
    }
    for(let i = 0; i < 16; i++){                                    // облупившаяся краска
      blot(x, w, h, r() * w, r() * h, 2 + r() * 8, "rgba(96,86,70,.45)", "rgba(0,0,0,0)");
    }
    grain(x, w, h, 1400, .07, 1);
  });
  TEX.picket.repeat.set(1, 1);

  /* ---------------- асфальт ---------------- */
  TEX.road = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7014);
    x.fillStyle = "#3b3b37"; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 40; i++){
      blot(x, w, h, r() * w, r() * h, 20 + r() * 70, `rgba(${46 + r() * 16 | 0},${46 + r() * 16 | 0},${44 + r() * 14 | 0},.35)`, "rgba(0,0,0,0)");
    }
    for(let i = 0; i < 9000; i++){
      const g = 52 + r() * 70;
      x.fillStyle = `rgba(${g | 0},${g | 0},${(g * .96) | 0},${.3 + r() * .5})`;
      x.beginPath(); x.arc(r() * w, r() * h, .6 + r() * 1.8, 0, 6.2832); x.fill();
    }
    for(let i = 0; i < 8; i++){                                     // заплатки
      blot(x, w, h, r() * w, r() * h, 18 + r() * 30, "rgba(30,30,28,.4)", "rgba(0,0,0,0)");
    }
  });
  TEX.road.repeat.set(20, 20);

  /* ---------------- карточки растительности ---------------- */
  TEX.leafBroad = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7101);
    x.clearRect(0, 0, w, h);
    for(let i = 0; i < 20; i++){                                    // тень в глубине кроны
      const px = w * (.18 + r() * .64), py = h * (.34 + r() * .6), s = 40 + r() * 60;
      x.fillStyle = `rgba(${22 + r() * 18 | 0},${38 + r() * 22 | 0},${16 + r() * 12 | 0},.9)`;
      x.beginPath(); x.ellipse(px, py, s * 1.2, s * .8, r() * 3, 0, 6.2832); x.fill();
    }
    for(let i = 0; i < 130; i++){
      const a = r() * 6.283, rad = Math.sqrt(r()) * .46;
      const px = w * .5 + Math.cos(a) * rad * w, py = h * .5 + Math.sin(a) * rad * h;
      const g = 92 + r() * 66, rr = 50 + r() * 44, bb = 26 + r() * 30;
      const s = 16 + r() * 16;
      x.save(); x.translate(px, py); x.rotate(r() * 6.283);
      x.fillStyle = `rgb(${rr | 0},${g | 0},${bb | 0})`;
      x.beginPath(); x.ellipse(0, 0, s * 1.18, s * .72, 0, 0, 6.2832); x.fill();
      x.strokeStyle = "rgba(255,255,255,.12)"; x.lineWidth = 1.6; x.stroke();
      x.strokeStyle = "rgba(30,46,18,.35)"; x.lineWidth = 1;
      x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke();
      x.restore();
    }
    for(let i = 0; i < 26; i++){                                    // веточки
      const a = r() * 6.283, rad = Math.sqrt(r()) * .42;
      x.strokeStyle = "rgba(52,42,26,.6)"; x.lineWidth = 2;
      x.beginPath(); x.moveTo(w * .5, h * .5);
      x.lineTo(w * .5 + Math.cos(a) * rad * w, h * .5 + Math.sin(a) * rad * h); x.stroke();
    }
  });
  TEX.leafBroad.repeat.set(1, 1);

  TEX.leafNeedle = makeTex(512, 512, (x, w, h) => {
    const r = rnd(7102);
    x.clearRect(0, 0, w, h);
    for(let i = 0; i < 30; i++){
      const px = w * (.15 + r() * .7), py = h * (.15 + r() * .7), s = 26 + r() * 46;
      x.fillStyle = `rgba(${16 + r() * 14 | 0},${34 + r() * 20 | 0},${24 + r() * 12 | 0},.92)`;
      x.beginPath(); x.ellipse(px, py, s, s * .8, r() * 3, 0, 6.2832); x.fill();
    }
    for(let n = 0; n < 2400; n++){
      const px = w * (.04 + r() * .92), py = h * (.04 + r() * .92);
      const a = r() * 6.283, len = 12 + r() * 26, g = 62 + r() * 62;
      x.strokeStyle = `rgb(${(g * .6) | 0},${g | 0},${(g * .64) | 0})`;
      x.lineWidth = 2 + r() * 1.6;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke();
    }
    for(let n = 0; n < 700; n++){                                   // светлые кончики
      const px = w * (.05 + r() * .9), py = h * (.05 + r() * .9);
      const a = r() * 6.283, len = 8 + r() * 16, g = 120 + r() * 70;
      x.strokeStyle = `rgba(${(g * .74) | 0},${g | 0},${(g * .72) | 0},.8)`;
      x.lineWidth = 1.4;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke();
    }
  });
  TEX.leafNeedle.repeat.set(1, 1);

  TEX.flower = makeTex(256, 256, (x, w, h) => {
    const r = rnd(7103);
    x.clearRect(0, 0, w, h);
    for(let i = 0; i < 42; i++){
      const a = r() * 6.283, rad = Math.sqrt(r()) * .36;
      const px = w * .5 + Math.cos(a) * rad * w, py = h * .5 + Math.sin(a) * rad * h;
      const rr = 9 + r() * 9;
      x.fillStyle = "rgba(255,255,255,.97)";
      for(let p = 0; p < 5; p++){
        const aa = p / 5 * 6.283;
        x.beginPath(); x.ellipse(px + Math.cos(aa) * rr * .6, py + Math.sin(aa) * rr * .6, rr * .62, rr * .4, aa, 0, 6.2832); x.fill();
      }
      x.fillStyle = "rgba(242,220,140,.95)";
      x.beginPath(); x.arc(px, py, rr * .28, 0, 6.2832); x.fill();
    }
    for(let i = 0; i < 18; i++){                                    // бутоны
      const px = w * (.16 + r() * .68), py = h * (.16 + r() * .68);
      x.fillStyle = "rgba(255,255,255,.9)";
      x.beginPath(); x.arc(px, py, 3 + r() * 3, 0, 6.2832); x.fill();
    }
  });
  TEX.flower.repeat.set(1, 1);

  TEX.plume = makeTex(128, 256, (x, w, h) => {
    const r = rnd(7104);
    x.clearRect(0, 0, w, h);
    x.strokeStyle = "rgba(146,128,82,.9)"; x.lineWidth = 2.6;
    x.beginPath(); x.moveTo(w * .5, h); x.lineTo(w * .5, h * .05); x.stroke();
    for(let i = 0; i < 700; i++){
      const t = r(), y = h * (.03 + t * .92), len = 7 + r() * 24, side = r() > .5 ? 1 : -1;
      const g = 148 + r() * 76;
      x.strokeStyle = `rgba(${(g * 1.16) | 0},${g | 0},${(g * .7) | 0},${.55 + r() * .4})`;
      x.lineWidth = 1 + r() * 1.6;
      x.beginPath(); x.moveTo(w * .5, y);
      x.quadraticCurveTo(w * .5 + side * len * .6, y - 8, w * .5 + side * len, y - 1); x.stroke();
    }
  });
  TEX.plume.repeat.set(1, 1);

  TEX.berry = makeTex(64, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const r = rnd(7105);
    for(let i = 0; i < 12; i++){
      const px = 9 + r() * (w - 18), py = 9 + r() * (h - 18), rad = 6 + r() * 5;
      const g = x.createRadialGradient(px - rad * .3, py - rad * .3, 1, px, py, rad);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.6, "rgba(235,235,235,1)"); g.addColorStop(1, "rgba(150,150,150,.9)");
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 6.2832); x.fill();
    }
  });
  TEX.berry.repeat.set(1, 1);

  TEX.contact = makeTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,.6)"); g.addColorStop(.5, "rgba(0,0,0,.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, { srgb: false });
  TEX.contact.repeat.set(1, 1);

  TEX.snowflake = makeTex(64, 64, (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, { srgb: false });
  TEX.snowflake.repeat.set(1, 1);
}
