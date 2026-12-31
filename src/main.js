import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc5d2);
scene.fog = new THREE.FogExp2(0xa7c2bd, 0.0019);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 1200);
camera.position.set(0, 4.2, 205);
const renderer = new THREE.WebGLRenderer({ antialias: innerWidth > 700, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.35 : 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdff3ff, 0x65765c, 1.75);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6c4, 2.25);
sun.position.set(-90, 150, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(innerWidth < 700 ? 1024 : 2048, innerWidth < 700 ? 1024 : 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
sun.shadow.bias = -0.00025;
scene.add(sun);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 3.5;
controls.maxDistance = 72;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 1.5, 165);

const loader = new GLTFLoader();
const cache = new Map();
const root = new THREE.Group();
scene.add(root);
let activeMap = null;
let loadingCount = 0;
const ASSET = {
  shophouse: './assets/map/city/shophouse.glb',
  minimarket: './assets/map/city/minimarket.glb',
  apartment: './assets/map/city/apartment_block.glb',
  coffee: './assets/map/city/coffee_shop.glb',
  cluster: './assets/map/city/cluster_house.glb',
  countryRoad: './assets/map/rural/country_road.glb',
  paddy: './assets/map/rural/paddy_field.glb',
  bamboo: './assets/map/rural/bamboo_clump.glb',
  rainTree: './assets/map/rural/rain_tree.glb',
  kampung: './assets/map/rural/kampung_house.glb',
  banana: './assets/map/rural/banana_plant.glb',
  angkot: './assets/map/city/angkot.glb',
  cityBus: './assets/map/city/city_bus.glb',
  trafficLight: './assets/map/city/traffic_light.glb',
  utilityPole: './assets/map/city/utility_pole.glb',
  baksoCart: './assets/map/city/bakso_cart.glb',
  pickup: './assets/map/rural/pickup_truck.glb',
  warung: './assets/map/rural/warung.glb',
  marketUmbrella: './assets/map/rural/market_umbrella.glb'
};

function loadAsset(key) {
  if (cache.has(key)) return cache.get(key);
  const promise = new Promise((resolve) => {
    loader.load(ASSET[key], (gltf) => {
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material.side = THREE.FrontSide;
            if ('envMapIntensity' in o.material) o.material.envMapIntensity = 0.75;
          }
        }
      });
      resolve(gltf.scene);
    }, undefined, (err) => {
      console.warn('Asset tidak berhasil dimuat:', key, err);
      resolve(null);
    });
  });
  cache.set(key, promise);
  return promise;
}
function putAsset(parent, model, x, y, z, scale = 1, yaw = 0) {
  if (!model) return;
  const item = model.clone(true);
  item.position.set(x, y, z);
  item.scale.setScalar(scale);
  item.rotation.y = yaw;
  parent.add(item);
  return item;
}
function mat(color, roughness = 0.9, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function noiseTexture(base, fleck, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
  let seed = 41;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 9500; i++) {
    const v = Math.floor(rand() * 100);
    ctx.globalAlpha = 0.06 + rand() * 0.18;
    ctx.fillStyle = fleck;
    const s = rand() * 2.1 + 0.35;
    ctx.fillRect(rand() * 256, rand() * 256, s, s);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}
const asphaltTex = noiseTexture('#343b3c', '#b7b8aa', 3, 44);
const vergeTex = noiseTexture('#6c875d', '#c3b77d', 24, 24);
const concreteTex = noiseTexture('#8e9189', '#e4e0d1', 2, 16);
const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xffffff, roughness: 0.96 });
const grassMat = new THREE.MeshStandardMaterial({ map: vergeTex, color: 0xffffff, roughness: 1 });
const concrete = new THREE.MeshStandardMaterial({ map: concreteTex, color: 0xffffff, roughness: 0.95 });
const whiteLine = mat(0xe5e2cf, 0.8);
const yellowLine = mat(0xe7bd54, 0.8);
const curbMat = mat(0x777d78);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x4d9298, roughness: 0.23, metalness: 0.12, transparent: true, opacity: 0.86 });
const darkMetal = mat(0x39474a, 0.55, 0.55);

function makeTerrain(parent, kind) {
  const size = 620, segments = 150;
  const positions = [], colors = [], indices = [];
  const cA = new THREE.Color(kind === 'rural' ? 0x6c9564 : 0x778d72);
  const cB = new THREE.Color(kind === 'rural' ? 0x9aad70 : 0x8e9a7c);
  const heightAt = (x, z) => {
    if (kind !== 'rural') return 0.06 * Math.sin(x * 0.035) * Math.cos(z * 0.025);
    const hills = 4.5 * Math.sin(x * 0.012 + z * 0.009) + 2.4 * Math.cos(z * 0.019 - x * 0.006);
    const farRidge = 13 * Math.exp(-Math.pow((Math.abs(x) - 185) / 62, 2));
    const valley = -2.5 * Math.exp(-Math.pow(x / 34, 2));
    return hills + farRidge + valley;
  };
  for (let iz = 0; iz <= segments; iz++) {
    const z = -size / 2 + size * iz / segments;
    for (let ix = 0; ix <= segments; ix++) {
      const x = -size / 2 + size * ix / segments;
      const h = heightAt(x, z);
      positions.push(x, h - 0.2, z);
      const n = 0.5 + 0.5 * Math.sin(x * 0.045) * Math.cos(z * 0.037);
      const c = cA.clone().lerp(cB, Math.max(0, Math.min(1, n * 0.35 + (kind === 'rural' ? h / 45 : 0))));
      colors.push(c.r, c.g, c.b);
      if (ix < segments && iz < segments) {
        const a = iz * (segments + 1) + ix, b = a + 1, d = a + segments + 1, c2 = d + 1;
        indices.push(a, d, b, b, d, c2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: vergeTex, vertexColors: true, roughness: 1 }));
  mesh.receiveShadow = true; parent.add(mesh);
  return heightAt;
}
function makeRibbon(parent, curve, width, material, offset = 0, lift = 0.1, segments = 260) {
  const verts = [], uvs = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    p.addScaledVector(side, offset);
    const l = p.clone().addScaledVector(side, width / 2);
    const r = p.clone().addScaledVector(side, -width / 2);
    verts.push(l.x, l.y + lift, l.z, r.x, r.y + lift, r.z);
    uvs.push(0, t * 40, 1, t * 40);
    if (i < segments) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function addRoad(parent, points, width, options = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.22);
  makeRibbon(parent, curve, width, asphalt, 0, 0.15, 420);
  makeRibbon(parent, curve, 0.16, whiteLine, width / 2 - 0.38, 0.19, 420);
  makeRibbon(parent, curve, 0.16, whiteLine, -width / 2 + 0.38, 0.19, 420);
  for (let d = 0; d < curve.getLength(); d += 13) {
    const t = d / curve.getLength(), p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 4.1), options.yellow ? yellowLine : whiteLine);
    dash.position.set(p.x, p.y + 0.21, p.z); dash.rotation.y = Math.atan2(tan.x, tan.z); parent.add(dash);
  }
  return curve;
}
function box(parent, x, y, z, sx, sy, sz, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinder(parent, x, y, z, r1, r2, h, material, segments = 9) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), material);
  mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function addLamp(parent, x, z, yaw = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g);
  cylinder(g, 0, 2.5, 0, 0.055, 0.09, 5, darkMetal);
  const arm = box(g, 0.62, 4.82, 0, 1.25, 0.08, 0.08, darkMetal);
  const shade = box(g, 1.15, 4.72, 0, 0.42, 0.13, 0.32, mat(0x293b3b));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe6aa }));
  bulb.position.set(1.13, 4.62, 0); g.add(bulb);
}
function addSign(parent, x, z, label, color = 0x276b58) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cylinder(g, 0, 1.25, 0, 0.045, 0.06, 2.5, darkMetal);
  box(g, 0, 2.1, 0, 2.2, 0.82, 0.12, mat(color));
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 180;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 256, 90);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 0.7), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  face.position.set(0, 2.1, 0.071); g.add(face);
}
function addMountain(parent, x, z, radius, height, seed) {
  const verts = [], colors = [], indices = [];
  const rings = 9, sides = 18;
  let s = seed;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, r = radius * (1 - v) * (0.88 + rand() * 0.22);
    const y = height * v;
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2;
      const jitter = 0.84 + rand() * 0.28;
      verts.push(x + Math.cos(a) * r * jitter, y + (j === rings ? 0 : (rand() - 0.5) * 1.5), z + Math.sin(a) * r * jitter);
      const col = new THREE.Color().setHSL(0.31 + rand() * 0.04, 0.19 + rand() * 0.13, 0.25 + v * 0.12);
      colors.push(col.r, col.g, col.b);
      if (j < rings && i < sides) {
        const a0 = j * (sides + 1) + i, b = a0 + sides + 1;
        indices.push(a0, b, a0 + 1, a0 + 1, b, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  mesh.castShadow = true; parent.add(mesh);
}
function addCity(parent, assets) {
  const heightAt = makeTerrain(parent, 'city');
  const route = addRoad(parent, [[0,0,190],[0,0,130],[5,0,70],[1,0,10],[-7,0,-50],[-4,0,-110],[5,0,-180]], 11, { yellow: false });
  for (const side of [-1, 1]) {
    makeRibbon(parent, route, 3.2, concrete, side * 7.2, 0.12, 420);
    makeRibbon(parent, route, 0.35, curbMat, side * 5.62, 0.17, 420);
    makeRibbon(parent, route, 1.8, grassMat, side * 10.0, 0.02, 420);
    for (let i = 0; i < 9; i++) {
      const z = 160 - i * 39;
      const x = side * (19 + (i % 3) * 5);
      const choices = [assets.shophouse, assets.cluster, assets.coffee, assets.minimarket];
      const model = choices[i % choices.length];
      putAsset(parent, model, x, heightAt(x, z), z, i % 3 === 0 ? 1.02 : 0.94, side > 0 ? -Math.PI/2 : Math.PI/2);
      if (i % 3 === 1) putAsset(parent, assets.shophouse, side * (39 + (i % 2) * 4), heightAt(side * 39, z - 10), z - 10, 0.92, side > 0 ? -Math.PI/2 : Math.PI/2);
      if (i % 2 === 0) putAsset(parent, assets.rainTree, side * (12.4 + (i % 2) * 1.2), heightAt(side * 13, z + 13), z + 13, 0.62 + (i % 3) * 0.04, 0.2 * i);
      addLamp(parent, side * 7.1, z - 15, side > 0 ? -Math.PI/2 : Math.PI/2);
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = -210 - i * 38;
    putAsset(parent, assets.apartment, (i % 2 ? -1 : 1) * (64 + (i % 3) * 10), 0, z, 0.95 + (i % 2) * 0.12, (i % 2) * 0.25);
  }
  for (let i = 0; i < 12; i++) {
    const z = 130 - i * 25, side = i % 2 ? 1 : -1;
    putAsset(parent, assets.rainTree, side * (48 + (i % 3) * 8), 0, z, 0.7 + (i % 3) * 0.06, i * 0.7);
  }
  putAsset(parent, assets.angkot, 11.8, 0.05, 66, 1, Math.PI);
  putAsset(parent, assets.cityBus, -13.2, 0.05, -126, 0.92, 0);
  putAsset(parent, assets.baksoCart, 12.2, 0.05, -18, 0.92, -Math.PI/2);
  putAsset(parent, assets.trafficLight, 6.2, 0, 15, 0.9, 0);
  putAsset(parent, assets.trafficLight, -6.2, 0, 15, 0.9, Math.PI);
  for (let i = 0; i < 8; i++) putAsset(parent, assets.utilityPole, (i % 2 ? 1 : -1) * 18, 0, 145 - i * 42, 0.82, (i % 2) * Math.PI);
  addSign(parent, -8, 105, 'KAWASAN KOTA');
  addSign(parent, 9, -90, 'PUSAT KOTA', 0x315c75);
  // Median planting and a distant, layered urban skyline.
  for (let i = 0; i < 14; i++) {
    const z = 150 - i * 22;
    if (i % 2 === 0) putAsset(parent, assets.cluster, (i % 4 === 0 ? -1 : 1) * 82, 0, z - 8, 0.82, 0);
  }
  return { title: 'PERKOTAAN', description: 'Jalur urban dengan ruko Indonesia, apartemen, minimarket, kedai kopi, trotoar, lampu jalan, dan pepohonan.' };
}
function addRural(parent, assets) {
  const heightAt = makeTerrain(parent, 'rural');
  const routePoints = [[0,heightAt(0,190),190],[5,heightAt(5,130),130],[17,heightAt(17,70),70],[9,heightAt(9,10),10],[-13,heightAt(-13,-55),-55],[-20,heightAt(-20,-115),-115],[0,heightAt(0,-180),-180]];
  const route = addRoad(parent, routePoints, 8.2, { yellow: true });
  for (const side of [-1, 1]) {
    makeRibbon(parent, route, 2.1, grassMat, side * 5.2, 0.03, 420);
    makeRibbon(parent, route, 0.18, whiteLine, side * 3.85, 0.2, 420);
  }
  // Rice paddies: clustered plots follow the valley floor rather than floating over hills.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 150 - i * 34;
      const x = side * (26 + (i % 3) * 8);
      const y = heightAt(x, z);
      putAsset(parent, assets.paddy, x, y - 0.08, z, 1.0 + (i % 2) * 0.08, (i % 3) * 0.18);
      if (i % 3 === 0) putAsset(parent, assets.banana, x + side * 9, heightAt(x + side * 9, z + 6), z + 6, 0.9, i);
    }
  }
  // Small Indonesian village, set back from the road with open front yards.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 145 - i * 49;
      const x = side * (20 + (i % 2) * 7);
      putAsset(parent, assets.kampung, x, heightAt(x, z), z, 0.9 + (i % 3) * 0.06, side > 0 ? -Math.PI/2 : Math.PI/2);
      if (i % 2 === 0) putAsset(parent, assets.bamboo, x + side * 10, heightAt(x + side * 10, z - 8), z - 8, 0.9, i);
    }
  }
  // Tropical roadside canopy and distant forest layers.
  for (let i = 0; i < 20; i++) {
    const z = 170 - i * 18;
    const side = i % 2 ? 1 : -1;
    const x = side * (12 + (i % 4) * 3);
    putAsset(parent, assets.rainTree, x, heightAt(x, z), z, 0.78 + (i % 3) * 0.09, i * 0.37);
  }
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? 1 : -1) * (85 + (i % 4) * 18);
    const z = 160 - Math.floor(i / 2) * 42;
    putAsset(parent, assets.bamboo, x, heightAt(x, z), z, 1.05 + (i % 3) * 0.12, i * 0.31);
  }
  // Layered mountain ridges create a real sense of distance around the road corridor.
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 43;
    const z = -245 - (i % 3) * 35;
    addMountain(parent, x, z, 28 + (i % 4) * 9, 38 + (i % 5) * 10, 71 + i * 17);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 48;
    addMountain(parent, x, 245 + (i % 2) * 22, 30 + (i % 3) * 8, 35 + (i % 4) * 9, 210 + i * 13);
  }
  // Irrigation stream and a narrow concrete crossing.
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(12, 430), waterMat);
  stream.rotation.x = -Math.PI/2; stream.position.set(-58, 0.18, 0); parent.add(stream);
  for (let z = -155; z < 170; z += 26) {
    box(parent, -50, heightAt(-50,z) + 0.05, z, 1.4, 0.12, 2.1, mat(0x8b987c), false);
  }
  putAsset(parent, assets.warung, 31, heightAt(31, 38), 38, 1, -Math.PI/2);
  putAsset(parent, assets.marketUmbrella, 36, heightAt(36, 38), 38, 0.95, 0.4);
  putAsset(parent, assets.pickup, -18, heightAt(-18, -28), -28, 1, Math.PI/2);
  addSign(parent, -8, 104, 'JALAN DESA', 0x3f6b42);
  addSign(parent, 9, -102, 'AREA PERSAWAHAN', 0x56744a);
  return { title: 'PEDESAAN & PEGUNUNGAN', description: 'Jalur desa berkelok melewati sawah, rumah kampung, rumpun bambu, pohon tropis, saluran irigasi, dan pegunungan berlapis.' };
}

async function chooseMap(kind) {
  $('picker').classList.add('hidden');
  $('loading').classList.remove('hidden');
  $('loadingText').textContent = 'MEMUAT ASET DUNIA…';
  root.clear();
  const keys = kind === 'city'
    ? ['shophouse','minimarket','apartment','coffee','cluster','rainTree','angkot','cityBus','trafficLight','utilityPole','baksoCart']
    : ['paddy','bamboo','rainTree','kampung','banana','pickup','warung','marketUmbrella'];
  const loaded = await Promise.all(keys.map(async key => [key, await loadAsset(key)]));
  const assets = Object.fromEntries(loaded);
  const info = kind === 'city' ? addCity(root, assets) : addRural(root, assets);
  activeMap = kind;
  $('mapTitle').textContent = info.title;
  $('mapDescription').textContent = info.description;
  $('mapTag').textContent = kind === 'city' ? 'WORLD 01 · CITY TOUR' : 'WORLD 02 · HIGHLAND TOUR';
  $('loadingText').textContent = 'DUNIA SIAP DIJELAJAHI';
  const start = new THREE.Vector3(0, 0, 190);
  controls.target.set(0, 1.4, 145);
  camera.position.set(kind === 'city' ? -1.5 : 1.5, kind === 'city' ? 4.2 : 5.2, 204);
  controls.update();
  $('loading').classList.add('hidden');
  $('hud').classList.remove('hidden');
}
$('cityButton').addEventListener('click', () => chooseMap('city'));
$('ruralButton').addEventListener('click', () => chooseMap('rural'));
$('changeMap').addEventListener('click', () => { $('picker').classList.remove('hidden'); $('hud').classList.add('hidden'); });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.35 : 1.8));
  renderer.setSize(innerWidth, innerHeight);
});
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
$('hud').classList.add('hidden');
$('loading').classList.add('hidden');
animate();
