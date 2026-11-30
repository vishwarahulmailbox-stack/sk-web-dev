/* SK Interior LLP — scroll-driven 3D gallery walkthrough.
   Source file. Build the browser bundle with:
     npx esbuild src/walk.js --bundle --minify --format=iife --target=es2018 --outfile=assets/js/walk.min.js
   The page works without this script (static poster + captions). */

import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const section = document.getElementById("walk");
const canvas = document.getElementById("walk-canvas");

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

if (section && canvas && webglOk()) {
  init();
} else if (section) {
  initFallback();
}

/* no WebGL: keep the scroll story, show the poster photo behind the captions */
function initFallback() {
  const steps = Array.from(section.querySelectorAll(".walk-step"));
  const rail = Array.from(section.querySelectorAll(".walk-rail a"));
  const onScroll = () => {
    const r = section.getBoundingClientRect();
    const range = section.offsetHeight - window.innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / (range || 1)));
    const idx = Math.min(steps.length - 1, Math.floor(p * steps.length));
    steps.forEach((el, i) => el.classList.toggle("is-active", i === idx));
    rail.forEach((a, i) => a.classList.toggle("is-current", i + 1 === idx));
    section.style.setProperty("--walk-p", p.toFixed(4));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function init() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.matchMedia("(max-width: 760px)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- corridor dimensions (metres) ---------- */
  const W = 6.4; // width
  const H = 3.6; // height
  const L = 44; // length, runs toward -Z
  const EYE = 1.62;

  const PALETTE = {
    wall: new Color("#e2dbd1"),
    ceiling: new Color("#eee9e2"),
    skirting: new Color("#14213a"),
    brass: new Color("#b4925f"),
    cove: new Color("#fff1d6"),
    fog: new Color("#e6e0d7"),
  };

  /* ---------- renderer ---------- */
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.6));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new Scene();
  scene.background = PALETTE.fog;
  scene.fog = new Fog(PALETTE.fog, 14, 58);

  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new PerspectiveCamera(small ? 62 : 50, 1, 0.05, 80);

  /* ---------- lights ---------- */
  scene.add(new HemisphereLight(0xfffaf2, 0xb9b0a3, 1.05));
  for (let z = -4; z > -L; z -= 10) {
    const p = new PointLight(0xfff0d8, 9, 14, 1.6);
    p.position.set(0, H - 0.4, z);
    scene.add(p);
  }

  /* ---------- marble floor (canvas texture) ---------- */
  function marbleTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const g = c.getContext("2d");
    g.fillStyle = "#ece7e0";
    g.fillRect(0, 0, 1024, 1024);
    // soft clouding
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * 1024, y = Math.random() * 1024, r = 80 + Math.random() * 240;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(205,198,188,0.10)");
      grd.addColorStop(1, "rgba(205,198,188,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 1024, 1024);
    }
    // veins
    g.lineCap = "round";
    for (let v = 0; v < 18; v++) {
      let x = Math.random() * 1024, y = Math.random() * 1024;
      const ang = Math.random() * Math.PI * 2;
      g.strokeStyle = `rgba(120,112,104,${0.08 + Math.random() * 0.16})`;
      g.lineWidth = 0.6 + Math.random() * 1.8;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 40; s++) {
        x += Math.cos(ang + Math.sin(s * 0.4) * 0.6) * 22;
        y += Math.sin(ang + Math.sin(s * 0.4) * 0.6) * 22;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // tile joints every 1/2 of the texture (= 1.2 m slabs)
    g.strokeStyle = "rgba(140,132,122,0.25)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, 512, 512);
    g.strokeRect(512, 512, 512, 512);
    g.strokeRect(512, 0, 512, 512);
    g.strokeRect(0, 512, 512, 512);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(W / 2.4, L / 2.4);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  const floorGeo = new PlaneGeometry(W, L);
  if (!small) {
    // mirror under a translucent marble layer = polished stone
    const mirror = new Reflector(floorGeo, {
      textureWidth: Math.round(window.innerWidth * 0.5),
      textureHeight: Math.round(window.innerHeight * 0.5),
      color: 0x6c6761,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(0, 0, -L / 2);
    scene.add(mirror);
  }
  const floor = new Mesh(
    floorGeo,
    new MeshStandardMaterial({
      map: marbleTexture(),
      roughness: 0.22,
      metalness: 0,
      transparent: !small,
      opacity: small ? 1 : 0.74,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, -L / 2);
  scene.add(floor);

  /* ---------- shell ---------- */
  const wallMat = new MeshStandardMaterial({ color: PALETTE.wall, roughness: 0.92 });
  const left = new Mesh(new PlaneGeometry(L, H), wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-W / 2, H / 2, -L / 2);
  const right = left.clone();
  right.rotation.y = -Math.PI / 2;
  right.position.x = W / 2;
  const end = new Mesh(new PlaneGeometry(W, H), wallMat);
  end.position.set(0, H / 2, -L);
  const ceiling = new Mesh(new PlaneGeometry(W, L), new MeshStandardMaterial({ color: PALETTE.ceiling, roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, -L / 2);
  scene.add(left, right, end, ceiling);

  // navy skirting
  const skirtMat = new MeshStandardMaterial({ color: PALETTE.skirting, roughness: 0.5 });
  [-1, 1].forEach((s) => {
    const sk = new Mesh(new BoxGeometry(0.03, 0.12, L), skirtMat);
    sk.position.set(s * (W / 2 - 0.015), 0.06, -L / 2);
    scene.add(sk);
  });

  // cove lighting: glowing strips tucked along the ceiling edges + a centre line
  const coveMat = new MeshBasicMaterial({ color: PALETTE.cove });
  [-1, 1].forEach((s) => {
    const cv = new Mesh(new BoxGeometry(0.06, 0.03, L), coveMat);
    cv.position.set(s * (W / 2 - 0.35), H - 0.02, -L / 2);
    scene.add(cv);
  });
  for (let z = -2; z > -L + 1; z -= 3) {
    const strip = new Mesh(new BoxGeometry(1.4, 0.02, 0.05), coveMat);
    strip.position.set(0, H - 0.01, z);
    scene.add(strip);
  }

  /* ---------- project panels ---------- */
  const stops = Array.from(section.querySelectorAll(".walk-step[data-photo]"));
  const loader = new TextureLoader();
  const brassMat = new MeshStandardMaterial({ color: PALETTE.brass, metalness: 0.85, roughness: 0.32 });
  const PANEL_H = 2.15;
  const SPACING = 6.4;
  const firstZ = -6;
  const views = []; // camera keyframes per panel

  stops.forEach((step, i) => {
    const isEnd = step.dataset.side === "end";
    const side = isEnd ? 0 : i % 2 === 0 ? -1 : 1; // left, right, left...
    const z = isEnd ? -L + 0.02 : firstZ - i * SPACING;
    const group = new Group();

    const tex = loader.load(step.dataset.photo, (t) => {
      const aspect = t.image.width / t.image.height;
      photo.scale.set(aspect, 1, 1);
      frame.scale.set(aspect * PANEL_H + 0.14, PANEL_H + 0.14, 1);
    });
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const photo = new Mesh(new PlaneGeometry(PANEL_H, PANEL_H), new MeshBasicMaterial({ map: tex, toneMapped: false }));
    photo.position.z = 0.035;
    const frame = new Mesh(new BoxGeometry(1, 1, 0.05), brassMat);
    frame.scale.set(PANEL_H * 1.33 + 0.14, PANEL_H + 0.14, 1);
    // picture light above the frame
    const lamp = new Mesh(new BoxGeometry(1.1, 0.04, 0.12), new MeshBasicMaterial({ color: PALETTE.cove }));
    lamp.position.set(0, PANEL_H / 2 + 0.28, 0.12);
    group.add(frame, photo, lamp);

    if (isEnd) {
      group.scale.setScalar(1.18);
      group.position.set(0, 1.78, z + 0.03);
    } else {
      group.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.position.set(side * (W / 2 - 0.03), 1.72, z);
    }
    scene.add(group);

    const target = new Vector3(group.position.x, 1.66, group.position.z);
    const pos = isEnd ? new Vector3(0, EYE, z + 6.2) : new Vector3(-side * 1.15, EYE, z + 0.9);
    views.push({ pos, target, z });
  });

  /* ---------- camera keyframes: entrance, then dwell at each panel ---------- */
  const keys = [];
  keys.push({ pos: new Vector3(0, EYE + 0.05, 3.2), look: new Vector3(0, EYE - 0.05, -L) });
  views.forEach((v) => {
    const arrive = { pos: v.pos.clone(), look: v.target.clone() };
    const leave = { pos: v.pos.clone().add(new Vector3(0, 0, -0.9)), look: v.target.clone().add(new Vector3(0, 0, -0.35)) };
    keys.push(arrive, leave);
  });
  // spread keys: travel segments get more scroll than dwell segments
  const segWeights = [];
  for (let k = 0; k < keys.length - 1; k++) segWeights.push(k % 2 === 0 ? 1.4 : 1); // even = travel, odd = dwell
  const total = segWeights.reduce((a, b) => a + b, 0);
  const keyT = [0];
  segWeights.reduce((acc, w) => {
    acc += w / total;
    keyT.push(acc);
    return acc;
  }, 0);

  const ease = (u) => u * u * (3 - 2 * u);
  const camPos = new Vector3();
  const camLook = new Vector3();
  function sample(p, outPos, outLook) {
    p = MathUtils.clamp(p, 0, 1);
    let k = 0;
    while (k < keyT.length - 2 && p > keyT[k + 1]) k++;
    const u = ease((p - keyT[k]) / (keyT[k + 1] - keyT[k] || 1));
    outPos.lerpVectors(keys[k].pos, keys[k + 1].pos, u);
    outLook.lerpVectors(keys[k].look, keys[k + 1].look, u);
  }

  /* ---------- captions follow the same timeline ---------- */
  const intro = section.querySelector(".walk-step--intro");
  const captionSteps = [intro, ...stops];
  // intro shows on key 0; stop i is visible from its arrive key until its leave key
  const ranges = [[0, keyT[1] * 0.55]];
  stops.forEach((_, i) => ranges.push([keyT[1 + i * 2] - 0.02, keyT[2 + i * 2] + 0.02]));
  const railItems = Array.from(section.querySelectorAll(".walk-rail a"));

  function updateCaptions(p) {
    let active = -1;
    captionSteps.forEach((el, i) => {
      const on = p >= ranges[i][0] && p <= ranges[i][1];
      el.classList.toggle("is-active", on);
      if (on) active = i;
    });
    railItems.forEach((a, i) => a.classList.toggle("is-current", active === i + 1));
    section.style.setProperty("--walk-p", p.toFixed(4));
  }

  // rail links jump to the matching point in the scroll
  railItems.forEach((a, i) => {
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      const target = (keyT[1 + i * 2] + keyT[2 + i * 2]) / 2;
      const top = section.offsetTop + target * (section.offsetHeight - window.innerHeight);
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  /* ---------- scroll + pointer ---------- */
  let progress = 0;
  let shown = 0;
  let mx = 0, my = 0, smx = 0, smy = 0;
  function readScroll() {
    const r = section.getBoundingClientRect();
    const range = section.offsetHeight - window.innerHeight;
    progress = MathUtils.clamp(-r.top / (range || 1), 0, 1);
  }
  window.addEventListener("scroll", readScroll, { passive: true });
  if (finePointer && !reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    });
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // shift the picture so panels sit clear of the caption plaque
    // (plaque bottom-left on desktop, bottom on phones)
    if (small) camera.setViewOffset(w, h, 0, h * 0.14, w, h);
    else camera.setViewOffset(w, h, -w * 0.12, h * 0.04, w, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();
  readScroll();
  shown = progress;

  /* render only while the section is on screen */
  let visible = true;
  new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
  }).observe(section);

  const lookOff = new Vector3();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    shown += (progress - shown) * (reduceMotion ? 1 : 0.085);
    smx += (mx - smx) * 0.05;
    smy += (my - smy) * 0.05;
    sample(shown, camPos, camLook);
    camera.position.copy(camPos);
    lookOff.set(smx * 0.9, -smy * 0.5, 0);
    camera.lookAt(camLook.add(lookOff));
    updateCaptions(shown);
    renderer.render(scene, camera);
  }
  section.classList.add("is-3d");
  frame();
}
