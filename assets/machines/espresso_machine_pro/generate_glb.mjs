import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const scriptDir = path.dirname(new URL(import.meta.url).pathname);

async function loadThree() {
  const candidates = [
    process.env.THREE_PATH,
    path.resolve(scriptDir, '../../../node_modules/three'),
    '/home/antigravity/LEMON/TEST/Threejs/node_modules/three',
  ].filter(Boolean);

  for (const base of candidates) {
    const modPath = path.join(base, 'build/three.module.js');
    if (fs.existsSync(modPath)) {
      const THREE = await import(pathToFileURL(modPath).href);
      const { GLTFExporter } = await import(
        pathToFileURL(path.join(base, 'examples/jsm/exporters/GLTFExporter.js')).href
      );
      return { THREE, GLTFExporter };
    }
  }

  const threeEntry = require.resolve('three');
  const threeDir = path.resolve(path.dirname(threeEntry), '..');
  const THREE = await import(pathToFileURL(path.join(threeDir, 'build/three.module.js')).href);
  const { GLTFExporter } = await import(
    pathToFileURL(path.join(threeDir, 'examples/jsm/exporters/GLTFExporter.js')).href
  );
  return { THREE, GLTFExporter };
}

const { THREE, GLTFExporter } = await loadThree();

// Node 22 FileReader shim for Three.js GLTFExporter binary mode
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

function createMaterials() {
  return {
    charcoal: new THREE.MeshStandardMaterial({ name: 'charcoal_matte', color: 0x2a2d34, metalness: 0.35, roughness: 0.56 }),
    walnut: new THREE.MeshStandardMaterial({ name: 'walnut_wood', color: 0x734224, metalness: 0.05, roughness: 0.58 }),
    chrome: new THREE.MeshStandardMaterial({ name: 'brushed_chrome', color: 0xd8dfe6, metalness: 0.88, roughness: 0.22 }),
    brass: new THREE.MeshStandardMaterial({ name: 'brushed_brass', color: 0xd89f38, metalness: 0.84, roughness: 0.26 }),
    ceramic: new THREE.MeshStandardMaterial({ name: 'white_ceramic', color: 0xfbf7ef, metalness: 0.04, roughness: 0.22 }),
    rubber: new THREE.MeshStandardMaterial({ name: 'matte_rubber', color: 0x18181b, metalness: 0.05, roughness: 0.88 }),
    dialFace: new THREE.MeshStandardMaterial({ name: 'gauge_dial', color: 0xfef8ea, metalness: 0.0, roughness: 0.55 }),
    needle: new THREE.MeshStandardMaterial({ name: 'gauge_needle', color: 0xdc2626, metalness: 0.1, roughness: 0.4 }),
    smokedGlass: new THREE.MeshStandardMaterial({
      name: 'smoked_glass',
      color: 0x45352b,
      metalness: 0.08,
      roughness: 0.12,
      transparent: true,
      opacity: 0.44,
    }),
    beans: new THREE.MeshStandardMaterial({ name: 'roasted_beans', color: 0x3b2112, metalness: 0.02, roughness: 0.78 }),
    ledStatus: new THREE.MeshStandardMaterial({
      name: 'led_status_mat',
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5,
      metalness: 0.1,
      roughness: 0.2,
    }),
  };
}

function addPart(parent, name, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

function buildEspressoMachine() {
  const root = new THREE.Group();
  root.name = 'espresso_machine_pro';
  const mat = createMaterials();

  // 1. Rubber feet (Y = 0 to 0.024 -> origin sits cleanly at Y = 0)
  const footGeo = new THREE.CylinderGeometry(0.032, 0.034, 0.024, 12);
  [
    [-0.31, 0.012, -0.19],
    [0.31, 0.012, -0.19],
    [-0.31, 0.012, 0.21],
    [0.31, 0.012, 0.21],
  ].forEach(([x, y, z], i) => {
    addPart(root, `foot_${i + 1}`, footGeo, mat.rubber, [x, y, z]);
  });

  // 2. Main Chassis & Base Tray
  addPart(root, 'base_plinth', new THREE.BoxGeometry(0.72, 0.048, 0.46), mat.charcoal, [0, 0.048, 0.01]);
  addPart(root, 'chassis_body', new THREE.BoxGeometry(0.68, 0.37, 0.31), mat.charcoal, [0, 0.257, -0.075]);
  addPart(root, 'upper_brow', new THREE.BoxGeometry(0.72, 0.095, 0.37), mat.charcoal, [0, 0.435, -0.04]);

  // Warm Walnut Wood Side Panels
  addPart(root, 'walnut_left', new THREE.BoxGeometry(0.032, 0.38, 0.34), mat.walnut, [-0.352, 0.27, -0.055]);
  addPart(root, 'walnut_right', new THREE.BoxGeometry(0.032, 0.38, 0.34), mat.walnut, [0.352, 0.27, -0.055]);

  // Brushed Chrome Front Fascia & Brew Bay Backplate
  addPart(root, 'brew_backplate', new THREE.BoxGeometry(0.65, 0.29, 0.02), mat.chrome, [0, 0.24, 0.082]);
  addPart(root, 'front_upper_fascia', new THREE.BoxGeometry(0.66, 0.088, 0.022), mat.chrome, [0, 0.435, 0.145]);

  // 3. Drip Tray & Slotted Grate (+Z front)
  addPart(root, 'drip_tray_rim', new THREE.BoxGeometry(0.68, 0.042, 0.17), mat.chrome, [0, 0.082, 0.165]);
  const barGeo = new THREE.BoxGeometry(0.62, 0.008, 0.012);
  for (let i = 0; i < 6; i++) {
    addPart(root, `drip_grate_${i + 1}`, barGeo, mat.charcoal, [0, 0.105, 0.105 + i * 0.023]);
  }

  // 4. Twin Group Heads & Portafilters (facing +Z)
  [-0.17, 0.15].forEach((gx, idx) => {
    const side = idx === 0 ? 'left' : 'right';
    const gNode = new THREE.Group();
    gNode.name = `group_head_${side}`;
    gNode.position.set(gx, 0.365, 0.135);
    root.add(gNode);

    addPart(gNode, `group_collar_${side}`, new THREE.BoxGeometry(0.11, 0.085, 0.11), mat.chrome, [0, 0.01, 0]);
    addPart(gNode, `group_bell_${side}`, new THREE.CylinderGeometry(0.052, 0.058, 0.055, 14), mat.chrome, [0, -0.038, 0.03]);
    addPart(gNode, `group_cap_${side}`, new THREE.CylinderGeometry(0.026, 0.026, 0.024, 8), mat.brass, [0, 0.056, 0.025]);

    const pf = new THREE.Group();
    pf.name = `portafilter_${side}`;
    pf.position.set(0, -0.072, 0.032);
    gNode.add(pf);

    addPart(pf, `pf_basket_${side}`, new THREE.CylinderGeometry(0.046, 0.036, 0.034, 14), mat.chrome, [0, 0, 0]);
    addPart(pf, `pf_spout_${side}`, new THREE.CylinderGeometry(0.012, 0.008, 0.028, 8), mat.brass, [0, -0.026, 0]);
    addPart(pf, `pf_neck_${side}`, new THREE.CylinderGeometry(0.012, 0.014, 0.045, 8), mat.chrome, [0, 0.0, 0.055], [Math.PI / 2, 0, 0]);
    addPart(
      pf,
      `pf_handle_${side}`,
      new THREE.CylinderGeometry(0.017, 0.013, 0.115, 10),
      mat.walnut,
      [0, -0.008, 0.125],
      [Math.PI / 2 + 0.14, 0, 0]
    );
  });

  // 5. Steam Wand (on viewer's right: +X in Three.js -> -X in Babylon) & Rotary Knobs
  const wandGroup = new THREE.Group();
  wandGroup.name = 'steam_wand';
  wandGroup.position.set(0.28, 0.36, 0.145);
  root.add(wandGroup);

  addPart(wandGroup, 'wand_mount', new THREE.CylinderGeometry(0.02, 0.02, 0.035, 10), mat.brass, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addPart(wandGroup, 'wand_upper', new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), mat.chrome, [0, -0.04, 0.028], [0.4, 0, 0]);
  addPart(wandGroup, 'wand_grip', new THREE.CylinderGeometry(0.013, 0.013, 0.045, 8), mat.rubber, [0, -0.09, 0.042], [0.15, 0, 0]);
  addPart(wandGroup, 'wand_lower', new THREE.CylinderGeometry(0.007, 0.006, 0.095, 8), mat.chrome, [0.006, -0.15, 0.048], [0.08, 0, 0.1]);
  addPart(wandGroup, 'wand_tip', new THREE.CylinderGeometry(0.01, 0.007, 0.018, 8), mat.brass, [0.011, -0.2, 0.052]);

  [-0.275, 0.275].forEach((kx, i) => {
    const side = i === 0 ? 'left' : 'right';
    addPart(root, `knob_collar_${side}`, new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), mat.brass, [kx, 0.435, 0.16], [Math.PI / 2, 0, 0]);
    addPart(root, `knob_${side}`, new THREE.CylinderGeometry(0.032, 0.028, 0.03, 10), mat.walnut, [kx, 0.435, 0.18], [Math.PI / 2, 0, 0]);
    addPart(root, `knob_cap_${side}`, new THREE.CylinderGeometry(0.016, 0.016, 0.006, 10), mat.brass, [kx, 0.435, 0.197], [Math.PI / 2, 0, 0]);
  });

  // 6. Dual Pressure Gauges & Toggle Switches
  [
    [-0.01, 0.435, 0.156, 0.55, 'main'],
    [0.275, 0.22, 0.092, -0.45, 'steam'],
  ].forEach(([gx, gy, gz, ang, tag]) => {
    const g = new THREE.Group();
    g.name = `gauge_${tag}`;
    g.position.set(gx, gy, gz);
    root.add(g);
    addPart(g, `gauge_bezel_${tag}`, new THREE.CylinderGeometry(0.034, 0.034, 0.016, 16), mat.brass, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addPart(g, `gauge_face_${tag}`, new THREE.CylinderGeometry(0.028, 0.028, 0.018, 16), mat.dialFace, [0, 0, 0.001], [Math.PI / 2, 0, 0]);
    addPart(g, `gauge_needle_${tag}`, new THREE.BoxGeometry(0.004, 0.022, 0.004), mat.needle, [0, 0.003, 0.011], [0, 0, ang]);
  });

  // 7. LED Status Indicator (dynamically colored in Babylon.js!)
  addPart(root, 'led_bezel', new THREE.CylinderGeometry(0.017, 0.017, 0.01, 12), mat.chrome, [-0.01, 0.18, 0.092], [Math.PI / 2, 0, 0]);
  addPart(root, 'led_status', new THREE.SphereGeometry(0.013, 12, 10), mat.ledStatus, [-0.01, 0.18, 0.097]);

  // 8. Top Cup Warmer Plate, Brass Rail & Ceramic Espresso Mugs
  addPart(root, 'top_warmer_plate', new THREE.BoxGeometry(0.66, 0.016, 0.34), mat.charcoal, [0, 0.488, -0.05]);
  // Brass warmer rail posts + horizontal bars
  [
    [-0.31, 0.518, -0.2],
    [0.31, 0.518, -0.2],
    [-0.31, 0.518, 0.11],
    [0.31, 0.518, 0.11],
  ].forEach(([px, py, pz], i) => {
    addPart(root, `rail_post_${i + 1}`, new THREE.CylinderGeometry(0.008, 0.008, 0.052, 8), mat.brass, [px, py, pz]);
  });
  addPart(root, 'rail_back', new THREE.CylinderGeometry(0.008, 0.008, 0.628, 8), mat.brass, [0, 0.544, -0.2], [0, 0, Math.PI / 2]);
  addPart(root, 'rail_left', new THREE.CylinderGeometry(0.008, 0.008, 0.316, 8), mat.brass, [-0.31, 0.544, -0.045], [Math.PI / 2, 0, 0]);
  addPart(root, 'rail_right', new THREE.CylinderGeometry(0.008, 0.008, 0.316, 8), mat.brass, [0.31, 0.544, -0.045], [Math.PI / 2, 0, 0]);

  // 3 Ceramic Espresso Cups on top warmer (viewer's right = +X in Three.js -> -X in Babylon)
  [
    [0.06, 0.496, 0.01],
    [0.19, 0.496, -0.09],
    [0.2, 0.496, 0.03],
  ].forEach(([cx, cy, cz], i) => {
    const mug = new THREE.Group();
    mug.name = `warming_cup_${i + 1}`;
    mug.position.set(cx, cy, cz);
    root.add(mug);
    addPart(mug, `saucer_${i + 1}`, new THREE.CylinderGeometry(0.048, 0.032, 0.01, 12), mat.ceramic, [0, 0.005, 0]);
    addPart(mug, `mug_body_${i + 1}`, new THREE.CylinderGeometry(0.033, 0.025, 0.064, 12), mat.ceramic, [0, 0.04, 0]);
    addPart(mug, `mug_handle_${i + 1}`, new THREE.TorusGeometry(0.015, 0.005, 6, 10, Math.PI), mat.ceramic, [0.03, 0.042, 0], [0, 0, -Math.PI / 2]);
  });

  // 9. Smoked Glass Bean Hopper with Roasted Beans Inside (viewer's left = -X in Three.js -> +X in Babylon)
  const hopper = new THREE.Group();
  hopper.name = 'bean_hopper';
  hopper.position.set(-0.17, 0.496, -0.05);
  root.add(hopper);

  addPart(hopper, 'hopper_base_collar', new THREE.CylinderGeometry(0.072, 0.078, 0.032, 14), mat.charcoal, [0, 0.016, 0]);
  addPart(hopper, 'bean_hopper_glass', new THREE.CylinderGeometry(0.112, 0.066, 0.138, 14), mat.smokedGlass, [0, 0.098, 0]);
  addPart(hopper, 'hopper_lid', new THREE.CylinderGeometry(0.116, 0.116, 0.018, 14), mat.charcoal, [0, 0.172, 0]);
  addPart(hopper, 'hopper_knob', new THREE.CylinderGeometry(0.024, 0.024, 0.014, 10), mat.charcoal, [0, 0.184, 0]);

  // Coffee bean cluster inside hopper
  const beanGeo = new THREE.SphereGeometry(0.016, 6, 5);
  for (let i = 0; i < 20; i++) {
    const layer = Math.floor(i / 7);
    const angle = (i % 7) * (Math.PI * 2 / 7) + layer * 0.4;
    const rad = (i % 3 === 0 ? 0.02 : 0.056) - layer * 0.005;
    const bx = Math.cos(angle) * rad;
    const bz = Math.sin(angle) * rad;
    const by = 0.048 + layer * 0.022;
    const b = addPart(hopper, `bean_${i + 1}`, beanGeo, mat.beans, [bx, by, bz], [i * 0.4, angle, 0.3]);
    b.scale.set(1.2, 0.75, 0.95);
  }

  return root;
}

function countTriangles(object) {
  let tris = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geo = child.geometry;
      if (geo.index) {
        tris += geo.index.count / 3;
      } else if (geo.attributes.position) {
        tris += geo.attributes.position.count / 3;
      }
    }
  });
  return Math.round(tris);
}

const scene = new THREE.Scene();
const machine = buildEspressoMachine();
scene.add(machine);

machine.updateMatrixWorld(true);
const bbox = new THREE.Box3().setFromObject(machine);
const size = new THREE.Vector3();
bbox.getSize(size);
const tris = countTriangles(machine);

const outGlb = path.resolve(scriptDir, 'espresso_machine_pro.glb');

const exporter = new GLTFExporter();
exporter.parse(
  scene,
  (result) => {
    const buf = Buffer.from(result);
    fs.mkdirSync(path.dirname(outGlb), { recursive: true });
    fs.writeFileSync(outGlb, buf);

    console.log(`Exported GLB: ${(buf.length / 1024).toFixed(1)} KB (${buf.length} bytes)`);
    console.log(`Magic header: ${buf.subarray(0, 4).toString('utf8')}`);
    console.log(`Triangles: ${tris}`);
    console.log(`BBox min: (${bbox.min.x.toFixed(3)}, ${bbox.min.y.toFixed(3)}, ${bbox.min.z.toFixed(3)})`);
    console.log(`BBox size (W x H x D): ${size.x.toFixed(3)}m x ${size.y.toFixed(3)}m x ${size.z.toFixed(3)}m`);
    console.log(`Saved -> ${outGlb}`);
  },
  (err) => {
    console.error('GLTF export failed:', err);
    process.exit(1);
  },
  { binary: true }
);
