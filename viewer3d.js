import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { DRACOLoader } from "./vendor/DRACOLoader.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

// 360 viewer for the hero car. Turns with the page scroll and with drag/swipe.
// Model: Ferrari 458 Italia by vicent091036 (CC BY 4.0), credited in the footer.
const host = document.getElementById("hero3d");
const hero = document.getElementById("hero");
if (host && hero) boot();

function boot() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return;
  } // no WebGL: the photo stays
  const mobile = matchMedia("(max-width: 860px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new DirectionalLight(0xffe6bd, 1.6);
  key.position.set(-4, 6, 5);
  scene.add(key);
  const rim = new DirectionalLight(0xbcd0ff, 1.2);
  rim.position.set(5, 3, -6);
  scene.add(rim);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const pivot = new Group();
  scene.add(pivot);

  // soft contact shadow
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 8, 128, 128, 126);
  grd.addColorStop(0, "rgba(0,0,0,.85)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const shadow = new Mesh(
    new PlaneGeometry(7.2, 7.2),
    new MeshBasicMaterial({
      map: new CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  scene.add(shadow);

  const bodyMats = [];
  const wheels = [];
  let ready = false;
  const draco = new DRACOLoader();
  draco.setDecoderPath("./vendor/draco/");
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.load(
    "assets/3d/ferrari.glb",
    (gltf) => {
      const car = gltf.scene;
      car.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m && (/^body$/i.test(o.name) || /body/i.test(m.name || "")))
          bodyMats.push(m); // GLB: mesh 'body', material 'Body_Color'
        if (m && /glass/i.test(m.name)) {
          m.opacity = 0.55;
          m.transparent = true;
        }
        if (/wheel/i.test(o.name)) wheels.push(o);
      });
      const box = new Box3().setFromObject(car);
      const size = box.getSize(new Vector3());
      const s = 4.4 / Math.max(size.x, size.z);
      car.scale.setScalar(s);
      box.setFromObject(car);
      const ctr = box.getCenter(new Vector3());
      car.position.set(-ctr.x, -box.min.y, -ctr.z);
      pivot.add(car);
      setColor(COLORS[0].hex);
      ready = true;
      host.classList.add("on");
      document.documentElement.classList.add("has3d");
      resize();
      window.__apexReady = true;
    },
    undefined,
    () => {
      host.remove();
    },
  );

  // colours
  const COLORS = [
    { id: "red", hex: 0xb3101a },
    { id: "white", hex: 0xeeeeee },
    { id: "black", hex: 0x0e0e10 },
    { id: "gold", hex: 0xb99245 },
    { id: "blue", hex: 0x1d3f8f },
  ];
  function setColor(hex) {
    bodyMats.forEach((m) => m.color.setHex(hex));
  }
  const sw = document.getElementById("swatches");
  if (sw) {
    sw.innerHTML = COLORS.map(
      (k, i) =>
        '<button type="button" class="sw' +
        (i ? "" : " on") +
        '" data-i="' +
        i +
        '" aria-label="' +
        k.id +
        '" style="--c:#' +
        k.hex.toString(16).padStart(6, "0") +
        '"></button>',
    ).join("");
    sw.addEventListener("click", (e) => {
      const b = e.target.closest(".sw");
      if (!b) return;
      Array.from(sw.children).forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      setColor(COLORS[+b.dataset.i].hex);
    });
  }

  // size
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w / h;
    const dist = wide > 1.2 ? 11.2 : 15.5; // pull back on tall (phone) screens
    camera.position.set(0, wide > 1.2 ? 2.7 : 3.2, dist);
    camera.lookAt(0, wide > 1.2 ? 0.55 : 0.2, 0);
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);

  // rotation: scroll + drag + inertia
  let drag = 0,
    vel = 0,
    down = false,
    lastX = 0,
    base = 0.55;
  const cv = renderer.domElement;
  cv.style.touchAction = "pan-y";
  host.style.pointerEvents = "auto";
  cv.addEventListener("pointerdown", (e) => {
    down = true;
    lastX = e.clientX;
    vel = 0;
    cv.setPointerCapture(e.pointerId);
    host.classList.add("grab");
  });
  cv.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    drag += dx * 0.009;
    vel = dx * 0.009;
    markUsed();
  });
  const up = () => {
    down = false;
    host.classList.remove("grab");
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  let used = false;
  function markUsed() {
    if (!used) {
      used = true;
      host.classList.add("used");
    }
  }

  function progress() {
    const r = hero.getBoundingClientRect();
    const span = hero.offsetHeight - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }
  let t0 = performance.now(),
    visible = true;
  new IntersectionObserver(
    (es) => {
      visible = es[0].isIntersecting;
    },
    { threshold: 0 },
  ).observe(hero);

  let angle = base;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!ready || !visible) return;
    const hp = reduce ? 0 : progress();
    if (!down) {
      drag += vel;
      vel *= 0.94;
    }
    const idle = reduce || used || hp > 0.02 ? 0 : (now - t0) * 0.00008;
    const target =
      base +
      hp * Math.PI * 2.0 * (document.documentElement.dir === "rtl" ? -1 : 1) +
      drag +
      idle;
    angle += (target - angle) * 0.14;
    pivot.rotation.y = angle;
    wheels.forEach((w) => {
      w.rotation.x = -now * 0.0006;
    });
    host.style.opacity = String(
      1 - Math.min(1, Math.max(0, (hp - 0.82) / 0.18)),
    );
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);

  // helper for still images and checks
  window.__apexSet = (a, hex) => {
    angle = a;
    drag = a - base;
    vel = 0;
    if (hex != null) setColor(hex);
  };
  window.__apexSnap = () => {
    renderer.render(scene, camera);
    return cv.toDataURL("image/png");
  };
}
