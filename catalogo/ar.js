import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { USDZExporter } from "./vendor/jsm/exporters/USDZExporter.js";
import { crearModelo } from "./modelos.js";

const REAL = {
  "transformador": 1.1, "banco": 2.6, "poste-concreto": 9, "poste-madera": 9, "cruceta-metal": 2.4, "cruceta-madera": 2.4, "soporte": 0.5,
  "perno": 0.33, "tornillo-ojo": 0.33, "tuerca": 0.12, "arandela": 0.12, "grillete": 0.16, "alargadera": 0.2, "grapa": 0.25, "grapa-amarre": 0.45,
  "retencion": 1.2, "cinta": 0.3, "grapa-tierra": 0.35, "triplex": 0.6, "conector": 0.1, "conector-estribo": 0.16, "ampact": 0.09, "terminal": 0.12,
  "conductor-tierra": 0.45, "pica": 2.44, "aislador-poste": 0.38, "aislador-suspension": 0.6, "aislador-carrete": 0.1, "cortacircuitos": 0.6,
  "fusible": 0.6, "tubo-portafusible": 0.45, "motor": 0.6, "motor-monofasico": 0.42, "estator": 0.4, "panel-solar": 2.3, "sistema-solar": 5.2,
  "lampara-solar": 4, "lampara-calle": 1, "inversor": 0.6, "generador": 2.2, "filtro": 0.25, "bateria": 0.33, "avr": 0.22, "caja": 0.6
};

export async function soporte() {
  const a = document.createElement("a");
  if (a.relList && a.relList.supports && a.relList.supports("ar")) return "ios";
  try { if (navigator.xr && await navigator.xr.isSessionSupported("immersive-ar")) return "android"; } catch (e) {}
  return null;
}

function real(tipo) {
  const m = crearModelo(tipo, REAL[tipo] || 0.6);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m);
  m.position.y -= b.min.y;
  m.updateMatrixWorld(true);
  return m;
}

function plano(m) {
  const out = new THREE.Group(), mm = new THREE.Matrix4();
  const std = mat => {
    const x = Array.isArray(mat) ? mat[0] : mat;
    if (x && x.isMeshStandardMaterial) return x;
    return new THREE.MeshStandardMaterial({ color: x && x.color ? x.color : 0x9aa1a9, metalness: 0.5, roughness: 0.5 });
  };
  const poner = (geo, mat, matriz) => { const k = new THREE.Mesh(geo, mat); k.matrixAutoUpdate = false; k.matrix.copy(matriz); out.add(k); };
  m.traverseVisible(o => {
    if (!o.isMesh) return;
    const mat = std(o.material);
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mm); poner(o.geometry, mat, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, mm)); }
    else poner(o.geometry, mat, o.matrixWorld);
  });
  out.updateMatrixWorld(true);
  return out;
}

const hechos = new Map();
export function usdz(tipo) {
  if (!hechos.has(tipo)) hechos.set(tipo, (async () => {
    const datos = await new USDZExporter().parse(plano(real(tipo)), { quickLookCompatible: true });
    return URL.createObjectURL(new Blob([datos], { type: "model/vnd.usdz+zip" }));
  })().catch(e => { hechos.delete(tipo); throw e; }));
  return hechos.get(tipo);
}

export async function abrirIOS(tipo) {
  const url = await usdz(tipo);
  const a = document.createElement("a");
  a.setAttribute("rel", "ar");
  a.href = url;
  a.appendChild(document.createElement("img"));
  a.click();
}

export async function abrirAndroid(tipo) {
  const capa = document.createElement("div");
  capa.className = "ar-capa";
  capa.innerHTML = `<p class="ar-txt">Mueva el teléfono despacio para encontrar el piso</p><button class="e-btn btn-vidrio ar-salir" type="button">Salir</button>`;
  document.body.appendChild(capa);
  const salir = capa.querySelector(".ar-salir"), txt = capa.querySelector(".ar-txt");
  salir.addEventListener("beforexrselect", e => e.preventDefault());
  let session;
  try { session = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: capa } }); }
  catch (e) { capa.remove(); throw e; }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f47, 1.4));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.8);
  sol.position.set(1, 3, 2);
  scene.add(sol);
  const camara = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 40);
  const modelo = real(tipo);
  const pieza = new THREE.Group();
  pieza.add(modelo);
  pieza.visible = false;
  scene.add(pieza);
  const reticula = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc8a96a }));
  reticula.matrixAutoUpdate = false;
  reticula.visible = false;
  scene.add(reticula);
  await renderer.xr.setSession(session);
  const espacio = await session.requestReferenceSpace("viewer");
  const fuente = await session.requestHitTestSource({ space: espacio });
  const ojo = new THREE.Vector3();
  session.addEventListener("select", () => {
    if (!reticula.visible) return;
    pieza.position.setFromMatrixPosition(reticula.matrix);
    renderer.xr.getCamera().getWorldPosition(ojo);
    pieza.rotation.y = Math.atan2(ojo.x - pieza.position.x, ojo.z - pieza.position.z);
    pieza.visible = true;
    txt.textContent = "Toque otra vez para moverlo";
  });
  salir.addEventListener("click", () => session.end());
  session.addEventListener("end", () => {
    renderer.setAnimationLoop(null);
    fuente.cancel();
    capa.remove();
    renderer.dispose();
  });
  renderer.setAnimationLoop((t, frame) => {
    if (frame) {
      const r = frame.getHitTestResults(fuente);
      if (r.length) {
        const pose = r[0].getPose(renderer.xr.getReferenceSpace());
        reticula.visible = true;
        reticula.matrix.fromArray(pose.transform.matrix);
        if (!pieza.visible) txt.textContent = "Toque la pantalla para ponerlo aquí";
      } else reticula.visible = false;
    }
    renderer.render(scene, camara);
  });
}
