import * as THREE from "three";

const M = {};
let PZ = null;
const cargador = new THREE.TextureLoader();
function tex(nombre, color, rep) {
  const t = cargador.load("modelos/texturas/" + nombre);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function zinc() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#b9bec4";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const v = 150 + Math.floor(Math.random() * 90);
    x.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    x.beginPath();
    const cx = Math.random() * 256, cy = Math.random() * 256, r = 6 + Math.random() * 22, n = 5 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + Math.random() * 0.6; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function mats() {
  if (M.listo) return M;
  const z = zinc();
  M.galv = new THREE.MeshPhysicalMaterial({ color: 0xd2d7dc, map: z, roughnessMap: z, metalness: 0.92, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  M.galvOsc = new THREE.MeshPhysicalMaterial({ color: 0x9aa1a9, map: z, roughnessMap: z, metalness: 0.9, roughness: 0.5 });
  M.alu = new THREE.MeshPhysicalMaterial({ color: 0xdfe3e7, metalness: 0.85, roughness: 0.32, clearcoat: 0.2 });
  M.pintura = new THREE.MeshPhysicalMaterial({ color: 0x95a0aa, metalness: 0.35, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  M.pinturaOsc = new THREE.MeshStandardMaterial({ color: 0x5f6a75, metalness: 0.3, roughness: 0.55 });
  M.porcelana = new THREE.MeshPhysicalMaterial({ color: 0x5b2617, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.4, sheenColor: 0x8a4a30 });
  M.porcelanaGris = new THREE.MeshPhysicalMaterial({ color: 0x8f949b, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 });
  M.crema = new THREE.MeshPhysicalMaterial({ color: 0xe6dfcf, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06 });
  M.silicon = new THREE.MeshPhysicalMaterial({ color: 0x6c747d, metalness: 0.02, roughness: 0.55, sheen: 0.6, sheenColor: 0x9aa4ae });
  M.laton = new THREE.MeshStandardMaterial({ color: 0xc8a96a, metalness: 1, roughness: 0.24 });
  M.cobre = new THREE.MeshPhysicalMaterial({ color: 0xc27b45, metalness: 1, roughness: 0.28, clearcoat: 0.3 });
  M.madera = new THREE.MeshStandardMaterial({ color: 0x9a8063, map: tex("rough_pine_door-color.jpg", true, [1, 4]), roughnessMap: tex("rough_pine_door-rugosidad.jpg", false, [1, 4]), normalMap: tex("rough_pine_door-normal.jpg", false, [1, 4]), metalness: 0, roughness: 1 });
  M.maderaClara = new THREE.MeshStandardMaterial({ color: 0xc2a582, map: tex("rough_pine_door-color.jpg", true, [3, 0.4]), roughnessMap: tex("rough_pine_door-rugosidad.jpg", false, [3, 0.4]), normalMap: tex("rough_pine_door-normal.jpg", false, [3, 0.4]), metalness: 0, roughness: 1 });
  M.concreto = new THREE.MeshStandardMaterial({ color: 0xcfcbc3, map: tex("concrete_wall_009-color.jpg", true, [1, 5]), roughnessMap: tex("concrete_wall_009-rugosidad.jpg", false, [1, 5]), normalMap: tex("concrete_wall_009-normal.jpg", false, [1, 5]), metalness: 0, roughness: 1 });
  M.negro = new THREE.MeshStandardMaterial({ color: 0x2a2724, metalness: 0.1, roughness: 0.5 });
  M.cafeTubo = new THREE.MeshPhysicalMaterial({ color: 0x4a2c1a, roughness: 0.25, clearcoat: 0.9 });
  M.placa = new THREE.MeshStandardMaterial({ color: 0xd9c08a, metalness: 0.9, roughness: 0.3 });
  M.listo = true;
  return M;
}

export function ponerPiezas(escena) {
  PZ = new Map();
  const preset = new THREE.Group();
  for (const n of [...escena.children]) {
    n.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (n.name.startsWith("preset_01_")) preset.add(n.clone());
    else PZ.set(n.name, n);
  }
  const base = preset.children.find(n => n.name === "preset_01_pole");
  if (base) { const dx = base.position.x, dz = base.position.z; preset.children.forEach(n => { n.position.x -= dx; n.position.z -= dz; }); }
  PZ.set("preset", preset);
}
export const hayPiezas = () => !!PZ;
function pz(nombre, y) {
  if (!PZ || !PZ.get(nombre)) return null;
  const o = PZ.get(nombre).clone();
  if (y != null) o.position.set(0, y, 0);
  return o;
}

function malla(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
function cil(rt, rb, h, mat, seg = 48) { return malla(new THREE.CylinderGeometry(rt, rb, h, seg), mat); }
function caja(x, y, z, mat) { return malla(new THREE.BoxGeometry(x, y, z), mat); }
function en(obj, x = 0, y = 0, z = 0) { obj.position.set(x, y, z); return obj; }
function rot(obj, x = 0, y = 0, z = 0) { obj.rotation.set(x, y, z); return obj; }

function torno(perfil, mat, seg = 64) {
  const pts = perfil.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return malla(g, mat);
}

function aletas(base, alto, n, rMin, rMax, grueso = 0.04) {
  const p = [[rMin, base]];
  const paso = alto / n;
  for (let i = 0; i < n; i++) {
    const y = base + i * paso;
    p.push([rMin, y + paso * 0.18]);
    p.push([rMax, y + paso * 0.36]);
    p.push([rMax * 0.97, y + paso * 0.36 + grueso]);
    p.push([rMin, y + paso * 0.62]);
  }
  p.push([rMin, base + alto]);
  return p;
}

function tuerca(r, h, mat) { const t = cil(r, r, h, mat, 6); return t; }
function arandela(rIn, rOut, h, mat) {
  return torno([[rIn, -h / 2], [rOut, -h / 2], [rOut, h / 2], [rIn, h / 2], [rIn, -h / 2]], mat, 48);
}

function roscas(largo, r, mat, paso = 0.045) {
  const n = Math.floor(largo / paso);
  const g = new THREE.TorusGeometry(r, r * 0.16, 6, 24);
  const im = new THREE.InstancedMesh(g, mat, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    o.position.set(0, -largo / 2 + i * paso + paso / 2, 0);
    o.rotation.set(Math.PI / 2 + 0.08, 0, 0);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.castShadow = true;
  return im;
}

function perno(largo = 1.6, r = 0.07, ojo = false) {
  const m = mats(), g = new THREE.Group();
  g.add(cil(r * 0.92, r * 0.92, largo, m.galv, 24));
  g.add(roscas(ojo ? largo * 0.55 : largo * 0.96, r * 0.95, m.galv));
  if (ojo) {
    g.children[1].position.y = -largo * 0.2;
    const anillo = malla(new THREE.TorusGeometry(r * 2.4, r * 0.75, 20, 48), m.galv);
    g.add(en(anillo, 0, largo / 2 + r * 2.2, 0));
  } else {
    g.add(en(tuerca(r * 2.2, r * 1.6, m.galv), 0, largo / 2 - r * 1.2, 0));
  }
  g.add(en(tuerca(r * 2.2, r * 1.6, m.galv), 0, -largo / 2 + r * 2.2, 0));
  g.add(en(arandela(r * 1.1, r * 3, r * 0.4, m.galvOsc), 0, -largo / 2 + r * 3.6, 0));
  if (!ojo) g.add(en(arandela(r * 1.1, r * 3, r * 0.4, m.galvOsc), 0, largo / 2 - r * 2.6, 0));
  return g;
}

function aisladorPoste(mat) {
  const m = mats(), g = new THREE.Group();
  const cuerpo = torno([
    [0.0, 0], [0.2, 0], [0.22, 0.05], [0.2, 0.1],
    ...aletas(0.1, 0.7, 4, 0.17, 0.36, 0.05).slice(1),
    [0.15, 0.86], [0.16, 0.92], [0.12, 0.98], [0.06, 1.0], [0.0, 1.0]
  ], mat || m.porcelana);
  g.add(cuerpo);
  const silla = malla(new THREE.TorusGeometry(0.13, 0.035, 16, 40, Math.PI), m.galvOsc);
  g.add(rot(en(silla, 0, 0.96, 0), 0, Math.PI / 2, 0));
  g.add(en(cil(0.13, 0.15, 0.08, m.galv, 32), 0, -0.04, 0));
  g.add(en(cil(0.045, 0.045, 0.32, m.galv, 20), 0, -0.24, 0));
  return g;
}

function transformador() {
  const m = mats(), g = new THREE.Group();
  const tanque = cil(0.55, 0.55, 1.3, m.pintura, 64);
  g.add(tanque);
  g.add(en(cil(0.56, 0.5, 0.08, m.pinturaOsc, 64), 0, -0.69, 0));
  g.add(en(cil(0.6, 0.6, 0.07, m.pintura, 64), 0, 0.68, 0));
  const tapa = malla(new THREE.SphereGeometry(0.58, 64, 24, 0, Math.PI * 2, 0, Math.PI * 0.18), m.pintura);
  tapa.scale.set(1, 0.55, 1);
  g.add(en(tapa, 0, 0.42, 0));
  for (const y of [-0.35, 0.3]) g.add(rot(en(malla(new THREE.TorusGeometry(0.555, 0.018, 12, 80), m.pinturaOsc), 0, y, 0), Math.PI / 2, 0, 0));
  const bt = aisladorPoste(m.porcelanaGris);
  bt.scale.setScalar(0.55);
  g.add(en(bt, 0.18, 0.86, 0.05));
  g.add(en(cil(0.035, 0.035, 0.14, m.laton, 16), 0.18, 1.45, 0.05));
  for (let i = 0; i < 3; i++) {
    const a = -0.55 + i * 0.55;
    const bb = new THREE.Group();
    bb.add(torno([[0, 0], [0.07, 0], [0.09, 0.04], [0.07, 0.07], [0.09, 0.11], [0.06, 0.15], [0.045, 0.18], [0, 0.18]], m.porcelanaGris, 32));
    bb.add(en(cil(0.022, 0.022, 0.12, m.laton, 12), 0, 0.22, 0));
    bb.add(en(caja(0.08, 0.03, 0.06, m.laton), 0, 0.28, 0));
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    bb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    bb.position.copy(dir.multiplyScalar(0.53)).setY(0.36);
    g.add(bb);
  }
  const placa = caja(0.26, 0.17, 0.012, m.placa);
  g.add(en(placa, -0.0, -0.12, 0.555));
  for (const y of [0.32, -0.42]) {
    const s = caja(0.16, 0.1, 0.32, m.galvOsc);
    g.add(en(s, 0, y, -0.66));
  }
  g.add(en(caja(0.12, 1.1, 0.04, m.galvOsc), 0, -0.05, -0.82));
  for (const x of [-0.42, 0.42]) {
    const o = malla(new THREE.TorusGeometry(0.06, 0.018, 10, 24), m.pinturaOsc);
    g.add(rot(en(o, x, 0.76, 0), 0, Math.PI / 2, 0));
  }
  return g;
}

function banco() {
  const m = mats(), g = new THREE.Group();
  g.add(en(caja(3.4, 0.12, 0.12, m.galv), 0, 0.95, -0.95));
  g.add(en(caja(3.4, 0.12, 0.12, m.galv), 0, -0.6, -0.95));
  g.add(en(cil(0.22, 0.24, 2.6, m.concreto, 32), 0, 0.1, -1.18));
  for (const x of [-1.15, 0, 1.15]) {
    const t = transformador();
    t.scale.setScalar(0.82);
    g.add(en(t, x, 0, 0));
  }
  return g;
}

function crucetaMetal(largo = 2.4) {
  const m = mats(), g = new THREE.Group();
  const s = new THREE.Shape();
  const a = 0.12, e = 0.016;
  s.moveTo(0, 0); s.lineTo(a, 0); s.lineTo(a, e); s.lineTo(e, e); s.lineTo(e, a); s.lineTo(0, a); s.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: largo, bevelEnabled: false });
  geo.translate(-a / 2, -a / 2, -largo / 2);
  const ang = malla(geo, m.galv);
  ang.rotation.y = Math.PI / 2;
  g.add(ang);
  for (const x of [-1.05, -0.55, 0.55, 1.05]) {
    g.add(en(cil(0.02, 0.02, 0.16, m.galvOsc, 12), x * largo / 2.4, 0.06, 0));
    g.add(en(tuerca(0.035, 0.03, m.galvOsc), x * largo / 2.4, 0.08, 0));
  }
  for (const sg of [-1, 1]) {
    const p = caja(0.04, 0.9, 0.012, m.galvOsc);
    p.rotation.z = sg * 0.62;
    g.add(en(p, sg * 0.3, -0.38, 0.05));
  }
  return g;
}

function crucetaMadera(largo = 2.4) {
  const m = mats(), g = new THREE.Group();
  const v = caja(largo, 0.14, 0.16, m.maderaClara);
  g.add(v);
  for (const x of [-1.05, -0.5, 0.5, 1.05]) {
    g.add(en(cil(0.018, 0.018, 0.13, m.galv, 12), x * largo / 2.4, 0.08, 0));
    g.add(en(arandela(0.02, 0.045, 0.012, m.galv), x * largo / 2.4, 0.055, 0));
  }
  for (const sg of [-1, 1]) {
    const p = caja(0.045, 0.85, 0.012, m.galv);
    p.rotation.z = sg * 0.6;
    g.add(en(p, sg * 0.28, -0.38, 0.07));
  }
  return g;
}

function soporte() {
  const m = mats(), g = new THREE.Group();
  g.add(caja(0.12, 1.4, 0.02, m.galv));
  for (const y of [0.5, -0.5]) {
    const brazo = caja(0.12, 0.02, 0.42, m.galv);
    g.add(en(brazo, 0, y, 0.2));
    const gancho = malla(new THREE.TorusGeometry(0.07, 0.016, 12, 24, Math.PI), m.galv);
    g.add(rot(en(gancho, 0, y + 0.07, 0.42), 0, Math.PI / 2, 0));
  }
  for (const y of [0.25, -0.25]) {
    const ab = malla(new THREE.TorusGeometry(0.17, 0.018, 12, 40, Math.PI), m.galvOsc);
    g.add(rot(en(ab, 0, y, -0.02), Math.PI / 2, 0, Math.PI / 2));
  }
  return g;
}

function poste(material, cruceta) {
  const m = mats(), g = new THREE.Group();
  const alto = 4.2;
  g.add(en(cil(0.14, 0.2, alto, material, 40), 0, -alto / 2 + 0.6, 0));
  if (material === m.concreto) {
    for (let i = 0; i < 6; i++) g.add(en(cil(0.012, 0.012, 0.02, m.negro, 8), 0, 0.3 - i * 0.55, 0.16 + i * 0.004));
  }
  g.add(en(cil(0.15, 0.14, 0.03, material, 40), 0, 0.61, 0));
  const c = cruceta === "madera" ? crucetaMadera() : crucetaMetal();
  g.add(en(c, 0, 0.25, 0.16));
  for (const x of [-1.05, 0, 1.05]) {
    const a = aisladorPoste(m.porcelana);
    a.scale.setScalar(0.42);
    g.add(en(a, x, x === 0 ? 0.66 : 0.4, x === 0 ? 0 : 0.16));
  }
  return g;
}

function grillete() {
  const m = mats(), g = new THREE.Group();
  const cur = new THREE.CurvePath();
  cur.add(new THREE.LineCurve3(new THREE.Vector3(-0.3, 0.6, 0), new THREE.Vector3(-0.3, -0.2, 0)));
  cur.add(new THREE.CubicBezierCurve3(new THREE.Vector3(-0.3, -0.2, 0), new THREE.Vector3(-0.3, -0.62, 0), new THREE.Vector3(0.3, -0.62, 0), new THREE.Vector3(0.3, -0.2, 0)));
  cur.add(new THREE.LineCurve3(new THREE.Vector3(0.3, -0.2, 0), new THREE.Vector3(0.3, 0.6, 0)));
  g.add(malla(new THREE.TubeGeometry(cur, 80, 0.075, 20, false), m.galv));
  for (const x of [-0.3, 0.3]) g.add(rot(en(malla(new THREE.TorusGeometry(0.1, 0.05, 14, 28), m.galv), x, 0.62, 0), 0, Math.PI / 2, 0));
  const pin = cil(0.05, 0.05, 0.9, m.galvOsc, 20);
  g.add(rot(en(pin, 0, 0.62, 0), 0, 0, Math.PI / 2));
  g.add(rot(en(cil(0.09, 0.09, 0.06, m.galvOsc, 6), -0.46, 0.62, 0), 0, 0, Math.PI / 2));
  g.add(rot(en(tuerca(0.085, 0.08, m.galvOsc), 0.45, 0.62, 0), 0, 0, Math.PI / 2));
  return g;
}

function grapa() {
  const m = mats(), g = new THREE.Group();
  const cuerpo = malla(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 48, 1, false, Math.PI / 2, Math.PI), m.alu);
  cuerpo.rotation.z = Math.PI / 2;
  g.add(cuerpo);
  for (const x of [-0.6, 0.6]) {
    const borde = malla(new THREE.TorusGeometry(0.22, 0.03, 10, 40, Math.PI), m.alu);
    g.add(rot(en(borde, x, 0, 0), 0, Math.PI / 2, Math.PI));
  }
  g.add(rot(en(cil(0.06, 0.06, 1.7, m.negro, 24), 0, 0, 0), 0, 0, Math.PI / 2));
  for (const x of [-0.28, 0.28]) {
    const u = malla(new THREE.TorusGeometry(0.2, 0.025, 12, 32, Math.PI), m.galv);
    g.add(rot(en(u, x, 0.02, 0), 0, Math.PI / 2, 0));
    for (const z of [-0.2, 0.2]) g.add(en(tuerca(0.045, 0.05, m.galv), x, -0.02, z));
  }
  g.add(en(caja(0.18, 0.36, 0.05, m.alu), 0, -0.36, 0));
  g.add(rot(en(cil(0.04, 0.04, 0.2, m.galvOsc, 16), 0, -0.48, 0), Math.PI / 2, 0, 0));
  return g;
}

function conector() {
  const m = mats(), g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.32, 0.22); s.quadraticCurveTo(-0.44, 0.22, -0.44, 0.1); s.lineTo(-0.44, -0.1); s.quadraticCurveTo(-0.44, -0.22, -0.32, -0.22);
  s.lineTo(0.32, -0.22); s.quadraticCurveTo(0.44, -0.22, 0.44, -0.1); s.lineTo(0.44, 0.1); s.quadraticCurveTo(0.44, 0.22, 0.32, 0.22);
  s.lineTo(0.3, 0.16); s.lineTo(0.36, 0.08); s.lineTo(0.36, -0.08); s.lineTo(0.3, -0.16); s.lineTo(-0.3, -0.16); s.lineTo(-0.36, -0.08); s.lineTo(-0.36, 0.08); s.lineTo(-0.3, 0.16); s.lineTo(-0.32, 0.22);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 });
  geo.translate(0, 0, -0.25);
  g.add(malla(geo, m.cobre));
  g.add(malla(new THREE.BoxGeometry(0.42, 0.18, 0.62), m.laton));
  for (const x of [-0.36, 0.36]) {
    const c = cil(0.07, 0.07, 1.8, m.alu, 18);
    g.add(rot(en(c, x, 0, 0), Math.PI / 2, 0, 0));
  }
  return g;
}

function pica() {
  const m = mats(), g = new THREE.Group();
  g.add(cil(0.045, 0.045, 2.6, m.cobre, 24));
  g.add(en(malla(new THREE.ConeGeometry(0.045, 0.14, 24), m.cobre), 0, -1.37, 0));
  g.children[1].rotation.x = Math.PI;
  const abraz = new THREE.Group();
  abraz.add(cil(0.09, 0.09, 0.16, m.laton, 24));
  abraz.add(rot(en(cil(0.03, 0.03, 0.22, m.laton, 12), 0.12, 0, 0), 0, 0, Math.PI / 2));
  abraz.add(rot(en(tuerca(0.05, 0.05, m.laton), 0.22, 0, 0), 0, 0, Math.PI / 2));
  g.add(en(abraz, 0, 1.1, 0));
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 1.1, 0.08), new THREE.Vector3(0.3, 1.3, 0.25), new THREE.Vector3(0.45, 1.7, 0.2)]);
  g.add(malla(new THREE.TubeGeometry(cable, 40, 0.03, 10, false), m.cobre));
  return g;
}

function aisladorSuspension() {
  const m = mats(), g = new THREE.Group();
  const p = [[0.05, 0]];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const y = 0.08 + i * 0.16;
    const r = i % 2 === 0 ? 0.3 : 0.22;
    p.push([0.05, y], [r, y + 0.04], [r * 0.96, y + 0.06], [0.05, y + 0.12]);
  }
  p.push([0.05, 0.08 + n * 0.16]);
  const nucleo = torno(p, m.silicon, 56);
  nucleo.position.y = -0.66;
  g.add(nucleo);
  g.add(en(cil(0.08, 0.08, 0.22, m.galv, 32), 0, -0.76, 0));
  g.add(en(cil(0.08, 0.08, 0.22, m.galv, 32), 0, 0.76, 0));
  const ojo = malla(new THREE.TorusGeometry(0.08, 0.03, 14, 30), m.galv);
  g.add(en(ojo, 0, 0.96, 0));
  const lengua = caja(0.05, 0.22, 0.14, m.galv);
  g.add(en(lengua, 0, -0.96, 0));
  g.add(rot(en(cil(0.025, 0.025, 0.12, m.galvOsc, 12), 0, -1.0, 0), 0, 0, Math.PI / 2));
  g.rotation.z = Math.PI / 2;
  const w = new THREE.Group();
  w.add(g);
  return w;
}

function aisladorCarrete() {
  const m = mats();
  const g = new THREE.Group();
  g.add(torno([[0.1, 0], [0.32, 0], [0.34, 0.03], [0.32, 0.08], [0.24, 0.14], [0.22, 0.3], [0.24, 0.46], [0.32, 0.52], [0.34, 0.57], [0.32, 0.6], [0.1, 0.6], [0.1, 0]], m.crema, 64));
  g.add(en(cil(0.06, 0.06, 0.9, m.galv, 20), 0, 0.3, 0));
  g.add(en(tuerca(0.1, 0.07, m.galv), 0, 0.68, 0));
  g.add(en(arandela(0.06, 0.14, 0.02, m.galvOsc), 0, 0.63, 0));
  g.position.y = -0.3;
  const w = new THREE.Group(); w.add(g); return w;
}

function cortacircuitos() {
  const m = mats(), g = new THREE.Group();
  const cuerpo = torno(aletas(0, 1.3, 6, 0.09, 0.2, 0.03), m.porcelanaGris, 56);
  cuerpo.position.y = -0.65;
  const ais = new THREE.Group(); ais.add(cuerpo);
  ais.rotation.z = 0.32;
  g.add(ais);
  g.add(en(caja(0.08, 0.42, 0.08, m.galv), -0.02, 0, -0.18));
  g.add(en(caja(0.08, 0.08, 0.4, m.galv), -0.02, -0.2, -0.36));
  const sup = new THREE.Group();
  sup.add(caja(0.3, 0.06, 0.14, m.laton));
  sup.add(en(caja(0.06, 0.18, 0.12, m.laton), 0.14, -0.08, 0.06));
  sup.position.set(-0.26, 0.74, 0.12);
  g.add(sup);
  const inf = new THREE.Group();
  inf.add(caja(0.3, 0.06, 0.14, m.laton));
  inf.add(en(malla(new THREE.TorusGeometry(0.06, 0.016, 10, 20), m.laton), 0.08, -0.06, 0.08));
  inf.position.set(0.24, -0.72, 0.12);
  g.add(inf);
  const tubo = new THREE.Group();
  tubo.add(cil(0.05, 0.05, 1.3, m.cafeTubo, 24));
  tubo.add(en(cil(0.065, 0.065, 0.14, m.laton, 24), 0, 0.65, 0));
  tubo.add(en(cil(0.065, 0.065, 0.16, m.laton, 24), 0, -0.64, 0));
  tubo.add(rot(en(malla(new THREE.TorusGeometry(0.05, 0.014, 10, 20), m.laton), 0.07, 0.62, 0), 0, Math.PI / 2, 0));
  tubo.rotation.z = 0.32;
  tubo.position.set(0, 0, 0.26);
  g.add(tubo);
  return g;
}

function fusible() {
  const m = mats(), g = new THREE.Group();
  const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0.05, 0.1, 0.05), new THREE.Vector3(-0.15, -0.5, 0.1), new THREE.Vector3(0.25, -1.0, 0.2), new THREE.Vector3(0.6, -1.15, 0.1)]);
  g.add(malla(new THREE.TubeGeometry(cur, 80, 0.025, 10, false), m.galv));
  g.add(en(cil(0.06, 0.06, 0.34, m.negro, 24), 0, 0.42, 0));
  g.add(en(cil(0.2, 0.2, 0.05, m.laton, 40), 0, 0.62, 0));
  g.add(en(cil(0.07, 0.07, 0.08, m.laton, 24), 0, 0.68, 0));
  return g;
}

function crucetaSola(tipo) { return tipo === "madera" ? crucetaMadera() : crucetaMetal(); }

function envolver(o, rx = 0, ry = 0, rz = 0) { const w = new THREE.Group(); o.rotation.set(rx, ry, rz); w.add(o); return w; }

function posteReal(material) {
  const g = new THREE.Group();
  g.add(en(cil(0.11, 0.16, 6.2, material, 40), 0, 3.0, 0));
  const arriba = pz("connection_large_01", 5.75);
  if (arriba) g.add(arriba);
  const t = pz("transformer_01", 4.0);
  if (t) g.add(t);
  for (const y of [3.7, 4.3]) { const r = pz("ring_large", y); if (r) g.add(r); }
  const c = pz("cap", 6.1);
  if (c) g.add(c);
  return g;
}

function bancoReal() {
  const g = new THREE.Group();
  g.add(en(cil(0.11, 0.13, 1.9, mats().concreto, 40), 0, 2.05, -0.2));
  const s1 = pz("support_large_01", 2.5), s2 = pz("support_large_02", 1.7);
  if (s1) { s1.scale.set(1.5, 1, 1); g.add(s1); }
  for (const x of [-0.62, 0, 0.62]) { const t = pz("transformer_01"); if (t) { t.position.set(x, 1.95, 0.18); g.add(t); } }
  return g;
}

function matsNuevos() {
  const m = mats();
  if (m.nuevos) return m;
  m.azulMotor = new THREE.MeshPhysicalMaterial({ color: 0x2c5b8c, metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  m.acero = new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 1, roughness: 0.18 });
  m.vidrio = new THREE.MeshPhysicalMaterial({ map: celdas(), color: 0xffffff, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.led = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff1cc, emissiveIntensity: 1.6, roughness: 0.3 });
  m.blanco = new THREE.MeshPhysicalMaterial({ color: 0xeef1f4, metalness: 0.1, roughness: 0.35, clearcoat: 0.6 });
  m.amarillo = new THREE.MeshPhysicalMaterial({ color: 0xe0a92a, metalness: 0.2, roughness: 0.4, clearcoat: 0.6 });
  m.pantalla = new THREE.MeshStandardMaterial({ color: 0x0d1a26, emissive: 0x2f7fb8, emissiveIntensity: 0.6, roughness: 0.2 });
  m.rojo = new THREE.MeshStandardMaterial({ color: 0xb8312f, roughness: 0.45 });
  m.nuevos = true;
  return m;
}

function celdas() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 832;
  const x = c.getContext("2d");
  x.fillStyle = "#c9d1da";
  x.fillRect(0, 0, c.width, c.height);
  const col = 6, fil = 10, mg = 10, w = (c.width - mg * (col + 1)) / col, h = (c.height - mg * (fil + 1)) / fil;
  for (let i = 0; i < col; i++) for (let j = 0; j < fil; j++) {
    const px = mg + i * (w + mg), py = mg + j * (h + mg);
    const g = x.createLinearGradient(px, py, px + w, py + h);
    g.addColorStop(0, "#0f2a52"); g.addColorStop(1, "#081a36");
    x.fillStyle = g; x.fillRect(px, py, w, h);
    x.fillStyle = "rgba(210,220,232,0.55)";
    for (let k = 1; k <= 3; k++) x.fillRect(px + (w * k) / 4 - 1, py, 2, h);
    x.fillStyle = "rgba(210,220,232,0.25)";
    for (let k = 1; k < 8; k++) x.fillRect(px, py + (h * k) / 8, w, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function motor() {
  const m = matsNuevos(), g = new THREE.Group();
  const cuerpo = new THREE.Group();
  cuerpo.add(torno(aletas(-0.55, 1.1, 14, 0.42, 0.5, 0.03), m.azulMotor, 64));
  cuerpo.add(en(cil(0.47, 0.44, 0.12, m.azulMotor, 64), 0, 0.61, 0));
  cuerpo.add(en(cil(0.44, 0.47, 0.12, m.azulMotor, 64), 0, -0.61, 0));
  const tapa = torno([[0, 0], [0.44, 0], [0.45, 0.06], [0.43, 0.3], [0.3, 0.38], [0, 0.4]], m.pinturaOsc, 64);
  cuerpo.add(en(tapa, 0, -0.98, 0));
  tapa.rotation.x = Math.PI;
  for (let i = 0; i < 18; i++) { const r = caja(0.012, 0.3, 0.06, m.negro); r.position.set(Math.cos((i / 18) * Math.PI * 2) * 0.43, -0.82, Math.sin((i / 18) * Math.PI * 2) * 0.43); r.rotation.y = -(i / 18) * Math.PI * 2; cuerpo.add(r); }
  cuerpo.add(en(cil(0.09, 0.09, 0.06, m.acero, 32), 0, 0.7, 0));
  cuerpo.add(en(cil(0.06, 0.06, 0.42, m.acero, 32), 0, 0.93, 0));
  cuerpo.add(en(caja(0.02, 0.3, 0.025, m.negro), 0.06, 0.98, 0));
  rot(cuerpo, 0, 0, -Math.PI / 2);
  g.add(cuerpo);
  const caj = new THREE.Group();
  caj.add(caja(0.36, 0.2, 0.34, m.azulMotor));
  caj.add(en(caja(0.38, 0.03, 0.36, m.azulMotor), 0, 0.115, 0));
  for (const [x, z] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) caj.add(en(cil(0.015, 0.015, 0.02, m.acero, 12), x, 0.14, z));
  caj.add(en(rot(cil(0.05, 0.05, 0.1, m.negro, 24), 0, 0, Math.PI / 2), 0.22, 0, 0));
  g.add(en(caj, 0.05, 0.56, 0));
  g.add(en(caja(0.26, 0.012, 0.16, m.placa), -0.25, 0.47, 0.25));
  for (const x of [-0.3, 0.3]) {
    const pata = new THREE.Group();
    pata.add(en(caja(0.12, 0.3, 0.7, m.azulMotor), 0, -0.4, 0));
    pata.add(en(caja(0.2, 0.05, 0.9, m.azulMotor), 0, -0.57, 0));
    for (const z of [-0.36, 0.36]) pata.add(en(cil(0.035, 0.035, 0.06, m.acero, 6), 0, -0.53, z));
    g.add(en(pata, x, 0, 0));
  }
  g.add(rot(en(malla(new THREE.TorusGeometry(0.07, 0.018, 12, 28), m.acero), 0, 0.6, 0), 0, Math.PI / 2, 0));
  return g;
}

function estator() {
  const m = matsNuevos(), g = new THREE.Group();
  const ext = 0.8, int = 0.5, largo = 0.7;
  const forma = new THREE.Shape(); forma.absarc(0, 0, ext, 0, Math.PI * 2, false);
  const hueco = new THREE.Path(); hueco.absarc(0, 0, int, 0, Math.PI * 2, true); forma.holes.push(hueco);
  const nucleo = malla(new THREE.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false, curveSegments: 72 }), m.galvOsc);
  nucleo.position.z = -largo / 2;
  g.add(nucleo);
  for (let k = 0; k < 9; k++) g.add(en(malla(new THREE.TorusGeometry((ext + int) / 2 + 0.16, 0.012, 8, 96), m.galv), 0, 0, -largo / 2 + (k * largo) / 8));
  const n = 24;
  for (const lado of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = malla(new THREE.TorusGeometry(0.11, 0.045, 10, 20, Math.PI), m.cobre);
      b.position.set(Math.cos(a) * (int + 0.08), Math.sin(a) * (int + 0.08), lado * (largo / 2));
      b.rotation.set(0, lado > 0 ? 0 : Math.PI, a + Math.PI / 2);
      g.add(b);
    }
    g.add(en(malla(new THREE.TorusGeometry(int + 0.1, 0.06, 16, 96), m.cobre), 0, 0, lado * (largo / 2 + 0.06)));
  }
  for (let i = 0; i < 3; i++) { const c = cil(0.022, 0.022, 0.5, [m.rojo, m.negro, m.amarillo][i], 12); c.position.set(0.55 + i * 0.07, 0.62, 0.55); c.rotation.x = Math.PI / 2.6; g.add(c); }
  return rot(g, 0.35, -0.6, 0);
}

function panelSolar() {
  const m = matsNuevos(), g = new THREE.Group();
  const p = new THREE.Group();
  p.add(caja(1.0, 0.035, 1.64, m.vidrio));
  p.add(en(caja(1.06, 0.07, 0.04, m.alu), 0, -0.01, 0.84));
  p.add(en(caja(1.06, 0.07, 0.04, m.alu), 0, -0.01, -0.84));
  p.add(en(caja(0.04, 0.07, 1.72, m.alu), 0.52, -0.01, 0));
  p.add(en(caja(0.04, 0.07, 1.72, m.alu), -0.52, -0.01, 0));
  p.add(en(caja(0.16, 0.04, 0.12, m.negro), 0, -0.06, -0.55));
  rot(p, 0.5, 0, 0);
  g.add(en(p, 0, 0.55, 0));
  for (const x of [-0.4, 0.4]) {
    g.add(en(caja(0.05, 0.05, 1.6, m.alu), x, -0.3, 0));
    g.add(en(caja(0.045, 0.46, 0.045, m.alu), x, -0.07, 0.62));
    g.add(en(caja(0.045, 1.12, 0.045, m.alu), x, 0.26, -0.62));
    g.add(en(rot(caja(0.035, 1.7, 0.035, m.alu), -0.82, 0, 0), x, 0.28, 0));
  }
  return rot(g, 0, 0.6, 0);
}

function lamparaSolar() {
  const m = matsNuevos(), g = new THREE.Group();
  g.add(en(cil(0.05, 0.07, 2.2, m.galv, 32), 0, -0.3, 0));
  const brazo = cil(0.03, 0.03, 0.85, m.galv, 24);
  g.add(en(rot(brazo, 0, 0, -1.25), 0.4, 0.7, 0));
  const cab = new THREE.Group();
  const carcasa = malla(new THREE.SphereGeometry(0.5, 48, 16), m.blanco);
  carcasa.scale.set(0.9, 0.16, 0.42);
  cab.add(carcasa);
  const led = caja(0.55, 0.02, 0.26, m.led);
  cab.add(en(led, 0.05, -0.06, 0));
  g.add(en(rot(cab, 0, 0, 0.12), 1.05, 0.86, 0));
  const pan = new THREE.Group();
  pan.add(caja(0.7, 0.03, 0.5, m.vidrio));
  pan.add(en(caja(0.74, 0.05, 0.03, m.alu), 0, -0.01, 0.26));
  pan.add(en(caja(0.74, 0.05, 0.03, m.alu), 0, -0.01, -0.26));
  g.add(en(rot(pan, 0, 0, 0.45), -0.12, 0.98, 0));
  g.add(en(caja(0.2, 0.3, 0.14, m.blanco), 0.0, 0.45, 0.1));
  return rot(g, 0, -0.5, 0);
}

function inversor() {
  const m = matsNuevos(), g = new THREE.Group();
  g.add(caja(0.9, 1.2, 0.3, m.blanco));
  g.add(en(caja(0.92, 0.05, 0.32, m.pinturaOsc), 0, 0.6, 0));
  g.add(en(caja(0.38, 0.22, 0.02, m.pantalla), 0, 0.25, 0.16));
  for (let i = 0; i < 3; i++) g.add(en(cil(0.025, 0.025, 0.02, [m.led, m.amarillo, m.rojo][i], 16), -0.12 + i * 0.12, 0.05, 0.16).rotateX(Math.PI / 2));
  for (let i = 0; i < 4; i++) g.add(en(cil(0.045, 0.045, 0.1, m.negro, 20), -0.27 + i * 0.18, -0.65, 0.02));
  for (let i = 0; i < 6; i++) g.add(en(caja(0.6, 0.012, 0.02, m.pinturaOsc), 0, -0.25 - i * 0.05, 0.155));
  return rot(g, 0, -0.45, 0);
}

function generador() {
  const m = matsNuevos(), g = new THREE.Group();
  g.add(en(caja(1.9, 1.0, 0.95, m.amarillo), 0, 0.1, 0));
  g.add(en(caja(2.0, 0.12, 1.0, m.negro), 0, -0.46, 0));
  g.add(en(caja(1.95, 0.05, 1.0, m.amarillo), 0, 0.62, 0));
  for (const x of [-0.55, 0.35]) {
    g.add(en(caja(0.7, 0.8, 0.01, m.amarillo), x, 0.1, 0.481));
    for (let i = 0; i < 8; i++) g.add(en(caja(0.55, 0.02, 0.01, m.pinturaOsc), x, -0.15 + i * 0.07, 0.49));
    g.add(en(caja(0.04, 0.12, 0.04, m.negro), x + 0.3, 0.1, 0.5));
  }
  g.add(en(caja(0.26, 0.2, 0.02, m.pantalla), 0.8, 0.35, 0.485));
  g.add(en(cil(0.06, 0.06, 0.25, m.galvOsc, 24), 0.7, 0.78, -0.2));
  for (let i = 0; i < 4; i++) g.add(en(caja(0.12, 0.06, 0.14, m.negro), -0.85 + (i % 2) * 1.7, -0.55, i < 2 ? 0.35 : -0.35));
  return rot(g, 0, -0.55, 0);
}

function filtro() {
  const m = matsNuevos(), g = new THREE.Group();
  g.add(torno([[0, 0], [0.32, 0], [0.36, 0.05], [0.36, 0.86], [0.33, 0.92], [0.12, 0.95], [0, 0.95]], m.azulMotor, 64));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const r = caja(0.03, 0.08, 0.05, m.azulMotor); r.position.set(Math.cos(a) * 0.37, 0.85, Math.sin(a) * 0.37); r.rotation.y = -a; g.add(r); }
  g.add(en(cil(0.34, 0.34, 0.05, m.acero, 64), 0, -0.02, 0));
  g.add(en(cil(0.28, 0.28, 0.03, m.negro, 64), 0, -0.05, 0));
  g.add(en(cil(0.09, 0.09, 0.06, m.acero, 32), 0, -0.07, 0));
  g.add(en(caja(0.3, 0.3, 0.005, m.placa), 0, 0.45, 0.355));
  return rot(g, Math.PI, 0.3, 0.35);
}

function bateria() {
  const m = matsNuevos(), g = new THREE.Group();
  g.add(caja(1.0, 0.7, 0.55, m.negro));
  g.add(en(caja(1.02, 0.08, 0.57, m.pinturaOsc), 0, 0.39, 0));
  g.add(en(cil(0.06, 0.07, 0.12, m.rojo, 24), 0.33, 0.48, 0));
  g.add(en(cil(0.06, 0.07, 0.12, m.galvOsc, 24), -0.33, 0.48, 0));
  g.add(en(caja(0.5, 0.18, 0.005, m.amarillo), 0, 0.08, 0.278));
  g.add(en(rot(malla(new THREE.TorusGeometry(0.22, 0.018, 10, 32, Math.PI), m.negro), 0, 0, 0), 0, 0.43, 0));
  return rot(g, 0.25, -0.55, 0);
}

class Helice extends THREE.Curve {
  constructor(r, alto, vueltas, fase = 0) { super(); this.r = r; this.alto = alto; this.vueltas = vueltas; this.fase = fase; }
  getPoint(t, out = new THREE.Vector3()) { const a = this.fase + t * this.vueltas * Math.PI * 2; return out.set(Math.cos(a) * this.r, -this.alto / 2 + t * this.alto, Math.sin(a) * this.r); }
}

function matsExtra() {
  const m = matsNuevos();
  if (m.extra) return m;
  m.galvDoble = m.galv.clone(); m.galvDoble.side = THREE.DoubleSide;
  m.aluDoble = m.alu.clone(); m.aluDoble.side = THREE.DoubleSide;
  m.azulAmpact = new THREE.MeshPhysicalMaterial({ color: 0x2f62b3, metalness: 0.2, roughness: 0.35, clearcoat: 0.7 });
  m.grisMotor = new THREE.MeshPhysicalMaterial({ color: 0x7d8a96, metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  m.fibra = new THREE.MeshPhysicalMaterial({ color: 0x6e4a2a, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 });
  m.estano = new THREE.MeshPhysicalMaterial({ color: 0xc4c8cc, metalness: 0.9, roughness: 0.3 });
  m.extra = true;
  return m;
}

function hexagono(r, h, rh, mat) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const hueco = new THREE.Path(); hueco.absarc(0, 0, rh, 0, Math.PI * 2, true); s.holes.push(hueco);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 40 });
  geo.translate(0, 0, -h / 2);
  return malla(geo, mat);
}

function tuercaGalv() {
  const m = matsExtra(), g = new THREE.Group();
  const hx = new THREE.Group();
  hx.add(hexagono(0.42, 0.34, 0.2, m.galv));
  const r = roscas(0.36, 0.19, m.galvOsc, 0.05); r.rotation.x = Math.PI / 2; hx.add(r);
  g.add(rot(en(hx, -0.42, -0.1, 0.25), 0.35, 0.45, 0));
  const ojo = new THREE.Group();
  const aro = malla(new THREE.TorusGeometry(0.34, 0.09, 24, 64), m.galv); aro.scale.set(1, 1.2, 1); ojo.add(en(aro, 0, 0.62, 0));
  ojo.add(en(cil(0.19, 0.22, 0.34, m.galv, 40), 0, 0.08, 0));
  ojo.add(en(torno([[0.22, 0], [0.3, 0.05], [0.3, 0.1], [0.13, 0.22]], m.galv, 48), 0, 0.2, 0));
  ojo.add(en(cil(0.11, 0.11, 0.36, m.galvOsc, 24), 0, 0.08, 0));
  g.add(rot(en(ojo, 0.5, -0.05, -0.2), 0, 0.5, -0.1));
  return g;
}

function arandelas() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(rot(en(arandela(0.13, 0.4, 0.06, m.galv), -0.62, -0.2, 0.25), 0.12, 0, 0.05));
  const pres = malla(new THREE.TubeGeometry(new Helice(0.22, 0.07, 0.93), 64, 0.05, 4, false), m.galvOsc);
  g.add(en(pres, 0.2, -0.2, 0.45));
  const s = new THREE.Shape();
  s.moveTo(-0.35, -0.35); s.lineTo(0.35, -0.35); s.lineTo(0.35, 0.35); s.lineTo(-0.35, 0.35); s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, 0.12, 0, Math.PI * 2, true); s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 32 });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.45 * p.getX(i) * p.getX(i));
  geo.computeVertexNormals();
  g.add(rot(en(malla(geo, m.galv), 0.35, 0.25, -0.35), -1.0, 0.35, 0));
  return g;
}

function alargadera() {
  const m = matsExtra(), g = new THREE.Group();
  const V = (x, y) => new THREE.Vector3(x, y, 0);
  const c = new THREE.CurvePath();
  c.add(new THREE.LineCurve3(V(-0.2, 0.62), V(-0.2, -0.62)));
  c.add(new THREE.CubicBezierCurve3(V(-0.2, -0.62), V(-0.2, -0.9), V(0.2, -0.9), V(0.2, -0.62)));
  c.add(new THREE.LineCurve3(V(0.2, -0.62), V(0.2, 0.62)));
  c.add(new THREE.CubicBezierCurve3(V(0.2, 0.62), V(0.2, 0.9), V(-0.2, 0.9), V(-0.2, 0.62)));
  g.add(malla(new THREE.TubeGeometry(c, 160, 0.075, 20, true), m.galv));
  g.add(rot(en(cil(0.05, 0.05, 0.62, m.galvOsc, 20), 0, 0.55, 0), 0, 0, Math.PI / 2));
  g.add(rot(en(cil(0.1, 0.1, 0.06, m.galvOsc, 6), -0.31, 0.55, 0), 0, 0, Math.PI / 2));
  g.add(rot(en(tuerca(0.09, 0.08, m.galvOsc), 0.3, 0.55, 0), 0, 0, Math.PI / 2));
  g.add(rot(en(cil(0.018, 0.018, 0.16, m.acero, 8), 0.38, 0.55, 0), Math.PI / 2, 0, 0));
  return rot(g, 0.15, 0.6, 0.25);
}

function grapaAmarre() {
  const m = matsExtra(), g = new THREE.Group();
  const cuerpo = malla(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 48, 1, true, Math.PI / 2, Math.PI), m.aluDoble);
  cuerpo.rotation.z = Math.PI / 2;
  g.add(cuerpo);
  g.add(en(caja(1.4, 0.08, 0.06, m.alu), 0, -0.22, 0));
  g.add(rot(en(malla(new THREE.TorusGeometry(0.2, 0.035, 12, 40, Math.PI), m.alu), -0.75, 0, 0), 0, Math.PI / 2, Math.PI));
  for (const x of [-0.45, 0, 0.45]) {
    g.add(rot(en(malla(new THREE.TorusGeometry(0.17, 0.025, 12, 32, Math.PI), m.galv), x, 0.03, 0), 0, Math.PI / 2, 0));
    g.add(en(caja(0.12, 0.05, 0.5, m.alu), x, -0.02, 0));
    for (const z of [-0.17, 0.17]) g.add(en(tuerca(0.045, 0.05, m.galv), x, 0.02, z));
  }
  g.add(en(caja(0.5, 0.06, 0.2, m.alu), 0.98, -0.02, 0));
  g.add(rot(en(malla(new THREE.TorusGeometry(0.11, 0.045, 14, 32), m.alu), 1.3, -0.02, 0), Math.PI / 2, 0, 0));
  g.add(rot(en(cil(0.065, 0.065, 2.1, m.galvOsc, 20), -0.75, -0.06, 0), 0, 0, Math.PI / 2));
  const salto = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, -0.06, 0), new THREE.Vector3(0.6, -0.08, 0.02), new THREE.Vector3(0.75, -0.2, 0.12), new THREE.Vector3(0.7, -0.62, 0.22), new THREE.Vector3(0.45, -0.95, 0.25)]);
  g.add(malla(new THREE.TubeGeometry(salto, 60, 0.062, 16, false), m.galvOsc));
  return rot(g, 0.25, -0.5, 0.15);
}

function retencion() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(en(cil(0.06, 0.06, 1.75, m.galvOsc, 20), 0, -0.8, 0));
  for (let i = 0; i < 6; i++) g.add(en(malla(new THREE.TubeGeometry(new Helice(0.085, 1.45, 2.6, (i / 6) * Math.PI * 2), 140, 0.022, 8, false), m.galv), 0, -0.7, 0));
  for (const lado of [-1, 1]) {
    const lazo = new THREE.CatmullRomCurve3([new THREE.Vector3(0.06 * lado, 0.02, 0), new THREE.Vector3(0.2 * lado, 0.35, 0), new THREE.Vector3(0.24 * lado, 0.7, 0), new THREE.Vector3(0.08 * lado, 0.95, 0), new THREE.Vector3(0, 0.98, 0)]);
    for (const dz of [-0.03, 0.03]) g.add(en(malla(new THREE.TubeGeometry(lazo, 60, 0.024, 8, false), m.galv), 0, 0, dz));
  }
  g.add(rot(en(malla(new THREE.TorusGeometry(0.1, 0.035, 12, 32), m.galv), 0, 1.02, 0), 0, Math.PI / 2, 0));
  g.add(en(cil(0.05, 0.05, 0.25, m.galvOsc, 20), 0, 1.2, 0));
  return rot(g, 0.1, 0.4, -0.35);
}

function cintaAcero() {
  const m = matsExtra(), g = new THREE.Group();
  const rollo = new THREE.Group();
  for (let i = 0; i < 8; i++) rollo.add(malla(new THREE.CylinderGeometry(0.34 + i * 0.035, 0.34 + i * 0.035, 0.18, 72, 1, true), m.galvDoble));
  rollo.add(en(caja(1.1, 0.18, 0.012, m.galv), 0.55, 0, -0.6));
  g.add(rot(rollo, Math.PI / 2, 0, 0));
  const hebilla = new THREE.Group();
  hebilla.add(caja(0.26, 0.05, 0.24, m.acero));
  hebilla.add(en(caja(0.26, 0.12, 0.04, m.acero), 0, 0.06, -0.1));
  hebilla.add(en(caja(0.26, 0.04, 0.12, m.acero), 0, 0.11, -0.05));
  g.add(rot(en(hebilla, 0.55, -0.48, 0.55), 0, 0.5, 0));
  return rot(g, 0.3, -0.4, 0);
}

function grapaTierra() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(en(cil(0.07, 0.07, 1.3, m.cobre, 28), 0, -0.1, 0));
  g.add(en(malla(new THREE.ConeGeometry(0.07, 0.16, 28), m.cobre), 0, -0.83, 0).rotateX(Math.PI));
  g.add(en(cil(0.16, 0.16, 0.34, m.laton, 36), 0, 0.3, 0));
  g.add(en(caja(0.3, 0.3, 0.24, m.laton), 0.2, 0.3, 0));
  g.add(rot(en(cil(0.05, 0.05, 0.16, m.laton, 6), 0.2, 0.52, 0), 0, 0, 0));
  g.add(rot(en(malla(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 24, 1, false, 0, Math.PI), m.laton), 0.34, 0.3, 0), Math.PI / 2, 0, 0));
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0.33, 0.3, -0.7), new THREE.Vector3(0.33, 0.3, 0), new THREE.Vector3(0.36, 0.42, 0.35), new THREE.Vector3(0.5, 0.95, 0.5)]);
  g.add(malla(new THREE.TubeGeometry(cable, 60, 0.04, 12, false), m.cobre));
  return rot(g, 0.1, -0.6, 0.15);
}

function triplex() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(cil(0.07, 0.07, 2.3, m.alu, 24));
  for (const f of [0, Math.PI]) {
    const h = new Helice(0.16, 2.2, 1.4, f);
    g.add(malla(new THREE.TubeGeometry(h, 200, 0.09, 20, false), m.negro));
    const p = h.getPoint(1);
    g.add(en(cil(0.055, 0.055, 0.16, m.alu, 16), p.x, p.y + 0.06, p.z));
  }
  return rot(g, 0.2, 0, -0.95);
}

function conectorEstribo() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(rot(en(cil(0.07, 0.07, 1.8, m.galvOsc, 20), 0, 0.42, 0), Math.PI / 2, 0, 0));
  g.add(rot(en(malla(new THREE.TorusGeometry(0.11, 0.05, 14, 32, Math.PI), m.laton), 0, 0.42, 0), 0, 0, 0));
  g.add(en(caja(0.12, 0.82, 0.2, m.laton), -0.13, 0.02, 0));
  g.add(en(caja(0.38, 0.12, 0.2, m.laton), 0.02, -0.4, 0));
  g.add(en(cil(0.045, 0.045, 0.9, m.acero, 20), 0.1, -0.1, 0));
  const r = roscas(0.6, 0.048, m.acero, 0.035); r.position.set(0.1, -0.2, 0); g.add(r);
  g.add(en(cil(0.09, 0.09, 0.05, m.acero, 32), 0.1, 0.34, 0));
  g.add(en(malla(new THREE.TorusGeometry(0.14, 0.035, 14, 36), m.acero), 0.1, -0.75, 0));
  return rot(g, 0.15, -0.55, 0);
}

function cargaAmpact() {
  const m = matsExtra(), g = new THREE.Group();
  const bala = mat => {
    const b = new THREE.Group();
    b.add(torno([[0, 0], [0.12, 0], [0.12, 0.5], [0.105, 0.56], [0.06, 0.6], [0, 0.6]], m.laton, 48));
    b.add(en(cil(0.13, 0.13, 0.1, mat, 48), 0, 0.02, 0));
    b.add(en(cil(0.124, 0.124, 0.06, mat, 48), 0, 0.42, 0));
    b.add(en(cil(0.04, 0.04, 0.012, m.acero, 24), 0, -0.035, 0));
    return b;
  };
  g.add(rot(en(bala(m.azulAmpact), -0.25, 0, 0.1), 0, 0, -1.25));
  g.add(rot(en(bala(m.rojo), 0.25, 0.05, -0.2), 0.2, 0.6, -1.1));
  return g;
}

function terminal() {
  const m = matsExtra(), g = new THREE.Group();
  const uno = (mat, conAisl) => {
    const t = new THREE.Group();
    t.add(en(cil(0.15, 0.15, 0.7, mat, 40), 0, 0.35, 0));
    t.add(en(torno([[0.15, 0], [0.12, 0.08], [0.07, 0.14], [0.05, 0.16]], mat, 40), 0, 0.7, 0));
    const s = new THREE.Shape();
    const w = 0.2, l = 0.55, rr = 0.2;
    s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, l - rr); s.absarc(0, l - rr, w, 0, Math.PI, false); s.lineTo(-w, 0);
    const h = new THREE.Path(); h.absarc(0, l - rr, 0.075, 0, Math.PI * 2, true); s.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 32 });
    geo.translate(0, 0, -0.035);
    t.add(en(malla(geo, mat), 0, 0.8, 0));
    for (let i = 0; i < 2; i++) t.add(en(cil(0.158, 0.158, 0.04, m.galvOsc, 40), 0, 0.2 + i * 0.25, 0));
    if (conAisl) { t.add(en(cil(0.11, 0.11, 0.5, m.galvOsc, 24), 0, -0.2, 0)); t.add(en(cil(0.13, 0.13, 0.4, m.negro, 24), 0, -0.6, 0)); }
    return t;
  };
  g.add(rot(en(uno(m.estano, true), -0.3, 0, 0), 0, 0.2, 0.25));
  g.add(rot(en(uno(m.cobre, false), 0.4, -0.15, -0.2), 0, -0.4, -0.2));
  return g;
}

function conductorTierra() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(malla(new THREE.TubeGeometry(new Helice(0.55, 0.42, 6), 600, 0.035, 10, false), m.cobre));
  const fin = new Helice(0.55, 0.42, 6).getPoint(1);
  const sale = new THREE.CatmullRomCurve3([fin, new THREE.Vector3(fin.x + 0.1, fin.y + 0.15, fin.z + 0.3), new THREE.Vector3(fin.x + 0.45, fin.y + 0.4, fin.z + 0.6)]);
  g.add(malla(new THREE.TubeGeometry(sale, 40, 0.035, 10, false), m.cobre));
  return rot(g, 0.55, 0, 0.1);
}

function tuboPortafusible() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(cil(0.1, 0.1, 1.6, m.fibra, 36));
  g.add(en(cil(0.13, 0.13, 0.2, m.laton, 40), 0, 0.85, 0));
  g.add(en(cil(0.09, 0.1, 0.08, m.laton, 32), 0, 0.98, 0));
  g.add(en(malla(new THREE.TorusGeometry(0.12, 0.03, 12, 32), m.laton), 0, 1.15, 0));
  g.add(en(cil(0.135, 0.135, 0.24, m.laton, 40), 0, -0.82, 0));
  g.add(rot(en(cil(0.045, 0.045, 0.5, m.laton, 20), 0, -0.82, 0), 0, 0, Math.PI / 2));
  g.add(en(caja(0.1, 0.22, 0.16, m.laton), 0.17, -0.98, 0));
  const cola = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.94, 0), new THREE.Vector3(0.02, -1.15, 0.03), new THREE.Vector3(0.12, -1.3, 0.08)]);
  g.add(malla(new THREE.TubeGeometry(cola, 30, 0.022, 8, false), m.galv));
  return rot(g, 0, 0.3, -0.4);
}

function modulo() {
  const m = matsNuevos(), p = new THREE.Group();
  p.add(caja(1.0, 0.035, 1.64, m.vidrio));
  p.add(en(caja(1.06, 0.07, 0.04, m.alu), 0, -0.01, 0.84));
  p.add(en(caja(1.06, 0.07, 0.04, m.alu), 0, -0.01, -0.84));
  p.add(en(caja(0.04, 0.07, 1.72, m.alu), 0.52, -0.01, 0));
  p.add(en(caja(0.04, 0.07, 1.72, m.alu), -0.52, -0.01, 0));
  return p;
}

function sistemaSolar() {
  const m = matsExtra(), g = new THREE.Group();
  const arreglo = new THREE.Group();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) arreglo.add(en(modulo(), (i - 1) * 1.1, 0, (j - 0.5) * 1.72));
  for (const z of [-1.3, 0, 1.3]) arreglo.add(en(caja(3.4, 0.05, 0.05, m.alu), 0, -0.06, z));
  rot(arreglo, 0.42, 0, 0);
  g.add(en(arreglo, 0, 1.0, 0));
  for (const x of [-1.4, 0, 1.4]) {
    g.add(en(caja(0.06, 0.55, 0.06, m.alu), x, 0.3, 1.25));
    g.add(en(caja(0.06, 1.75, 0.06, m.alu), x, 0.9, -1.25));
    g.add(en(rot(caja(0.05, 2.7, 0.05, m.alu), 0.85, 0, 0), x, 0.85, 0));
  }
  const inv = inversor();
  inv.scale.setScalar(0.75);
  g.add(en(inv, 2.35, 0.55, -0.5));
  g.add(en(caja(0.08, 1.1, 0.08, m.galvOsc), 2.35, 0.3, -0.68));
  const tubo = new THREE.CatmullRomCurve3([new THREE.Vector3(1.7, 0.6, -1.0), new THREE.Vector3(2.0, 0.3, -0.9), new THREE.Vector3(2.3, 0.1, -0.6)]);
  g.add(malla(new THREE.TubeGeometry(tubo, 30, 0.035, 10, false), m.negro));
  return rot(g, 0, 0.55, 0);
}

function lamparaCalle() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(caja(1.5, 0.12, 0.56, m.pinturaOsc));
  g.add(en(caja(1.4, 0.03, 0.5, m.vidrio), 0, 0.075, 0));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(en(caja(0.26, 0.02, 0.15, m.led), -0.35 + i * 0.32, -0.07, -0.09 + j * 0.18));
  g.add(en(cil(0.04, 0.05, 0.03, m.negro, 20), 0.6, 0.1, 0.2));
  g.add(rot(en(cil(0.06, 0.06, 0.6, m.galv, 24), -1.0, 0, 0), 0, 0, Math.PI / 2));
  const abraz = new THREE.Group();
  abraz.add(cil(0.12, 0.12, 0.26, m.galv, 32));
  for (const y of [-0.08, 0.08]) abraz.add(en(malla(new THREE.TorusGeometry(0.13, 0.02, 10, 32), m.galvOsc), 0, y, 0).rotateX(Math.PI / 2));
  g.add(en(abraz, -1.35, 0, 0));
  g.add(en(cil(0.09, 0.09, 0.9, m.galv, 28), -1.35, -0.2, 0));
  return rot(g, 0.25, -0.5, 0.08);
}

function motorMono() {
  const m = matsExtra(), g = motor();
  g.traverse(o => { if (o.isMesh && o.material === m.azulMotor) o.material = m.grisMotor; });
  const cap = new THREE.Group();
  cap.add(rot(cil(0.13, 0.13, 0.46, m.grisMotor, 40), 0, 0, Math.PI / 2));
  for (const x of [-0.23, 0.23]) cap.add(rot(en(malla(new THREE.SphereGeometry(0.13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.grisMotor), x, 0, 0), 0, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  g.add(en(cap, -0.3, 0.52, 0.12));
  return g;
}

function cajaEmtecsa() {
  const m = matsExtra(), g = new THREE.Group();
  const azul = new THREE.MeshPhysicalMaterial({ color: 0x102440, metalness: 0.2, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  g.add(caja(1.2, 0.9, 0.9, azul));
  g.add(en(caja(1.22, 0.08, 0.92, m.laton), 0, 0.2, 0));
  g.add(en(caja(1.24, 0.06, 0.94, azul), 0, 0.48, 0));
  for (const x of [-0.62, 0.62]) for (const z of [-0.46, 0.46]) g.add(en(caja(0.05, 0.92, 0.05, m.laton), x, 0, z));
  g.add(en(caja(0.36, 0.2, 0.01, m.laton), 0, -0.12, 0.456));
  return rot(g, 0.2, -0.55, 0);
}

function avr() {
  const m = matsExtra(), g = new THREE.Group();
  g.add(caja(0.95, 0.24, 0.72, m.negro));
  for (let i = 0; i < 9; i++) g.add(en(caja(0.88, 0.2, 0.022, m.alu), 0, 0.22, -0.32 + i * 0.08));
  g.add(en(caja(0.9, 0.04, 0.7, m.alu), 0, 0.12, 0));
  g.add(en(caja(0.8, 0.1, 0.14, m.pinturaOsc), 0, -0.02, 0.43));
  for (let i = 0; i < 7; i++) {
    g.add(en(cil(0.03, 0.03, 0.04, m.acero, 16), -0.33 + i * 0.11, 0.05, 0.43));
    g.add(en(caja(0.012, 0.012, 0.05, m.negro), -0.33 + i * 0.11, 0.075, 0.43));
  }
  for (let i = 0; i < 3; i++) g.add(rot(en(cil(0.045, 0.045, 0.05, m.azulAmpact, 20), 0.49, -0.02, -0.2 + i * 0.16), 0, 0, Math.PI / 2));
  g.add(en(caja(0.3, 0.005, 0.18, m.placa), -0.25, -0.122, 0.15));
  return rot(g, 0.35, -0.55, 0);
}

const FAB = {
  "transformador": () => { const t = pz("transformer_01"); return t ? envolver(t) : transformador(); },
  "banco": () => (PZ ? bancoReal() : banco()),
  "poste-concreto": () => (PZ ? posteReal(mats().concreto) : poste(mats().concreto, "metal")),
  "poste-madera": () => (PZ ? pz("preset") : poste(mats().madera, "madera")),
  "cruceta-metal": () => { const r = pz("support_large_01"); return r ? envolver(r, 0.35, -0.5, 0) : envolver(crucetaSola("metal"), 0.5, -0.42, 0.18); },
  "cruceta-madera": () => envolver(crucetaSola("madera"), 0.5, -0.42, 0.18),
  "soporte": soporte,
  "perno": () => envolver(perno(1.6, 0.07, false), 0, 0, -0.9),
  "tornillo-ojo": () => envolver(perno(1.5, 0.07, true), 0, 0, -0.85),
  "grillete": grillete,
  "grapa": grapa,
  "conector": conector,
  "pica": () => envolver(pica(), 0, 0, -0.45),
  "aislador-poste": () => { const a = aisladorPoste(); a.position.y = -0.4; const w = new THREE.Group(); w.add(a); return w; },
  "aislador-suspension": () => { const r = pz("insulator_02"); return r ? envolver(r, 0, -0.9, 0) : aisladorSuspension(); },
  "aislador-carrete": aisladorCarrete,
  "cortacircuitos": () => { const r = pz("fuse_01"); return r ? envolver(r, 0, -0.6, 0) : cortacircuitos(); },
  "fusible": fusible,
  "motor": motor,
  "estator": estator,
  "panel-solar": panelSolar,
  "lampara-solar": lamparaSolar,
  "inversor": inversor,
  "generador": generador,
  "filtro": filtro,
  "bateria": bateria,
  "tuerca": tuercaGalv,
  "arandela": arandelas,
  "alargadera": alargadera,
  "grapa-amarre": grapaAmarre,
  "retencion": retencion,
  "cinta": cintaAcero,
  "grapa-tierra": grapaTierra,
  "triplex": triplex,
  "conector-estribo": conectorEstribo,
  "ampact": cargaAmpact,
  "terminal": terminal,
  "conductor-tierra": conductorTierra,
  "tubo-portafusible": tuboPortafusible,
  "sistema-solar": sistemaSolar,
  "lampara-calle": lamparaCalle,
  "motor-monofasico": motorMono,
  "avr": avr,
  "caja": cajaEmtecsa
};

function partesDe(raiz) {
  let n = raiz;
  while (n.children.length === 1 && n.children[0].children.length) n = n.children[0];
  return n.children.length >= 3 ? n : null;
}

export function crearModelo(tipo, tam = 2.2) {
  mats();
  const crudo = (FAB[tipo] || transformador)();
  crudo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const caja3 = new THREE.Box3().setFromObject(crudo);
  const c = caja3.getCenter(new THREE.Vector3());
  const s = caja3.getSize(new THREE.Vector3());
  crudo.position.sub(c);
  const g = new THREE.Group();
  g.add(crudo);
  g.scale.setScalar(tam / Math.max(s.x, s.y, s.z));
  g.updateMatrixWorld(true);
  const padre = partesDe(crudo);
  if (padre) {
    const cajaP = new THREE.Box3().setFromObject(padre);
    const escala = padre.getWorldScale(new THREE.Vector3()).x;
    const centro = padre.worldToLocal(cajaP.getCenter(new THREE.Vector3()));
    const largo = cajaP.getSize(new THREE.Vector3()).length() / escala;
    g.userData.partes = padre.children.map(o => {
      const cp = padre.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      const dir = cp.sub(centro);
      if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
      return { o, base: o.position.clone(), dir: dir.normalize().multiplyScalar(largo * 0.18) };
    });
  }
  return g;
}

export function piezas() {
  return { mats: matsNuevos(), transformador, aisladorPoste, crucetaMetal, cortacircuitos, cil, caja, en, rot };
}
