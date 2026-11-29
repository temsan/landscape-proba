/* =====================================================================
   scene3d.js — сезонная 3D-модель участка «Проба»
   Реализм: PBR-материалы с процедурными текстурами, физическое небо,
   солнечное освещение по широте и времени, плотная трава в инстансах,
   растительность из листовых карточек по породам, снежный покров,
   вечерняя подсветка. Сцена собирается из геометрии альбома.
   ===================================================================== */
'use strict';

/* ------------------------- данные календаря ------------------------- */
const MON = ["Янв","Фев","Мар","Апр","Май","Июн","Июл","Авг","Сен","Окт","Ноя","Дек"];
const MONF = ["январе","феврале","марте","апреле","мае","июне","июле","августе","сентябре","октябре","ноябре","декабре"];
const MON_START = [0,31,59,90,120,151,181,212,243,273,304,334];
const MON_DAY = [15,45,74,105,135,166,196,227,258,288,319,349];
const RANK = {bloom:4,fruit:3,autumn:2,leaf:1,ever:0};
const TYPE = {bloom:"цветёт",fruit:"плоды",autumn:"осенняя окраска",leaf:"в листве",ever:"хвоя"};

const NORTH = [.67,-.74], EAST = [.74,.67];          // по стрелке «С» на генплане
const W2 = ([x,y]) => [(x-740)/PX_M,(y-528)/PX_M];   // пиксели листа → метры
const HGT = {1:5.2,2:.9,3:2.9,4:2.4,5:3.8,6:2.6,7:3.2,8:2.4,9:2.2,10:.7,11:1.1,12:1.3,14:1.3,15:1.6,19:3.1,20:1.2};
const LEAFC = {5:"#6f8f4e",6:"#5f8446",7:"#5d8244",8:"#5e8346",9:"#648a4a",10:"#6e9150",11:"#5f8449",12:"#5f8449",13:"#4f7040",14:"#60873f",15:"#587c3f",19:"#5b8043",20:"#587c40"};
const EVERC = {1:"#31472f",2:"#3a5236",3:"#2c4a3a",4:"#33543a"};
const isWinter = mm => [0,1,2,11].includes(mm);
const pByPos = pos => P.find(x => x.pos === pos);

let m = 4, hour = 13, camKey = "bird", dayOfYear = 120;

/* ------------------------- утилиты ------------------------- */
const cl01 = (v,a=0,b=1) => v<a?a:v>b?b:v;
const lrp = (a,b,t) => a+(b-a)*t;
const sstep = (x,e0,e1) => { const t = cl01((x-e0)/(e1-e0)); return t*t*(3-2*t); };
const colS = hex => new THREE.Color(hex).convertSRGBToLinear();
const rnd = seed => { let a = (seed*2654435761)>>>0; return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };

/* ------------------------- породы ------------------------- */
const SP = {
 1:{form:"pine",   h:5.2, r:2.05, tex:"needle", c:"#3f5c3a", bark:"#8a6a4a", snowN:26},
 2:{form:"pumilio",h:0.9, r:1.15, tex:"needle", c:"#47624a", bark:"#6f5641", snowN:12},
 3:{form:"fir",    h:2.9, r:1.05, tex:"needle", c:"#39604b", bark:"#6d5440", snowN:22},
 4:{form:"thuja",  h:2.4, r:0.55, tex:"needle", c:"#41694a", bark:"#6b5340", snowN:18},
 5:{form:"multi",  h:3.8, r:1.95, tex:"broad",  c:"#7d9c58", bark:"#8d8377", aut:"#d4562a", bloom:"#f6f3ea", fruit:"#3a2a55", snowN:14},
 6:{form:"shrub",  h:2.6, r:1.15, tex:"broad",  c:"#73985a", bark:"#7d7266", bloom:"#ece2f2", snowN:12},
 7:{form:"tree",   h:3.2, r:1.35, tex:"broad",  c:"#71965a", bark:"#6f6459", bloom:"#f7f5ee", fruit:"#b3262b", aut:"#c08a2a", snowN:12},
 8:{form:"shrub",  h:2.4, r:0.95, tex:"broad",  c:"#729a5e", bark:"#7a6f63", aut:"#b0304a", fruit:"#e0548a", snowN:10},
 9:{form:"shrub",  h:2.2, r:1.0,  tex:"broad",  c:"#7aa05e", bark:"#8a7f72", bloom:"#f8f6ee", snowN:10},
 10:{form:"mound", h:0.7, r:0.72, tex:"broad",  c:"#82a562", bark:"#7d7266", bloom:"#f6f4ea", aut:"#d08a2a", snowN:7},
 11:{form:"mound", h:1.1, r:0.82, tex:"broad",  c:"#729b5a", bark:"#7d7266", bloom:"#f0e9df", snowN:9},
 12:{form:"mound", h:1.3, r:0.82, tex:"broad",  c:"#729b5a", bark:"#7d7266", bloom:"#f2ece2", snowN:9},
 13:{form:"mound", h:1.2, r:0.65, tex:"broad",  c:"#628a4e", bark:"#6d6358", aut:"#a8322e", snowN:8},
 14:{form:"shrub", h:1.3, r:0.8,  tex:"broad",  c:"#759b52", bark:"#7d7266", bloom:"#d77fb0", snowN:8},
 15:{form:"shrub", h:1.6, r:0.75, tex:"broad",  c:"#6e9450", bark:"#7a6f63", aut:"#c2183b", snowN:8},
 16:{form:"grass", h:0.85,r:0.5,  tex:"grass",  c:"#8a9b57", plume:"#b9a46a", aut:"#d9b44a"},
 17:{form:"grass", h:0.45,r:0.42, tex:"grass",  c:"#7f9461", bloom:"#8c86d6"},
 18:{form:"ground",h:0.18,r:0.36, tex:"broad",  c:"#5a7f3f", bloom:"#f2efe4", fruit:"#d0312d", snowN:4},
 19:{form:"tree",   h:3.1, r:1.55, tex:"broad",  c:"#6f9552", bark:"#6f6459", bloom:"#f1d0d8", fruit:"#c9412e", aut:"#c98f2a", snowN:12},
 20:{form:"shrub",  h:1.2, r:0.7,  tex:"broad",  c:"#6d9450", bark:"#7d7266", fruit:"#5a1e2e", bloom:"#c8d08a", snowN:7},
};

/* ------------------------- календарь (для таблицы) ------------------------- */
function state(p, mm){
  let best = null;
  for(const ph of p.ph){ if(mm>=ph[0] && mm<=ph[1] && (!best || RANK[ph[2]]>RANK[best[2]])) best = ph; }
  return best;
}
function phaseDays(ph, d){
  const d0 = MON_START[ph[0]] + 1, d1 = MON_START[ph[1]] + 29;
  return sstep(d,d0,d0+7) * (1-sstep(d,d1-7,d1));
}
function seasonOf(d){
  d = ((d%365)+365)%365;
  const snow = d>=310 ? sstep(d,310,332) : (d<=100 ? 1-sstep(d,67,100) : 0);
  const leaf = sstep(d,108,128) * (1-sstep(d,288,312));
  const autumn = sstep(d,243,272) * (1-sstep(d,300,318));
  const grass = sstep(d,100,125) * (1-sstep(d,280,305));
  return {snow, leaf, autumn, grass, spring: sstep(d,95,125)*(1-sstep(d,150,175))};
}

/* =====================================================================
   ЛИСТОВЫЕ КАРТОЧКИ
   ===================================================================== */
const windU = {value:0};
const CARD = {broad:[], needle:[], flower:[], snow:[], berry:[]};
const CORES = [];   // внутренний объём кроны, чтобы листва не просвечивала насквозь

function pushCard(list, x,y,z, s, pos, kind, seed){
  const r = rnd(seed);
  /* две карточки меньшего размера вместо одной крупной: фактура листвы ближе к настоящей */
  for(let i = 0; i < 2; i++){
    const k = s * .7, j = s * .45;
    const b = .84 + r() * .32;
    list.push({
      p:[x + (r() - .5) * j, y + (r() - .5) * j * .7, z + (r() - .5) * j],
      r:[r() * 6.283, r() * 6.283, r() * 6.283],
      s: k, pos, kind, b
    });
  }
}
function shellPoint(rndf, rx, ry, cx, cy, cz, squash=1){
  const u = rndf()*2-1, th = rndf()*6.283, r = Math.cbrt(rndf());
  const s = Math.sqrt(1-u*u);
  return [cx + Math.cos(th)*s*rx*r, cy + u*ry*r*squash, cz + Math.sin(th)*s*rx*r];
}

/* ------------------------- генератор дерева ------------------------- */
function genPlant(pos, wx, wz, idx){
  const sp = SP[pos]; if(!sp) return null;
  /* деревья и многоствольные формы берём из Blender-моделей, если они загрузились */
  const glbKey = (sp.form === "tree" || sp.form === "multi") ? sp.form : null;
  if(glbKey && ASSETS.glb[glbKey]){
    /* ствол и ветви берём из Blender-модели, крону собираем карточками */
    const hh = HGT[pos] || sp.h, cr = sp.r || .8;
    GLB_PLANTS.push({pos, wx, wz, h:hh, crownR:cr, key:glbKey, hideLeaves:true});
  }
  const r = rnd(1000+idx*37);
  const h = HGT[pos] || sp.h, spread = Math.max(.28, (RAD[pos]||.5) * (sp.r/(RAD[pos]||.5)) * .8) || sp.r;
  const crownR = (sp.spread || Math.max(.45, sp.r));
  const wood = [];
  const leafList = sp.tex === "needle" ? CARD.needle : CARD.broad;
  const seedBase = 7000+idx*13;

  /* крона из нескольких рыхлых кластеров: силуэт перестаёт быть правильным шаром */
  function clusterCrown(cx, cy, cz, rx, ry, nCl, cards, size, seedOff){
    for(let c = 0; c < nCl; c++){
      const a = r() * 6.283, rr = Math.sqrt(r());
      const bx = cx + Math.cos(a) * rr * rx * .62;
      const bz = cz + Math.sin(a) * rr * rx * .62;
      const by = cy + (r() - .5) * ry * .7;
      const cr = rx * (.5 + r() * .28);
      for(let k = 0; k < cards; k++){
        const u = r() * 2 - 1, th = r() * 6.283, s2 = Math.sqrt(1 - u * u);
        pushCard(leafList,
          bx + Math.cos(th) * s2 * cr,
          by + u * cr * .78,
          bz + Math.sin(th) * s2 * cr,
          size * (.82 + r() * .4), pos, "leaf", seedOff + c * 97 + k);
      }
    }
  }
  function cyl(a, b, r0, r1){
    const dir = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const len = dir.length() || .01;
    const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), dir.clone().normalize());
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    g.translate((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    wood.push(g);
  }

  if(sp.form === "pine"){
    const lean = (r()-.5)*.12;
    cyl([wx,0,wz],[wx+lean,h*.66,wz], .19, .09);
    for(let i=0;i<9;i++){
      const yy = h*(.34+i*.072), ang = r()*6.283, L = (1.0+r()*1.1)*(1-i*.05);
      const ex = wx+lean+Math.cos(ang)*L, ez = wz+Math.sin(ang)*L;
      cyl([wx+lean,yy,wz],[ex,yy+.5+r()*.5,ez], .055, .022);
      for(let k=0;k<3;k++){
        const t = .55+k*.2;
        pushCard(leafList, lrp(wx+lean,ex,t), yy+.4+r()*.5, lrp(wz,ez,t), 1.05+r()*.55, pos, "leaf", seedBase+i*7+k);
      }
    }
    clusterCrown(wx + lean, h * .74, wz, crownR, h * .30, 7, 62, .95, seedBase + 500);
  } else if(sp.form === "fir"){
    cyl([wx,0,wz],[wx,h*.98,wz], .16, .05);
    for(let i=0;i<11;i++){
      const t = i/11, yy = h*(.12+t*.86), rr = crownR*(1-t)*1.05+.12;
      const n = Math.round(16*(1-t*.5));
      for(let k=0;k<n;k++){
        const a = k/n*6.283 + r()*.4;
        pushCard(leafList, wx+Math.cos(a)*rr, yy+(r()-.5)*.08, wz+Math.sin(a)*rr, .58+r()*.26, pos, "leaf", seedBase+i*40+k);
      }
    }
  } else if(sp.form === "thuja"){
    cyl([wx,0,wz],[wx,h*.5,wz], .09, .05);
    for(let i=0;i<200;i++){
      const t = r(), yy = h*(.06+t*.94), rr = crownR*(1.05-t*.85)*(.7+r()*.5);
      const a = r()*6.283;
      pushCard(leafList, wx+Math.cos(a)*rr, yy, wz+Math.sin(a)*rr, .4+r()*.18, pos, "leaf", seedBase+i);
    }
  } else if(sp.form === "pumilio"){
    for(let i=0;i<110;i++){
      const u = r(), a = r()*6.283, rr = crownR*Math.sqrt(1-u*u)*(.85+r()*.3);
      pushCard(leafList, wx+Math.cos(a)*rr, h*(.15+u*.8), wz+Math.sin(a)*rr, .44+r()*.22, pos, "leaf", seedBase+i);
    }
    clusterCrown(wx, h * .78, wz, crownR * .8, h * .18, 2, 22, .4, seedBase + 700);
  } else if(sp.form === "multi" || sp.form === "tree"){
    const stems = sp.form === "multi" ? 4 : 1;
    const tipY = h*.5, tipR = sp.form === "multi" ? crownR*.22 : crownR*.1;
    for(let s=0;s<stems;s++){
      const a = s/stems*6.283 + r()*.6, lean = sp.form==="multi" ? crownR*.2 : 0;
      const bx = wx+Math.cos(a)*lean*.4, bz = wz+Math.sin(a)*lean*.4;
      cyl([wx,0,wz],[bx,tipY,bz], sp.form==="multi"?.055:.11, .04);
      const nb = sp.form==="multi" ? 3 : 4;
      for(let b=0;b<nb;b++){
        const aa = a + (b/nb)*2.2 - 1.1 + r()*.4, L = crownR*(.6+r()*.5);
        const ex = bx+Math.cos(aa)*L, ez = bz+Math.sin(aa)*L, ey = tipY + h*(.18+r()*.22);
        cyl([bx,tipY,bz],[ex,ey,ez], .035, .015);
        for(let k=0;k<3;k++){
          const t = .6+k*.18;
          pushCard(leafList, lrp(bx,ex,t), lrp(tipY,ey,t)+(r()-.5)*.2, lrp(bz,ez,t), .72+r()*.36, pos, "leaf", seedBase+s*90+b*11+k);
        }
      }
    }
    clusterCrown(wx, h * .66, wz, crownR, h * .42, 8, 58, .85, seedBase + 300);
  } else if(sp.form === "shrub"){
    const stems = 7;
    for(let s=0;s<stems;s++){
      const a = s/stems*6.283 + r()*.7, rr = crownR*(.12+r()*.2);
      const ex = wx+Math.cos(a)*rr, ez = wz+Math.sin(a)*rr, ey = h*(.5+r()*.25);
      cyl([wx,0,wz],[ex,ey,ez], .03, .014);
    }
    clusterCrown(wx, h * .5, wz, crownR, h * .5, 7, 56, .7, seedBase + 200);
  } else if(sp.form === "mound"){
    clusterCrown(wx, h * .46, wz, crownR, h * .5, 6, 48, .58, seedBase + 100);
  } else if(sp.form === "ground"){
    for(let i=0;i<60;i++){
      const u = r(), a = r()*6.283, rr = crownR*Math.sqrt(1-u*u)*.9;
      pushCard(leafList, wx+Math.cos(a)*rr, .04+u*h, wz+Math.sin(a)*rr, .3+r()*.16, pos, "leaf", seedBase+150+i);
    }
  } else if(sp.form === "grass"){
    for(let i=0;i<26;i++){
      const a = r()*6.283, rr = crownR*Math.sqrt(r())*.9;
      pushCard(CARD.flower, wx+Math.cos(a)*rr, h*(.6+r()*.45), wz+Math.sin(a)*rr, .34+r()*.2, pos, "plume", seedBase+400+i);
    }
  }

  /* цветение, плоды, снег */
  if(sp.bloom || sp.fruit){
    const n = 26;
    for(let i=0;i<n;i++){
      const [x,y,z] = shellPoint(r, crownR*.98, h*(sp.form==="grass"?.5:.44), wx, h*(sp.form==="grass"?.55:.62), wz);
      pushCard(CARD.flower, x, y, z, .16+r()*.12, pos, sp.bloom?"bloom":"fruit", seedBase+800+i);
    }
  }
  if(sp.snowN && sp.tex==="needle"){
    for(let i=0;i<sp.snowN;i++){
      const [x,y,z] = shellPoint(r, crownR*.95, h*.34, wx, h*(sp.form==="pumilio"?.55:.72), wz);
      pushCard(CARD.snow, x, y, z, .28+r()*.18, pos, "snow", seedBase+900+i);
    }
  }

  /* стволы в одну геометрию */
  let woodGeo = null;
  if(wood.length){
    const parts = wood.map(g => g.toNonIndexed());
    woodGeo = THREE.BufferGeometryUtils.mergeBufferGeometries(parts, false);
    parts.forEach(g => g.dispose());
    wood.forEach(g => g.dispose());
  }
  return {pos, wx, wz, h, crownR, woodGeo, form:sp.form};
}

/* ------------------------- сборка сцены ------------------------- */
let G3 = null;

/* ---- модели деревьев из Blender: GLB вшиты в models/plants.js ---- */
const ASSETS = {ready:false, started:false, glb:{}};
const GLB_PLANTS = [];
function preloadPlants(){
  if(ASSETS.started) return;
  ASSETS.started = true;
  const src = window.PLANTS || {};
  const names = Object.keys(src);
  if(!names.length || !THREE.GLTFLoader){ ASSETS.ready = true; return; }
  const loader = new THREE.GLTFLoader();
  let left = names.length;
  const done = () => { if(--left <= 0){ ASSETS.ready = true; refreshScene(); } };
  names.forEach(name => {
    try{
      const b64 = (src[name].split(',')[1] || '');
      const bin = atob(b64);
      const buf = new ArrayBuffer(bin.length), bytes = new Uint8Array(buf);
      for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      loader.parse(buf, '', gltf => { ASSETS.glb[name] = gltf.scene; done(); }, done);
    }catch(e){ done(); }
  });
}
function refreshScene(){
  if(typeof drawSeason === 'function' && !document.getElementById('v-seasons').hidden) drawSeason();
}

const QUALITY = {
  level: (window.devicePixelRatio > 1.5 || (navigator.hardwareConcurrency||4) >= 8) ? 2 : 1,
  pr: 1, shadow: 2048, grass: 0, cards: 1
};
function applyQuality(){
  if(!G3) return;
  const {renderer, sun, grass, cards} = G3;
  const lv = QUALITY.level;
  QUALITY.pr = lv === 2 ? Math.min(window.devicePixelRatio||1, 1.75) : (lv === 1 ? 1.15 : 1);
  renderer.setPixelRatio(QUALITY.pr);
  const sm = lv === 2 ? 2048 : (lv === 1 ? 1024 : 512);
  if(sun.shadow.mapSize.x !== sm){ sun.shadow.mapSize.set(sm,sm); sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null; }
  if(grass) grass.count = Math.min(grass.instanceMatrix.count, lv === 2 ? 62000 : lv === 1 ? 34000 : 16000);
  const s = window.innerWidth < 720 ? .6 : 1;
  renderer.setSize(G3.el.clientWidth, G3.el.clientHeight, false);
}

function init3d(){
  if(G3 && G3.ready) return true;
  if(!ASSETS.ready){
    preloadPlants();
    const hud0 = document.getElementById("hud");
    if(hud0) hud0.textContent = "Загрузка моделей растений…";
    return false;
  }
  const el = document.getElementById("g3");
  if(typeof THREE === "undefined" || !THREE.OrbitControls){
    document.getElementById("hud").textContent = "3D-библиотека не загрузилась — проверьте vendor/three.min.js";
    return false;
  }
  buildTextures();

  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.physicallyCorrectLights = true;
  el.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfd4e2, 55, 220);
  const camera = new THREE.PerspectiveCamera(45, 1.6, .1, 900);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .07;
  controls.maxPolarAngle = Math.PI * .62; controls.minDistance = 2.5; controls.maxDistance = 140;
  controls.target.set(0, 1.2, 0);

  /* ---- небо ---- */
  const skyU = {
    uSun:{value:new THREE.Vector3(0,1,0)},
    uMoon:{value:new THREE.Vector3(0,-1,0)},
    uZenith:{value:colS("#3f74bd")},
    uHorizon:{value:colS("#cfe0ee")},
    uGround:{value:colS("#5d6247")},
    uSunCol:{value:colS("#fff2d8")},
    uMoonCol:{value:colS("#dfe8ff")},
    uCloudCol:{value:colS("#f4f6f8")},
    uNight:{value:0}, uTime:{value:0}, uCloud:{value:.32},
    uMoonPhase:{value:.62}, uHaze:{value:.35}, uDusk:{value:0}
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vWorld; void main(){ vWorld = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform vec3 uSun, uMoon, uZenith, uHorizon, uGround, uSunCol, uMoonCol, uCloudCol;
      uniform float uNight, uTime, uCloud, uMoonPhase, uHaze, uDusk;

      float hash13(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      float vnoise(vec3 p){
        vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        float a = hash13(i), b = hash13(i+vec3(1,0,0)), c = hash13(i+vec3(0,1,0)), d = hash13(i+vec3(1,1,0));
        float e = hash13(i+vec3(0,0,1)), g = hash13(i+vec3(1,0,1)), h = hash13(i+vec3(0,1,1)), k = hash13(i+vec3(1,1,1));
        return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y), mix(mix(e,g,f.x),mix(h,k,f.x),f.y), f.z);
      }
      float fbm(vec3 p){ float s = 0.0, a = 0.55; for(int i=0;i<5;i++){ s += a*vnoise(p); p *= 2.02; a *= 0.5; } return s; }
      float starLayer(vec3 d, float scale, float thr, float seed){
        vec3 q = d * scale; vec3 ip = floor(q);
        float h = hash13(ip + seed);
        if(h < thr) return 0.0;
        vec3 fp = fract(q) - 0.5;
        float dd = length(fp);
        float tw = 0.62 + 0.38 * sin(uTime * 1.7 + h * 90.0);
        return smoothstep(0.34, 0.02, dd) * tw * (h - thr) / (1.0 - thr);
      }
      void main(){
        vec3 d = normalize(vWorld);
        float up = clamp(d.y, 0.0, 1.0);

        /* основной градиент: зенит → горизонт, ниже — земля и дымка */
        vec3 col = mix(uHorizon, uZenith, pow(up, 0.42));
        if(d.y < 0.0){
          float t = clamp(-d.y * 5.0, 0.0, 1.0);
          col = mix(uHorizon, uGround, t);
        }
        /* дымка над горизонтом */
        col = mix(col, uHorizon * 1.06, exp(-abs(d.y) * 9.0) * uHaze * 0.7);

        float sd = max(dot(d, uSun), 0.0);
        /* свечение вокруг солнца и у горизонта со стороны солнца */
        float az = max(dot(normalize(vec3(d.x, 0.0001, d.z)), normalize(vec3(uSun.x, 0.0001, uSun.z))), 0.0);
        col += uSunCol * pow(az, 6.0) * (0.08 + 0.60 * uDusk) * (1.0 - up * 0.45) * (1.0 - uNight * 0.55);
        col += uSunCol * pow(sd, 10.0) * 0.16;
        /* диск солнца: угловой радиус около 0.6°, чуть больше для акцента */
        col += uSunCol * smoothstep(0.99980, 0.99996, sd) * 4.5 * (1.0 - uNight * 0.8);

        /* луна: диск с фазой и кратерами */
        float md = max(dot(d, uMoon), 0.0);
        if(md > 0.9993){
          vec3 rightv = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon));
          vec3 upv = normalize(cross(uMoon, rightv));
          vec2 p = vec2(dot(d, rightv), dot(d, upv)) / 0.0165;
          float rr = length(p);
          float disk = smoothstep(1.0, 0.965, rr);
          float term = 1.0 - 2.0 * clamp(uMoonPhase, 0.02, 0.98);
          float lit = smoothstep(term - 0.06, term + 0.06, p.x);
          float crat = 0.82 + 0.18 * fbm(vec3(p * 3.1, 0.7));
          col += uMoonCol * disk * mix(0.06, lit, step(0.03, uMoonPhase)) * crat * (5.0 + 9.0 * uNight);
        }
        col += uMoonCol * pow(md, 900.0) * 0.55 * uNight;
        col += uMoonCol * pow(md, 22.0) * 0.06 * uNight;

        /* звёзды: два слоя разной яркости */
        if(uNight > 0.02 && d.y > 0.015){
          float s1 = starLayer(d, 240.0, 0.9915, 0.0);
          float s2 = starLayer(d, 560.0, 0.9955, 17.0);
          col += vec3(0.88, 0.92, 1.0) * (s1 * 2.6 + s2 * 1.3) * uNight;
        }

        /* облака: fBm по направлению, с подсветкой со стороны солнца */
        if(d.y > 0.008){
          vec3 p = d * 3.8 + vec3(uTime * 0.0045, 0.0, uTime * 0.0022);
          float c = fbm(p * 2.2) * 0.5 + fbm(p * 4.8 + 4.0) * 0.32 + fbm(p * 9.0) * 0.18;
          float cover = smoothstep(0.58 - uCloud * 0.18, 0.80, c);
          vec3 cc = uCloudCol * (0.78 + 0.30 * pow(sd, 1.4));
          cc += uSunCol * pow(sd, 2.6) * 0.30 * (1.0 - up) * (1.0 - uNight);
          col = mix(col, cc, cover * smoothstep(0.0, 0.20, d.y) * 0.92);
        }

        col += (hash13(vec3(gl_FragCoord.xy, uTime)) - 0.5) / 220.0;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 28), skyMat);
  sky.frustumCulled = false; scene.add(sky);

  /* ---- свет ---- */
  const hemi = new THREE.HemisphereLight(0xbcd8f0, 0x45542f, .7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera, {left:-26,right:26,top:26,bottom:-26,near:1,far:150});
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xbcd6ea, .55); scene.add(fill);

  /* ---- карта отражений для металла и стекла ---- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envCanvas = document.createElement('canvas'); envCanvas.width = 256; envCanvas.height = 128;
  let envRT = null;
  function updateEnv(zen, hor, grd, sunCol, sunVec){
    const c2 = envCanvas.getContext('2d');
    const hex = col => "#" + col.clone().convertLinearToSRGB().getHexString();
    const g = c2.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, hex(zen));
    g.addColorStop(.46, hex(hor));
    g.addColorStop(.5, hex(hor));
    g.addColorStop(.56, hex(grd));
    g.addColorStop(1, hex(grd));
    c2.fillStyle = g; c2.fillRect(0, 0, 256, 128);
    const az = Math.atan2(sunVec[0] * EAST[0] + sunVec[1] * EAST[1], sunVec[0] * NORTH[0] + sunVec[1] * NORTH[1]);
    const v = (Math.PI / 2 - Math.asin(Math.max(-1, Math.min(1, sunVec[1])))) / Math.PI * 128;
    const u = ((az / (Math.PI * 2) + .5) % 1) * 256;
    const rg = c2.createRadialGradient(u, v, 0, u, v, 46);
    rg.addColorStop(0, "rgba(255,244,214,.95)");
    rg.addColorStop(.25, "rgba(255,226,170,.45)");
    rg.addColorStop(1, "rgba(255,226,170,0)");
    c2.fillStyle = rg; c2.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(envCanvas);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    const rt = pmrem.fromEquirectangular(tex);
    if(envRT) envRT.dispose();
    envRT = rt; scene.environment = rt.texture;
    tex.dispose();
  }

  /* карта отражений пересобирается не чаще двух раз в секунду */
  let envTimer = null;
  function scheduleEnv(zen, hor, grd, sunCol, sunVec){
    clearTimeout(envTimer);
    envTimer = setTimeout(() => { try { updateEnv(zen, hor, grd, sunCol, sunVec); } catch(e){} }, 240);
  }

  /* ---- материалы поверхностей ---- */
  const std = o => new THREE.MeshStandardMaterial(o);
  const matOutside = std({map:TEX.grassOutside, roughness:.95, metalness:0});
  const matLawn = std({map:TEX.lawn, roughness:.92});
  const matPave = std({map:TEX.pave, bumpMap:TEX.paveBump, bumpScale:.012, roughness:.62, metalness:.05});
  
  const matPark = std({map:TEX.park, bumpMap:TEX.paveBump, bumpScale:.01, roughness:.66, metalness:.05});
  const matMulch = std({map:TEX.mulch, roughness:.95});
  const matDeck = std({map:TEX.deck, roughness:.7});
  const matDeckSide = std({map:TEX.deck.clone(), color:colS("#c2ac92"), roughness:.82});
  matDeckSide.map.center.set(.5,.5); matDeckSide.map.rotation = Math.PI/2; matDeckSide.map.repeat.set(1.6,2.6); matDeckSide.map.needsUpdate = true;
  const matWall = std({map:TEX.siding, roughness:.78, metalness:.02});
  const matRoof = std({map:TEX.roof, roughness:.52, metalness:.28, envMapIntensity:.55});
  const matBath = std({map:TEX.bark, color:colS("#c9b79a"), roughness:.8});
  const matBathRoof = std({color:colS("#4a4e52"), roughness:.62, metalness:.18, envMapIntensity:.5});
  const matBark = std({map:TEX.barkPine, roughness:.92});
  const matGlass = new THREE.MeshPhysicalMaterial({color:colS("#1b2530"), roughness:.05, metalness:0, clearcoat:1, clearcoatRoughness:.04, envMapIntensity:1.2});
  const matFrame = std({color:colS("#e8e5dd"), roughness:.55});
  const matPost = std({map:TEX.bark, roughness:.85});
  const matMetal = std({color:colS("#4a4f52"), roughness:.45, metalness:.65});
  const matPicket = std({map:TEX.picket, color:colS("#c6c9bd"), roughness:.72, metalness:.2});
  const matSnow = std({map:TEX.snowGround, roughness:.75, color:colS("#f2f6f9")});
  const matStone = std({map:TEX.stone, roughness:.88, metalness:.02});

  const snowables = [];
  function addSnowable(mesh, y, repeat){
    const mat = std({map:TEX.snowGround.clone(), roughness:.72, color:colS("#f2f6f9"), transparent:true, opacity:0, depthWrite:false});
    mat.map.repeat.set(repeat||6, repeat||6); mat.map.needsUpdate = true;
    const m2 = new THREE.Mesh(mesh.geometry, mat);
    m2.position.copy(mesh.position); m2.rotation.copy(mesh.rotation); m2.scale.copy(mesh.scale);
    m2.position.y += y || .012;
    m2.renderOrder = 1;
    scene.add(m2);
    snowables.push({mesh:m2, mat});
    return m2;
  }

  /* ---- земля и покрытия ---- */
  const shape = poly => { const s = new THREE.Shape(); poly.map(W2).forEach(([x,z],i)=> i ? s.lineTo(x,-z) : s.moveTo(x,-z)); return s; };
  const flat = (poly, mat, y, shadows) => {
    const o = new THREE.Mesh(new THREE.ShapeGeometry(shape(poly)), mat);
    o.rotation.x = -Math.PI/2; o.position.y = y;
    o.receiveShadow = true; if(shadows) o.castShadow = true;
    scene.add(o); return o;
  };
  const extr = (poly, h, mat, y0) => {
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(poly), {depth:h, bevelEnabled:false}), mat);
    o.rotation.x = -Math.PI/2; o.position.y = y0;
    o.castShadow = o.receiveShadow = true; scene.add(o); return o;
  };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420,420), matOutside);
  ground.rotation.x = -Math.PI/2; ground.position.y = -.03; ground.receiveShadow = true; scene.add(ground);
  addSnowable(ground, .01, 26);

  const plotBase = flat(G.plot, matMulch, 0); addSnowable(plotBase, .014, 3);
  const lawns = [];
  for(const k of ["lawn1","lawn2","lawn3"]){ const mm = flat(G[k], matLawn, .02); lawns.push(G[k]); addSnowable(mm, .012, 2); }
  const pavers = [];
  for(const r of G.pave){ const p = flat(r, matPave, .035); pavers.push(r); addSnowable(p, .012, 1); }
  const mangal = flat(G.mangal, matPave, .035); pavers.push(G.mangal); addSnowable(mangal, .012, 1);
  const park = flat(G.parking, matPark, .035); pavers.push(G.parking); addSnowable(park, .012, 1);

  /* ---- крыльцо: каменная площадка с широкими ступенями, без ограждения ---- */
  const TER = G.terrace.map(W2);
  const terX0 = Math.min(...TER.map(p => p[0])), terX1 = Math.max(...TER.map(p => p[0]));
  const terZ0 = Math.min(...TER.map(p => p[1])), terZ1 = Math.max(...TER.map(p => p[1]));
  const PLAT = .55;                        // отметка площадки, как в натуре
  const PLAT_D = 1.5;                      // глубина площадки от стены
  const matPorch = std({map:TEX.pave.clone(), color:colS("#bcc1c1"), roughness:.8, metalness:.02});
  matPorch.map.repeat.set(.8,.8); matPorch.map.needsUpdate = true;
  const matNose = std({color:colS("#cdcac2"), roughness:.75});
  const matApron = std({map:TEX.pave.clone(), color:colS("#9aa0a2"), roughness:.85});
  matApron.map.repeat.set(.75, 2.9); matApron.map.needsUpdate = true;
  {
    const platX0 = terX1 - PLAT_D;
    const zc = (terZ0 + terZ1) / 2, lenZ = terZ1 - terZ0, TREAD = .38;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(PLAT_D, PLAT, lenZ), matPorch);
    plat.position.set((platX0 + terX1) / 2, PLAT / 2, zc);
    plat.castShadow = plat.receiveShadow = true; scene.add(plat);
    addSnowable(plat, PLAT / 2 + .01, 1.2);

    /* ступени идут не только по фасаду, но и по обоим торцам площадки: три уровня,
       каждый ниже на 0,14 м и шире на 0,32 м с трёх сторон */
    for(let i = 1; i <= 3; i++){
      const h = PLAT - i * .14;
      const d = PLAT_D + i * TREAD, l = lenZ + 2 * i * TREAD;
      const x0 = terX1 - d;
      const s = new THREE.Mesh(new THREE.BoxGeometry(d, h, l), matPorch);
      s.position.set((x0 + terX1) / 2, h / 2, zc);
      s.castShadow = s.receiveShadow = true; scene.add(s);
      addSnowable(s, h / 2 + .01, .9);
      /* носок по фасаду и по торцам */
      const noseF = new THREE.Mesh(new THREE.BoxGeometry(.09, .04, l + .02), matNose);
      noseF.position.set(x0 + .045, h + .005, zc); scene.add(noseF);
      for(const zz of [zc - l / 2 + .045, zc + l / 2 - .045]){
        const noseS = new THREE.Mesh(new THREE.BoxGeometry(d + .02, .04, .09), matNose);
        noseS.position.set((x0 + terX1) / 2, h + .005, zz); scene.add(noseS);
      }
    }
    /* мощение у подножия */
    const outX = terX1 - (PLAT_D + 3 * TREAD);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(1.1, lenZ + 2 * 3 * TREAD + .6), matApron);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(outX - .55, .045, zc);
    apron.receiveShadow = true; scene.add(apron);
    addSnowable(apron, .012, 1.1);
  }
  const steps = extr(G.steps, .2, matDeck, 0); addSnowable(steps, .215, 1);
  /* ---- дом ---- */
  const hp = G.house.map(W2), hx0 = hp[0][0], hx1 = hp[1][0], hz0 = hp[0][1], hz1 = hp[2][1], wallH = 5.4;
  const house = extr(G.house, wallH, matWall, 0);
  /* цоколь: полоса камня по периметру, как на фото */
  {
    const plinthMat = std({map:TEX.brick, color:colS("#8a7f74"), roughness:.9});
    const ph = .62, th = .08;
    for(const [x0, z0, x1, z1] of [[hx0, hz0, hx1, hz0], [hx1, hz0, hx1, hz1], [hx1, hz1, hx0, hz1], [hx0, hz1, hx0, hz0]]){
      const L = Math.hypot(x1 - x0, z1 - z0);
      const b = new THREE.Mesh(new THREE.BoxGeometry(L + th, ph, th), plinthMat);
      b.position.set((x0 + x1) / 2, ph / 2, (z0 + z1) / 2);
      b.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      b.castShadow = b.receiveShadow = true; scene.add(b);
    }
    /* фриз под кровлей — тёмная полоса, как на фото */
    const friezeMat = std({map:TEX.siding, color:colS("#9b968c"), roughness:.82});
    const fh = 1.05;
    for(const [x0, z0, x1, z1] of [[hx0, hz0, hx1, hz0], [hx1, hz0, hx1, hz1], [hx1, hz1, hx0, hz1], [hx0, hz1, hx0, hz0]]){
      const L = Math.hypot(x1 - x0, z1 - z0);
      const f = new THREE.Mesh(new THREE.BoxGeometry(L + .06, fh, .07), friezeMat);
      f.position.set((x0 + x1) / 2, wallH - fh / 2, (z0 + z1) / 2);
      f.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      f.castShadow = f.receiveShadow = true; scene.add(f);
    }
  }
  {
    const d = hz1 - hz0, tri = new THREE.Shape();
    tri.moveTo(-d/2-.55,0); tri.lineTo(d/2+.55,0); tri.lineTo(0,2.9); tri.lineTo(-d/2-.55,0);
    const roofGeo = new THREE.ExtrudeGeometry(tri, {depth: hx1-hx0+1.1, bevelEnabled:false});
    const roof = new THREE.Mesh(roofGeo, matRoof);
    roof.rotation.y = Math.PI/2; roof.position.set(hx0-.55, wallH, (hz0+hz1)/2);
    roof.castShadow = roof.receiveShadow = true; scene.add(roof);
    addSnowable(roof, .04, 8);
    const roofSnow = snowables[snowables.length-1];
    roofSnow.mat.transparent = true;

    /* конёк и водосточные желоба */
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(1, .1, .16), matMetal);
    ridge.position.set((hx0+hx1)/2, wallH+2.92, (hz0+hz1)/2); ridge.rotation.y = Math.PI/2; scene.add(ridge);
    for(const zz of [hz0-.55, hz1+.55]){
      const gut = new THREE.Mesh(new THREE.BoxGeometry(hx1-hx0+1.0, .09, .12), matMetal);
      gut.position.set((hx0+hx1)/2, wallH+.06, zz); gut.castShadow = true; scene.add(gut);
    }
    /* труба */
    const chim = new THREE.Mesh(new THREE.BoxGeometry(.6,1.5,.6), std({map:TEX.plaster, roughness:.9, color:colS("#a89c8c")}));
    chim.position.set(hx0+2.2, wallH+1.6, hz1-2.0); chim.castShadow = true; scene.add(chim);
    const capMat = std({color:colS("#3c4044"), roughness:.5, metalness:.4});
    const cap = new THREE.Mesh(new THREE.BoxGeometry(.74,.09,.74), capMat);
    cap.position.set(hx0+2.2, wallH+2.38, hz1-2.0); cap.castShadow = true; scene.add(cap);
  }
  /* окна и двери */
  {
    const glassGeo = new THREE.PlaneGeometry(1.05,1.35), frameGeo = new THREE.BoxGeometry(1.22,.12,.1);
    for(const lvl of [1.55,4.15]){
      for(let x = hx0+1.6; x < hx1-1.0; x += 2.55){
        for(const [z, ry] of [[hz1+.03,0],[hz0-.03,Math.PI]]){
          const g = new THREE.Mesh(glassGeo, matGlass); g.position.set(x,lvl,z); g.rotation.y = ry; scene.add(g);
          for(const dy of [-.72,.72]){
            const f = new THREE.Mesh(new THREE.BoxGeometry(1.2,.09,.07), matFrame);
            f.position.set(x, lvl+dy, z + (ry===0?.04:-.04)); f.rotation.y = ry; scene.add(f);
          }
          for(const dx of [-.66,.66]){
            const f = new THREE.Mesh(new THREE.BoxGeometry(.09,1.5,.07), matFrame);
            f.position.set(x+dx, lvl, z + (ry===0?.04:-.04)); scene.add(f);
          }
        }
      }
      for(let z = hz0+1.6; z < hz1-1.0; z += 2.55){
        for(const [x, ry] of [[hx0-.03,-Math.PI/2],[hx1+.03,Math.PI/2]]){
          const g = new THREE.Mesh(glassGeo, matGlass); g.position.set(x,lvl,z); g.rotation.y = ry; scene.add(g);
          for(const dy of [-.72,.72]){
            const f = new THREE.Mesh(new THREE.BoxGeometry(1.2,.09,.07), matFrame);
            f.position.set(x + (ry>0?.04:-.04), lvl+dy, z); f.rotation.y = ry; scene.add(f);
          }
        }
      }
    }
    /* подоконники и водосточные трубы */
    const sillMat = std({color:colS("#d9d5cc"), roughness:.7});
    for(let x = hx0+1.6; x < hx1-1.0; x += 2.55){
      for(const [z, off] of [[hz1, .1],[hz0, -.1]]){
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3,.08,.2), sillMat);
        sill.position.set(x, .86, z + off); sill.castShadow = true; scene.add(sill);
      }
    }
    for(let z = hz0+1.6; z < hz1-1.0; z += 2.55){
      for(const [x, off] of [[hx0, -.1],[hx1, .1]]){
        if(off < 0 && Math.abs(z - 1.1) < .9) continue;
        const sill = new THREE.Mesh(new THREE.BoxGeometry(.2,.08,1.3), sillMat);
        sill.position.set(x + off, .86, z); sill.castShadow = true; scene.add(sill);
      }
    }
    const pipeMat = std({color:colS("#4a4e52"), roughness:.5, metalness:.4});
    for(const [px,pz] of [[hx0-.12,hz0+.14],[hx1+.12,hz0+.14],[hx0-.12,hz1-.14],[hx1+.12,hz1-.14]]){
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,wallH-.1,10), pipeMat);
      pipe.position.set(px, (wallH-.1)/2 + .1, pz); pipe.castShadow = true; scene.add(pipe);
      const shoe = new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,.35,10), pipeMat);
      shoe.position.set(px, .18, pz); shoe.castShadow = true; scene.add(shoe);
    }
    /* вход с крыльца: остеклённая дверь на западном фасаде, как в натуре */
    const doorFrameMat = std({color:colS("#e6e3da"), roughness:.5});
    const trim = new THREE.Mesh(new THREE.BoxGeometry(.06,2.26,1.14), doorFrameMat);
    trim.position.set(hx0-.02, .55+1.13, 1.1); scene.add(trim);
    const door = new THREE.Mesh(new THREE.BoxGeometry(.05,2.05,.98), matGlass);
    door.position.set(hx0-.05, .55+1.06, 1.1); scene.add(door);
    for(const [dy, hh] of [[0, .07], [2.12, .07]]){
      const bar = new THREE.Mesh(new THREE.BoxGeometry(.07, hh, 1.06), doorFrameMat);
      bar.position.set(hx0-.05, .55+dy, 1.1); scene.add(bar);
    }
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(.34,.06,1.1), std({color:colS("#cdcac2"), roughness:.75}));
    threshold.position.set(hx0+.12, .56, 1.1); threshold.castShadow = true; scene.add(threshold);
    /* светильник над входом */
    const lampBox = new THREE.Mesh(new THREE.BoxGeometry(.16,.22,.1), matMetal);
    lampBox.position.set(hx0-.09, 3.05, 1.1); scene.add(lampBox);
    const lampFace = new THREE.Mesh(new THREE.PlaneGeometry(.12,.09), new THREE.MeshBasicMaterial({color:colS("#ffe6b0")}));
    lampFace.rotation.x = Math.PI/2; lampFace.position.set(hx0-.09, 2.93, 1.1); scene.add(lampFace);
  }

  /* ---- восточное крыльцо: площадка перед входом со стороны брусчатки ---- */
  {
    const ex0 = hx1, ex1 = hx1 + 1.38, ez0 = hz0, ez1 = hz0 + 4.7;
    const platE = new THREE.Mesh(new THREE.BoxGeometry(ex1 - ex0, PLAT, ez1 - ez0), matPorch);
    platE.position.set((ex0 + ex1) / 2, PLAT / 2, (ez0 + ez1) / 2);
    platE.castShadow = platE.receiveShadow = true; scene.add(platE);
    addSnowable(platE, PLAT / 2 + .01, 1.1);
    for(let i = 0; i < 2; i++){
      const h = .18 * (i + 1), x = ex1 + (i + .5) * .32;
      const s = new THREE.Mesh(new THREE.BoxGeometry(.32, h, ez1 - ez0), matPorch);
      s.position.set(x, h / 2, (ez0 + ez1) / 2);
      s.castShadow = s.receiveShadow = true; scene.add(s);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(.07, .04, ez1 - ez0 + .04), matNose);
      nose.position.set(x + .12, h + .005, (ez0 + ez1) / 2); scene.add(nose);
    }
  }
  /* ---- баня ---- */
  const bath = extr(G.bath, 2.7, matBath, 0);
  {
    /* плоская кровля по контуру бани: план Г-образный, двускат по габариту не ложится */
    const roofB = extr(G.bath, .26, matBathRoof, 2.7);
    roofB.castShadow = roofB.receiveShadow = true;
    addSnowable(roofB, .27, 6);
  }

  /* ---- ограждение ---- */
  {
    const pp = G.plot.map(W2);
    const picketGeo = new THREE.BoxGeometry(.07,1.55,.022);
    const segs = [];
    for(let i=0;i<pp.length;i++) segs.push([pp[i], pp[(i+1)%pp.length]]);
    let total = 0;
    for(const [a,b] of segs) total += Math.hypot(b[0]-a[0], b[1]-a[1]);
    let pickets = new THREE.InstancedMesh(picketGeo, matPicket, Math.round(total/.16)+8);
    let k = 0; const obj = new THREE.Object3D();
    for(const [a,b] of segs){
      const L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.floor(L/.16), ang = Math.atan2(b[1]-a[1], b[0]-a[0]);
      for(let j=0;j<n;j++){
        const t = j/n;
        obj.position.set(lrp(a[0],b[0],t), .78, lrp(a[1],b[1],t));
        obj.rotation.set(0, -ang, 0); obj.updateMatrix(); pickets.setMatrixAt(k++, obj.matrix);
      }
      const nPost = Math.max(1, Math.round(L/2.5));
      for(let j=0;j<=nPost;j++){
        const t = j/nPost;
        const post = new THREE.Mesh(new THREE.BoxGeometry(.09,1.7,.09), matPicket);
        post.position.set(lrp(a[0],b[0],t), .875, lrp(a[1],b[1],t));
        post.castShadow = true; scene.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L,.05,.05), matPicket);
      rail.position.set((a[0]+b[0])/2, 1.5, (a[1]+b[1])/2); rail.rotation.y = -ang; scene.add(rail);
      const rail2 = rail.clone(); rail2.position.y = .18; scene.add(rail2);
    }
    pickets.count = k; pickets.instanceMatrix.needsUpdate = true; pickets.castShadow = true; scene.add(pickets);
    /* калитка справа */
    const [gx,gz] = W2([1430,615]);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(.06,1.5,1.1), matDeck);
    gate.position.set(gx, .78, gz); gate.rotation.y = .12; gate.castShadow = true; scene.add(gate);
  }

  /* ---- камни ---- */
  for(const c of [[690,330],[560,700],[1300,700],[300,330]]){
    const [x,z] = W2(c);
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.42,0), matStone);
    st.scale.set(1.4,.62,1.05); st.position.set(x,.18,z); st.rotation.y = x;
    st.castShadow = st.receiveShadow = true; scene.add(st);
  }

  /* ---- растительность ---- */
  const plants = [], woodParts = [], pickables = [], discs = [];
  const pls = [];
  PL.forEach((it,i) => pls.push({pos:it.p, c:it.c, i}));
  DRIFT.forEach((d,i) => pls.push({pos:d.p, c:d.c, i:100+i}));
  for(const it of pls){
    const [wx,wz] = W2(it.c);
    const info = genPlant(it.pos, wx, wz, it.i);
    if(info){ plants.push(info); if(info.woodGeo) woodParts.push(info.woodGeo); }
  }
  if(woodParts.length){
    const woodGeo = THREE.BufferGeometryUtils.mergeBufferGeometries(woodParts, false);
    const wood = new THREE.Mesh(woodGeo, matBark);
    wood.castShadow = true; wood.receiveShadow = true; scene.add(wood);
    woodParts.forEach(g => g.dispose());
  }

  /* деревья из Blender: клоны с сезонной тонировкой листвы */
  const glbTrees = [];
  for(const gp of GLB_PLANTS){
    const src = ASSETS.glb[gp.key]; if(!src) continue;
    const root = src.clone(true);
    root.traverse(o => {
      if(o.isMesh){
        o.castShadow = true; o.receiveShadow = false;
        o.material = o.material.clone();
        if(o.material.map) o.material.map.encoding = THREE.sRGBEncoding;
      }
    });
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3(); box.getSize(size);
    const s = (gp.h * 1.08) / (size.y || 1);
    root.scale.setScalar(s);
    root.position.set(gp.wx, 0, gp.wz);
    root.rotation.y = (gp.wx * 7.3 + gp.wz * 3.1) % 6.283;
    scene.add(root);
    const leaves = [];
    root.traverse(o => { if(o.isMesh && /foliage|leaf|листв/i.test(o.material.name || "")) leaves.push(o); });
    if(gp.hideLeaves) leaves.forEach(m => { m.visible = false; });
    glbTrees.push({pos:gp.pos, leaves: gp.hideLeaves ? [] : leaves});
  }

  /* живая изгородь — кизильник, стриженая */
  {
    const [a,b] = HEDGE.l.map(W2);
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const box = new THREE.Mesh(new THREE.BoxGeometry(L,.85,.72), std({map:TEX.bark, color:colS("#40603a"), roughness:.9}));
    box.position.set((a[0]+b[0])/2, .42, (a[1]+b[1])/2);
    box.rotation.y = -Math.atan2(b[1]-a[1], b[0]-a[0]); box.castShadow = box.receiveShadow = true; scene.add(box);
    const r = rnd(555), ang = -Math.atan2(b[1]-a[1], b[0]-a[0]);
    for(let i=0;i<420;i++){
      const t = r(), side = r()>.5?1:-1, w = .36*(r()-.5)*2;
      const px = lrp(a[0],b[0],t) + Math.sin(ang)*w, pz = lrp(a[1],b[1],t) + Math.cos(ang)*w;
      pushCard(CARD.broad, px, .5+r()*.38, pz, .22+r()*.14, 13, "leaf", 9000+i);
    }
    plants.push({pos:13, wx:(a[0]+b[0])/2, wz:(a[1]+b[1])/2, h:.85, crownR:.8, form:"hedge"});
  }

  /* ---- дальний лес: те же листовые карточки, крупнее и в дымке ---- */
  {
    const rf = rnd(9090);
    for(let i = 0; i < 130; i++){
      const a = rf() * 6.283, dist = 72 + rf() * 105;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      if(Math.abs(x) < 27 && Math.abs(z) < 15) continue;
      const h = 7 + rf() * 11, crown = h * (.24 + rf() * .08), conif = rf() > .4;
      const list = conif ? CARD.needle : CARD.broad;
      for(let k = 0; k < 36; k++){
        const u = rf(), th = rf() * 6.283, rr = crown * Math.sqrt(1 - u * u) * (.75 + rf() * .35);
        pushCard(list, x + Math.cos(th) * rr, h * (.34 + u * .62), z + Math.sin(th) * rr,
          3.3 + rf() * 2.6, conif ? 1 : 5, "leaf", 30000 + i * 40 + k);
      }
    }
  }

  /* карточки → инстансы */
  function buildCards(list, tex, matOpts, name){
    if(!list.length) return null;
    const n = list.length;
    const geo = new THREE.PlaneGeometry(1,1);
    const mat = new THREE.MeshStandardMaterial(Object.assign({
      map:tex, alphaTest:.16, alphaToCoverage:true, side:THREE.DoubleSide, roughness:.85, metalness:0, color:0xffffff
    }, matOpts||{}));
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = windU;
      sh.vertexShader = `
        attribute vec3 aTint; attribute float aScale;
        uniform float uTime;
        varying vec3 vTint;
      ` + sh.vertexShader.replace('#include <begin_vertex>', `
        vTint = aTint;
        vec3 transformed = vec3(position) * aScale;
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          float sway = sin(uTime*1.5 + ip.x*0.6 + ip.z*0.45) * 0.045
                     + sin(uTime*2.9 + ip.x*1.8) * 0.018;
          transformed.x += sway * uv.y;
          transformed.z += sway * 0.55 * uv.y;
        #endif
      `);
      sh.fragmentShader = `varying vec3 vTint;\n` + sh.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n  diffuseColor.rgb *= vTint;');
    };
    const im = new THREE.InstancedMesh(geo, mat, n);
    const tints = new Float32Array(n*3), scales = new Float32Array(n);
    const o = new THREE.Object3D();
    const r = rnd(31);
    list.forEach((c,i)=>{
      o.position.set(c.p[0], c.p[1], c.p[2]);
      o.rotation.set(c.r[0], c.r[1], c.r[2]);
      o.scale.setScalar(c.s);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      scales[i] = c.s;
      tints[i*3] = 1; tints[i*3+1] = 1; tints[i*3+2] = 1;
    });
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints,3));
    geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales,1));
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    im.receiveShadow = false;
    im.name = name;
    scene.add(im);
    return {mesh:im, list, tints, scales, mat};
  }
  const cardMeshes = {
    broad: buildCards(CARD.broad, TEX.leafBroad, {}, "broad"),
    needle: buildCards(CARD.needle, TEX.leafNeedle, {}, "needle"),
    flower: buildCards(CARD.flower, TEX.flower, {roughness:.7}, "flower"),
    berry: null,
    snow: buildCards(CARD.snow, TEX.flower, {roughness:.7, color:colS("#f4f8fb")}, "snow")
  };

  /* трава: инстансы лезвий */
  function bladeGeometry(){
    const g = new THREE.BufferGeometry();
    const pos = [], uv = [], idx = [];
    const seg = 3;
    for(let i=0;i<=seg;i++){
      const t = i/seg, w = .055*(1-t*.85);
      pos.push(-w, t, 0,  w, t, 0);
      uv.push(0,t, 1,t);
    }
    for(let i=0;i<seg;i++){
      const a = i*2;
      idx.push(a,a+1,a+2, a+1,a+3,a+2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function inPoly(x,z,poly){
    let inside = false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if(((zi>z)!==(zj>z)) && (x < (xj-xi)*(z-zi)/(zj-zi)+xi)) inside = !inside;
    }
    return inside;
  }
  const lawnPolys = ["lawn1","lawn2","lawn3"].map(k => G[k].map(W2));
  const grassMat = new THREE.MeshStandardMaterial({color:0xffffff, roughness:.95, metalness:0, side:THREE.DoubleSide});
  grassMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = windU;
    sh.vertexShader = `
      attribute vec3 aTint; attribute float aScale;
      uniform float uTime;
      varying vec3 vTint; varying float vH;
    ` + sh.vertexShader.replace('#include <begin_vertex>', `
      vTint = aTint; vH = uv.y;
      vec3 transformed = vec3(position);
      transformed.xz *= (0.55 + aScale*0.9);
      transformed.y *= aScale;
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
        float k = uv.y*uv.y;
        float w = sin(uTime*1.35 + ip.x*0.9 + ip.z*0.6)*0.10 + sin(uTime*2.4 + ip.x*2.2)*0.045;
        transformed.x += w*k; transformed.z += w*0.55*k;
      #endif
    `);
    sh.fragmentShader = `varying vec3 vTint; varying float vH;\n` + sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= mix(vTint*0.45, vTint, vH);');
  };
  const grassBladeGeo = bladeGeometry();
  const N_GRASS = 62000;
  const grass = new THREE.InstancedMesh(grassBladeGeo, grassMat, N_GRASS);
  {
    const tints = new Float32Array(N_GRASS*3), scales = new Float32Array(N_GRASS);
    const o = new THREE.Object3D(); const r = rnd(4242);
    let k = 0, guard = 0;
    while(k < N_GRASS && guard < N_GRASS*40){
      guard++;
      const poly = lawnPolys[(r()*lawnPolys.length)|0];
      let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      for(const [x,z] of poly){ x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); }
      const x = lrp(x0,x1,r()), z = lrp(z0,z1,r());
      if(!inPoly(x,z,poly)) continue;
      o.position.set(x, 0, z);
      o.rotation.set(0, r()*6.283, 0);
      o.scale.setScalar(.14 + r()*.16);
      o.updateMatrix(); grass.setMatrixAt(k, o.matrix);
      scales[k] = .14 + r()*.16;
      tints[k*3] = 1; tints[k*3+1] = 1; tints[k*3+2] = 1;
      k++;
    }
    grass.count = k;
    grassBladeGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints,3));
    grassBladeGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales,1));
    grass.instanceMatrix.needsUpdate = true;
    grass.frustumCulled = false;
    grass.receiveShadow = true;
    scene.add(grass);
  }

  /* многолетники: злаки в куртинах */
  const driftBlades = [];
  for(const d of DRIFT){
    const [cx,cz] = W2(d.c);
    const n = Math.round(d.a*d.b*90);
    const r = rnd((d.c[0]*7+d.c[1])|0);
    for(let i=0;i<n;i++){
      const a = r()*6.283, rr = Math.sqrt(r());
      driftBlades.push({x:cx+Math.cos(a)*rr*d.a, z:cz+Math.sin(a)*rr*d.b, s:HGT[d.p]*.9});
    }
  }
  {
    const im = new THREE.InstancedMesh(grassBladeGeo, grassMat, Math.max(1,driftBlades.length));
    const r = rnd(777), o = new THREE.Object3D();
    driftBlades.forEach((b,i)=>{
      o.position.set(b.x, 0, b.z); o.rotation.set(0, r()*6.283, 0);
      o.scale.setScalar(.5+r()*.35); o.updateMatrix(); im.setMatrixAt(i,o.matrix);
    });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
    /* свои аттрибуты копией (общая геометрия — переиспользуем атрибуты травы; масштаб задан матрицей) */
    im.receiveShadow = true;
    scene.add(im);
    G3 = G3 || {};
    G3.driftGrass = im;
  }

  /* контактные тени и прокси для кликов */
  {
    const discGeo = new THREE.PlaneGeometry(1,1);
    const discMat = new THREE.MeshBasicMaterial({map:TEX.contact, transparent:true, depthWrite:false, opacity:.55, color:0x000000});
    const im = new THREE.InstancedMesh(discGeo, discMat, plants.length);
    const o = new THREE.Object3D();
    plants.forEach((p,i)=>{
      const s = Math.max(.7, p.crownR*2.3);
      o.position.set(p.wx, .045, p.wz); o.rotation.x = -Math.PI/2; o.scale.set(s,s,1);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true; im.renderOrder = 2; im.frustumCulled = false;
    scene.add(im);
    G3 = G3 || {}; G3.discs = im;
  }
  /* подсветка выбранного растения: пульсирующее кольцо по кроне */
  {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(.9, 1, 48),
      new THREE.MeshBasicMaterial({color:colS("#ffd27a"), transparent:true, opacity:0, side:THREE.DoubleSide, depthWrite:false})
    );
    ring.rotation.x = -Math.PI/2; ring.position.y = .07; ring.renderOrder = 4; ring.frustumCulled = false;
    scene.add(ring);
    G3 = G3 || {}; G3.ring = ring; G3.ringT0 = 0; G3.ringBase = 1;
  }
  {
    const clickMat = new THREE.MeshBasicMaterial({colorWrite:false, depthWrite:false, transparent:true, opacity:0});
    for(const p of plants){
      const g = new THREE.CylinderGeometry(Math.max(.5,p.crownR), Math.max(.5,p.crownR), Math.max(1,p.h), 8);
      const mesh = new THREE.Mesh(g, clickMat);
      mesh.position.set(p.wx, p.h/2, p.wz);
      mesh.userData.pos = p.pos;
      scene.add(mesh); pickables.push(mesh);
    }
  }

  /* ---- светильники ---- */
  const lamps = [];
  const glowTex = TEX.snowflake;
  const lights = [];
  [...LAMP.map(c=>({c, h:.28, s:.5, spot:true})), ...RUB.map(c=>({c, h:.62, s:.7, spot:false}))].forEach((L0, i)=>{
    const [x,z] = W2(L0.c);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,L0.h,10), matMetal);
    body.position.set(x, L0.h/2, z); body.castShadow = true; scene.add(body);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), new THREE.MeshBasicMaterial({color:colS("#ffe6b0")}));
    lens.rotation.x = -Math.PI/2; lens.position.set(x, L0.h+.005, z); scene.add(lens);
    const pl = new THREE.PointLight(0xffc07a, 0, L0.spot?9:6, 2);
    pl.position.set(x, L0.h+.25, z); scene.add(pl);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, color:colS("#ffcf94")}));
    sp.scale.setScalar(L0.s*2.2); sp.position.copy(pl.position); sp.visible = false; scene.add(sp);
    lamps.push({pl, sp, lens});
  });

  /* ---- окружение: соседние дома, лес, дорога ---- */
  {
    const ctx = new THREE.Group();
    const wallMat = std({color:colS("#b6ad9e"), roughness:.92});
    const roofMat = std({color:colS("#4e4740"), roughness:.85});
    for(const [x,z,w,d,rot] of [[-42,-20,10,9,.3],[38,-26,9,8,-.4],[-32,30,8,7,.8],[42,24,11,9,-.2]]){
      const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = rot;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w,4.6,d), wallMat);
      b.position.y = 2.3; ctx.add(g); g.add(b);
      const tri = new THREE.Shape(); tri.moveTo(-d/2-.5,0); tri.lineTo(d/2+.5,0); tri.lineTo(0,2.4); tri.lineTo(-d/2-.5,0);
      const rg = new THREE.ExtrudeGeometry(tri,{depth:w+.9,bevelEnabled:false});
      const r2 = new THREE.Mesh(rg, roofMat);
      r2.rotation.y = Math.PI/2; r2.position.set(-(w+.9)/2, 4.6, 0); g.add(r2);
    }
    const road = new THREE.Mesh(new THREE.PlaneGeometry(170, 6.4), std({map:TEX.road, roughness:.95}));
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(170, 1.1), std({color:colS("#8d8464"), roughness:.95}));
    shoulder.rotation.x = -Math.PI/2; shoulder.position.set(0, .004, 13.3); ctx.add(shoulder);
    scene.add(ctx);
    G3 = G3 || {}; G3.ctx = ctx;
  }

  /* ---- летящий снег ---- */
  let snowfall = null;
  {
    const N = 2600;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(N*3), vel = new Float32Array(N);
    const r = rnd(1717);
    for(let i=0;i<N;i++){
      arr[i*3] = (r()-.5)*46; arr[i*3+1] = r()*13; arr[i*3+2] = (r()-.5)*34;
      vel[i] = .35 + r()*.6;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr,3));
    geo.userData.vel = vel;
    const mat = new THREE.PointsMaterial({map:TEX.snowflake, size:.075, transparent:true, opacity:0, depthWrite:false, sizeAttenuation:true, color:0xffffff});
    snowfall = new THREE.Points(geo, mat);
    snowfall.frustumCulled = false; scene.add(snowfall);
  }

  G3 = Object.assign(G3 || {}, {
    THREE, renderer, scene, camera, controls, sky, skyU, sun, fill, hemi, updateEnv, scheduleEnv,
    mats:{matOutside, matLawn, matPave, matPark, matMulch, matDeck, matWall, matRoof, matGlass, matWindow:matGlass, matFrame,
          matSnow, matBark, matStone, matMetal, matBathRoof, matPost},
    plants, cardMeshes, grass, lamps, snowables, snowfall, pickables, el, glbTrees,
    snow: 0, quality: QUALITY, ready: true
  });

  /* клик по растению */
  renderer.domElement.addEventListener('pointerdown', e => { G3.down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if(!G3.down || Math.hypot(e.clientX-G3.down[0], e.clientY-G3.down[1]) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ptr = new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1, -(e.clientY-rect.top)/rect.height*2+1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if(hit) focusOnPos(hit.object.userData.pos); else showPlant(null);
  });

  new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight;
    if(!w || !h) return;
    renderer.setSize(w,h,false); camera.aspect = w/h; camera.updateProjectionMatrix();
  }).observe(el);

  window.__scene = G3;
  applyQuality();
  setCam(camKey, true);
  apply3d();
  let last = performance.now(), frames = 0, fpsT = last;
  (function loop(now){
    requestAnimationFrame(loop);
    if(document.getElementById("v-seasons").hidden) return;
    windU.value = (now||0)/1000;
    if(G3.snow > .02) animateSnow(now);
    if(G3.ringT0){
      const t = (now - G3.ringT0) / 1900;
      if(t >= 1){ G3.ring.material.opacity = 0; G3.ringT0 = 0; }
      else {
        G3.ring.material.opacity = (1 - t) * (.5 + .35 * Math.sin(t * 22));
        G3.ring.scale.setScalar(G3.ringBase * (1 + t * .25));
      }
    }
    if(tween) tweenStep();
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now - fpsT > 1200){ G3.fps = Math.round(frames*1000/(now-fpsT)); frames = 0; fpsT = now; }
  })(performance.now());
  return true;
}

function showRing(p){
  if(!G3 || !G3.ring || !p) return;
  const base = Math.max(.75, (p.crownR || .8) * 2.2);
  G3.ring.position.set(p.wx, .07, p.wz);
  G3.ringBase = base;
  G3.ring.scale.setScalar(base);
  G3.ringT0 = performance.now() || 1;
}

function animateSnow(now){
  const {snowfall} = G3; if(!snowfall) return;
  const pos = snowfall.geometry.attributes.position, vel = snowfall.geometry.userData.vel;
  const t = (now||0)/1000;
  for(let i=0;i<pos.count;i++){
    let y = pos.getY(i) - vel[i]*0.012;
    if(y < 0) y = 13;
    pos.setY(i, y);
    pos.setX(i, pos.getX(i) + Math.sin(t*.7 + i)*0.0025);
  }
  pos.needsUpdate = true;
}

/* ------------------------- ракурсы ------------------------- */
/* ракурсы строятся лениво: W2 зависит от PX_M из разметки альбома */
let CAMS = null;
function buildCams(){
  const at = (p, y, t, ty) => ({pos:[W2(p)[0], y, W2(p)[1]], tgt:[W2(t)[0], ty, W2(t)[1]]});
  CAMS = {
    bird:    {pos:[-17,18,27], tgt:[-.6,1.2,0], ru:"Птичий полёт"},
    top:     {pos:[0,44,.01], tgt:[0,0,0], ru:"Сверху"},
    terrace: Object.assign(at([838,563], 1.75, [628,212], 1.2), {ru:"От террасы"}),
    gate:    Object.assign(at([1430,615], 1.72, [640,520], .9), {ru:"От калитки"}),
    close:   Object.assign(at([1000,830], 3.2, [700,430], 1.5), {ru:"У цветников"}),
    sky:     {pos:[-2.8,1.75,5.4], tgt:[-2.0,17,-38], ru:"К небу и горизонту"},
    moon:    {pos:[0.6,1.75,1.2], tgt:[0,20,-30], ru:"Луна"}
  };
}
let tween = null;
function setCam(k, instant){
  camKey = k;
  document.querySelectorAll("#camSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === k));
  if(!G3) return;
  if(!CAMS) buildCams();
  const {camera, controls} = G3, c = CAMS[k] || CAMS.bird;
  if(k === "moon" && G3.skyU){
    const mv = G3.skyU.uMoon.value;
    c.tgt = [c.pos[0] + mv.x * 40, c.pos[1] + mv.y * 40, c.pos[2] + mv.z * 40];
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(instant || reduce){ camera.position.set(...c.pos); controls.target.set(...c.tgt); tween = null; }
  else tween = {t0:performance.now(), p0:camera.position.toArray(), q0:controls.target.toArray(), p1:c.pos, q1:c.tgt};
}
function tweenStep(){
  if(!tween || !G3) return;
  const {camera, controls} = G3;
  const dur = tween.dur || 900;
  const t = Math.min(1, (performance.now()-tween.t0)/dur);
  const e = t < .5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
  camera.position.fromArray(tween.p0.map((v,i)=>v+(tween.p1[i]-v)*e));
  controls.target.fromArray(tween.q0.map((v,i)=>v+(tween.q1[i]-v)*e));
  if(t >= 1) tween = null;
}

/* ------------------------- фокус на растении ------------------------- */
let focusCycle = {pos:null, i:0};
function focusOnPos(pos){
  if(!G3){ init3d(); if(!G3){ showPlant(pos); return; } }
  showPlant(pos);
  const list = G3.plants.filter(p => p.pos === pos);
  if(!list.length) return;
  if(focusCycle.pos !== pos) focusCycle = {pos, i:0};
  else focusCycle = {pos, i:(focusCycle.i + 1) % list.length};
  const p = list[focusCycle.i];
  const h = p.h || 1.2, r = p.crownR || .8;
  const {camera, controls} = G3;
  /* смотрим на растение со стороны, противоположной центру участка: дом и баня не перекрывают */
  let dx = p.wx, dz = p.wz;
  let len = Math.hypot(dx, dz);
  if(len < .6){ dx = camera.position.x - p.wx; dz = camera.position.z - p.wz; len = Math.hypot(dx, dz) || 1; }
  dx /= len; dz /= len;
  const dist = Math.max(3.4, Math.min(12, Math.max(h * 2.2, r * 3.6) + 1.6));
  const p1 = [p.wx + dx * dist, Math.min(Math.max(1.5, h * 1.05 + .7), 9), p.wz + dz * dist];
  const q1 = [p.wx, h * .55, p.wz];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce){ camera.position.set(...p1); controls.target.set(...q1); tween = null; }
  else tween = {t0:performance.now(), p0:camera.position.toArray(), q0:controls.target.toArray(), p1, q1, dur:1100};
  camKey = null;
  document.querySelectorAll("#camSeg button").forEach(b => b.setAttribute("aria-pressed", "false"));
  if(typeof showRing === "function") showRing(p);
}

/* ------------------------- солнце ------------------------- */
function sunPos(mm, h){
  const N = [15,46,74,105,135,166,196,227,258,288,319,349][mm], phi = 59.94*Math.PI/180;
  const dec = 23.44*Math.PI/180*Math.sin(2*Math.PI*(284+N)/365), H = (h-13)*15*Math.PI/180;
  const el = Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H));
  const azS = Math.atan2(Math.sin(H), Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi)), A = azS+Math.PI;
  return {el:el*180/Math.PI, dir:[Math.cos(A)*NORTH[0]+Math.sin(A)*EAST[0], Math.cos(A)*NORTH[1]+Math.sin(A)*EAST[1]], elR:el};
}

/* ------------------------- сезонное состояние ------------------------- */
function dayToDate(d){
  d = ((d%365)+365)%365;
  let mi = 0;
  for(let i=11;i>=0;i--) if(d >= MON_START[i]){ mi = i; break; }
  return {mi, day: d-MON_START[mi]+1};
}
function seasonTint(pos, se, d){
  const sp = SP[pos]; if(!sp) return {c:new THREE.Color(1,1,1), leaf:1};
  /* цвет листвы задаёт текстура; оттенок породы подмешиваем к белому, иначе зелень темнеет дважды */
  const base = colS(sp.c || "#6f8f4e").lerp(colS("#ffffff"), .62);
  let c = base.clone();
  const aut = sp.aut ? colS(sp.aut).lerp(colS("#ffffff"), .18) : base.clone();
  c.lerp(aut, se.autumn * (sp.aut ? 1 : .16));
  if(se.spring > 0 && sp.tex === "broad") c.lerp(colS("#e6f4b8"), se.spring * .45);
  if(sp.tex === "needle") c.lerp(colS("#cfe0e6"), se.snow * .1);
  const springDelay = sp.tex === "broad" ? (pos === 17 || pos === 18 ? 4 : 0) : 0;
  const leaf = sp.tex === "needle" ? 1 : cl01(se.leaf*(1+springDelay*.02));
  return {c, leaf};
}
function bloomOf(pos, d){
  const p = pByPos(pos); if(!p) return null;
  let best = null;
  for(const ph of p.ph){
    if(ph[2] !== "bloom" && ph[2] !== "fruit") continue;
    const w = phaseDays(ph, d);
    if(w > .02 && (!best || w > best.w)) best = {w, type:ph[2], color:ph[3]};
  }
  return best;
}

/* ------------------------- применение состояния ------------------------- */
function apply3d(){
  if(!G3) return;
  const {renderer, scene, camera, controls, skyU, sun, fill, hemi, cardMeshes, grass, lamps, snowables, snowfall} = G3;
  const se = seasonOf(dayOfYear);
  G3.snow = se.snow;

  /* обновление инстансов карточек */
  const updateCards = (cm, kind) => {
    if(!cm) return;
    const list = cm.list, tints = cm.tints, scales = cm.scales;
    const cache = {};
    for(let i=0;i<list.length;i++){
      const c = list[i], pos = c.pos;
      let tint = null, s = c.s;
      if(kind === "leaf"){
        if(!cache[pos]) cache[pos] = seasonTint(pos, se, dayOfYear);
        const ti = cache[pos];
        tint = ti.c;
        if(c.kind === "leaf") s = c.s * (SP[pos] && SP[pos].tex === "needle" ? 1 : (.08 + ti.leaf*.92));
        if(c.kind === "plume"){
          const p = pByPos(pos), isBloom = p && p.ph.some(ph=>ph[2]==="bloom");
          s = c.s * (isBloom ? Math.max(.15, bloomOf(pos, dayOfYear)?.w || 0) : 1) * (0.1+se.leaf*.9);
        }
      } else if(kind === "flower"){
        const b = bloomOf(pos, dayOfYear);
        if(c.kind === "plume"){
          const p = pByPos(pos);
          const isBloom = p && p.ph.some(ph=>ph[2]==="bloom");
          s = isBloom ? c.s * (b ? b.w : 0) : c.s * (0.55 + se.autumn*.4);
          tint = isBloom ? colS(b ? b.color : "#8c86d6") : colS(SP[pos]?.plume || "#b9a46a");
        } else {
          s = c.s * (b ? b.w : 0);
          const base = b ? colS(b.color) : colS("#f2efe4");
          const aut = SP[pos]?.aut ? colS(SP[pos].aut) : base;
          tint = base.clone().lerp(aut, se.autumn*.5);
        }
      } else if(kind === "snow"){
        s = c.s * se.snow * 1.15;
        tint = colS("#f2f7fb");
      }
      if(!tint){ const key = pos+':'+c.kind; if(!cache[key]) cache[key] = seasonTint(pos, se, dayOfYear).c; tint = cache[key]; }
      const bb = c.b || 1;
      tints[i*3] = tint.r * bb; tints[i*3+1] = tint.g * bb; tints[i*3+2] = tint.b * bb;
      scales[i] = s;
    }
    cm.mesh.geometry.attributes.aTint.needsUpdate = true;
    cm.mesh.geometry.attributes.aScale.needsUpdate = true;
  };
  updateCards(cardMeshes.broad, "leaf");
  updateCards(cardMeshes.needle, "leaf");
  updateCards(cardMeshes.flower, "flower");
  updateCards(cardMeshes.snow, "snow");
  /* листва Blender-деревьев: сезонный оттенок и сброс на зиму */
  if(G3.glbTrees){
    const gcache = {};
    for(const t of G3.glbTrees){
      if(!gcache[t.pos]) gcache[t.pos] = seasonTint(t.pos, se, dayOfYear);
      const ti = gcache[t.pos];
      for(const m of t.leaves){ m.material.color.copy(ti.c); m.visible = ti.leaf > .12; }
    }
  }

  /* трава */
  if(grass){
    const gcol = colS("#4f6f2e").clone().lerp(colS("#8a8a44"), se.autumn*.55).lerp(colS("#b9b39a"), (1-se.grass)*.75);
    const n = grass.count;
    const tints = grass.geometry.attributes.aTint, scales = grass.geometry.attributes.aScale;
    for(let i=0;i<n;i++){
      tints.setXYZ(i, gcol.r, gcol.g, gcol.b);
      const base = scales.getX(i);
      scales.setX(i, base * (se.grass*.85 + .15) * (1 + se.spring*.12));
    }
    tints.needsUpdate = true; scales.needsUpdate = true;
    grass.material.color.copy(colS("#ffffff"));
  }

  /* снег на поверхностях */
  for(const s of snowables){
    s.mat.opacity = se.snow*.97;
    s.mesh.visible = se.snow > .02;
  }
  /* снегопад */
  snowfall.material.opacity = cl01(se.snow*1.1 - .05) * .95;
  snowfall.visible = se.snow > .02;

  /* ---- солнце, луна, небо, свет ---- */
  const s = sunPos(dayToDate(dayOfYear).mi, hour);
  const sunVec = [s.dir[0]*Math.cos(s.elR), Math.sin(s.elR), s.dir[1]*Math.cos(s.elR)];
  /* сумерки считаем по высоте солнца: -18° ночь, -6° гражданские, 0° закат, +6° день */
  const skyLight = sstep(s.el, -15, 4);                    // общая яркость неба
  const duskF = Math.exp(-Math.pow((s.el + 2) / 5.5, 2));  // узкая полоса заката
  const night = 1 - sstep(s.el, -18, -9);                  // 1 глубокая ночь
  const dayF = skyLight;

  /* луна: противостоит солнцу, фаза по синодическому месяцу */
  const lun = ((dayOfYear + 8) % 29.53) / 29.53;
  const moonPhase = (1 - Math.cos(lun * 2 * Math.PI)) / 2;
  const azSun = Math.atan2(s.dir[0]*EAST[0] + s.dir[1]*EAST[1], s.dir[0]*NORTH[0] + s.dir[1]*NORTH[1]);
  const azMoon = azSun + Math.PI + (lun - .5) * 1.1;
  const elMoon = Math.max(8, Math.min(30, -s.el * .5 + 10));
  const cosM = Math.cos(elMoon * Math.PI / 180);
  const moonVec = [cosM * (Math.cos(azMoon)*NORTH[0] + Math.sin(azMoon)*EAST[0]),
                   Math.sin(elMoon * Math.PI / 180),
                   cosM * (Math.cos(azMoon)*NORTH[1] + Math.sin(azMoon)*EAST[1])];

  const mixc = (a, b, t) => colS(a).lerp(colS(b), cl01(t));
  const zenith = mixc("#08101f", "#3f78c4", skyLight).lerp(colS("#2f4568"), duskF * .1);
  const horizon = mixc("#16233a", "#cfe0ee", skyLight).lerp(colS("#f0a468"), duskF * .18);
  const groundCol = mixc("#0d1210", "#5c6042", skyLight);
  const sunCol = mixc("#ff7a42", "#ffe9c4", cl01((s.el + 2) / 16));
  const cloudCol = mixc("#141c2c", "#f6f7f4", skyLight).lerp(colS("#ffbe8e"), duskF * .15);
  skyU.uDusk.value = duskF;
  skyU.uSun.value.set(...sunVec).normalize();
  skyU.uMoon.value.set(...moonVec).normalize();
  skyU.uMoonPhase.value = moonPhase;
  skyU.uZenith.value.copy(zenith);
  skyU.uHorizon.value.copy(horizon);
  skyU.uGround.value.copy(groundCol);
  skyU.uSunCol.value.copy(sunCol);
  skyU.uCloudCol.value.copy(cloudCol);
  skyU.uNight.value = night;
  skyU.uCloud.value = .34 + se.snow * .26 + se.autumn * .10 + duskF * .08;
  skyU.uHaze.value = .22 + se.snow * .22 + night * .12;
  skyU.uTime.value = windU.value;

  scene.fog.color.copy(horizon);
  scene.fog.near = 40 + 50 * dayF;
  scene.fog.far = (se.snow > .3 ? 150 : 240) + 60 * dayF;


  /* одна лампа: днём солнце, ночью луна */
  const useMoon = s.el < .5;
  const lv = useMoon ? moonVec : sunVec, ld = 80;
  sun.position.set(lv[0]*ld, Math.max(4, lv[1]*ld), lv[2]*ld);
  sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
  if(useMoon){
    sun.intensity = .1 + 2.3 * moonPhase * cl01((-s.el) / 10);
    sun.color.copy(colS("#b9c9f0"));
  } else {
    sun.intensity = .25 + 4.6 * cl01(s.el / 7);
    sun.color.copy(sunCol);
  }
  sun.visible = true;
  fill.position.set(-lv[0]*60, 42, -lv[2]*60);
  fill.intensity = useMoon ? .12 : .55 + .35 * dayF;
  fill.color.copy(useMoon ? colS("#93a9d6") : colS("#c6dcf0"));

  hemi.intensity = .38 + .62 * dayF;
  hemi.color.copy(mixc("#16233f", "#bcd8f0", dayF));
  hemi.groundColor.copy(mixc("#141a12", "#56663c", dayF));

  /* подсветка */
  const lampOn = s.el < 2 ? cl01((2 - s.el) / 6) : 0;
  lamps.forEach((l, i) => {
    l.pl.intensity = lampOn * (30 + i % 3 * 5);
    l.sp.visible = lampOn > .05;
    l.sp.material.opacity = lampOn * .8;
    l.lens.material.color.copy(colS("#3a3a34").lerp(colS("#ffe6b0"), lampOn));
  });
  G3.mats.matGlass.emissive.setRGB(0, 0, 0);
  G3.mats.matGlass.emissiveIntensity = 0;
  if(lampOn > .1){
    G3.mats.matGlass.emissive.copy(colS("#ffb875"));
    G3.mats.matGlass.emissiveIntensity = lampOn * .85;
  }

  /* тонировка травы и поверхностей зимой */
  G3.mats.matLawn.color.copy(colS("#ffffff")).lerp(colS("#dfe6e6"), se.snow * .85);
  G3.mats.matOutside.color.copy(colS("#ffffff")).lerp(colS("#d8e2e4"), se.snow * .9);

  /* экспозиция и карта отражений */
  renderer.toneMappingExposure = .92 + .3 * dayF + .5 * night;
  if(G3.scheduleEnv) G3.scheduleEnv(zenith, horizon, groundCol, sunCol, sunVec);
  controls.update();

  /* HUD */
  const dt = dayToDate(dayOfYear);
  const hh = Math.floor(hour), mi = Math.round((hour-hh)*60);
  const hud = document.getElementById("hud");
  if(hud) hud.textContent = `${dt.day} ${MONF[dt.mi]} · ${String(hh%24).padStart(2,"0")}:${String(mi).padStart(2,"0")} · солнце ${s.el>0?Math.round(s.el)+"°":"за горизонтом"}${lampOn>.05?" · подсветка":""}${se.snow>.35?" · снег":""} · ${G3.fps||"…"} fps`;
  if(tween) tweenStep();
  return se;
}

/* ------------------------- карточка растения ------------------------- */
function showPlant(pos){
  const box = document.getElementById("pinfo");
  if(pos == null){ box.hidden = true; return; }
  const p = pByPos(pos), b = bloomOf(pos, dayOfYear), dt = dayToDate(dayOfYear);
  const se = seasonOf(dayOfYear);
  const sp = SP[pos] || {};
  let cond = "без листвы";
  if(sp.tex === "needle") cond = "хвоя";
  else if(b) cond = b.type === "bloom" ? "цветёт" : "плоды";
  else if(se.leaf > .25) cond = se.autumn > .4 ? "осенняя окраска" : "в листве";
  box.innerHTML = `<b>${p.pos}. ${esc(p.ru)}</b><i>${esc(p.lat)}</i><span>${p.q} ${p.g==="Многолетники и злаки"?"шт. в куртинах":"шт."} · ${dt.day} ${MONF[dt.mi]}: ${cond}</span>`;
  box.hidden = false;
}

/* ------------------------- запуск ------------------------- */
(function boot(){
  const dayEl = document.getElementById("day"), dayOut = document.getElementById("dayOut");
  const monthsEl = document.getElementById("months");
  function syncDayLabel(){
    const dt = dayToDate(dayOfYear);
    if(dayOut) dayOut.textContent = `${dt.day} ${MONF[dt.mi]}`;
    if(monthsEl) monthsEl.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed", i === dt.mi));
    if(dayEl && +dayEl.value !== dayOfYear) dayEl.value = dayOfYear;
  }
  window.__setDay = d => { dayOfYear = ((Math.round(d)%365)+365)%365; m = dayToDate(dayOfYear).mi; syncDayLabel(); if(init3d()) apply3d(); };
  window.__setHour = h => { hour = h; const el = document.getElementById("hour"); if(el) el.value = h;
    const o = document.getElementById("hourOut"); if(o) o.textContent = `${String(Math.floor(h)%24).padStart(2,"0")}:${String(Math.round((h%1)*60)).padStart(2,"0")}`;
    if(init3d()) apply3d(); };
  window.__setCam = k => setCam(k);
  window.__probaReady = () => !!G3;

  if(dayEl) dayEl.addEventListener("input", () => { dayOfYear = +dayEl.value; m = dayToDate(dayOfYear).mi;
    syncDayLabel(); if(init3d()) apply3d(); });
  const qEl = document.getElementById("quality");
  if(qEl){
    qEl.value = String(QUALITY.level);
    qEl.addEventListener("change", () => { QUALITY.level = +qEl.value; applyQuality(); apply3d(); });
  }
  syncDayLabel();
})();
