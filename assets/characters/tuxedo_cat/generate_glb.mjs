import fs from 'node:fs';
import path from 'node:path';

const scriptDir = path.dirname(new URL(import.meta.url).pathname);
const MODEL_ID = 'tuxedo_cat';
const TEX_PATH = path.resolve(scriptDir, 'texture.jpg');
const OUT_GLB = path.resolve(scriptDir, `${MODEL_ID}.glb`);

// --- Math helpers ---
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const clamp01 = (x) => clamp(x, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function scale3(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function norm3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

// Catmull-Rom spline evaluation on array of 3D control points (plus scalar attributes)
function catmullRomPoint(pts, t) {
  const n = pts.length;
  if (n === 1) return pts[0];
  const s = clamp01(t) * (n - 1);
  const idx = Math.min(n - 2, Math.floor(s));
  const f = s - idx;
  const p0 = pts[Math.max(0, idx - 1)];
  const p1 = pts[idx];
  const p2 = pts[idx + 1];
  const p3 = pts[Math.min(n - 1, idx + 2)];
  const f2 = f * f;
  const f3 = f2 * f;
  const out = new Array(p1.length);
  for (let k = 0; k < p1.length; k++) {
    out[k] =
      0.5 *
      (2 * p1[k] +
        (-p0[k] + p2[k]) * f +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f3);
  }
  return out;
}

// Smooth mesh container that accumulates vertices, triangles, and computes smooth area-weighted normals
class SmoothMesh {
  constructor(materialIndex = 0) {
    this.materialIndex = materialIndex;
    this.positions = [];
    this.uvs = [];
    this.indices = [];
    this.fixedNormals = []; // optional per-vertex override
  }

  addVert(pos, uv, fixedN = null) {
    const idx = this.positions.length / 3;
    this.positions.push(pos[0], pos[1], pos[2]);
    this.uvs.push(uv[0], uv[1]);
    this.fixedNormals.push(fixedN);
    return idx;
  }

  // Push triangle and enforce CCW winding matching outwardHint
  addTri(i0, i1, i2, outwardHint = null) {
    const p0 = [this.positions[i0 * 3], this.positions[i0 * 3 + 1], this.positions[i0 * 3 + 2]];
    const p1 = [this.positions[i1 * 3], this.positions[i1 * 3 + 1], this.positions[i1 * 3 + 2]];
    const p2 = [this.positions[i2 * 3], this.positions[i2 * 3 + 1], this.positions[i2 * 3 + 2]];
    const faceN = cross3(sub3(p1, p0), sub3(p2, p0));
    if (Math.hypot(faceN[0], faceN[1], faceN[2]) < 1e-11) return; // skip degenerate cap tri
    if (!outwardHint || dot3(faceN, outwardHint) >= 0) {
      this.indices.push(i0, i1, i2);
    } else {
      this.indices.push(i0, i2, i1);
    }
  }

  addQuad(i00, i10, i11, i01, outwardHint = null) {
    this.addTri(i00, i10, i11, outwardHint);
    this.addTri(i00, i11, i01, outwardHint);
  }

  // Merge coincident seam normals? No, averaging across UV seam keeps smooth specular,
  // OR compute smooth normals by summing face normals at identical 3D positions!
  finalize() {
    const vCount = this.positions.length / 3;
    const normAccum = new Float32Array(vCount * 3);

    // Build spatial hash map to share normals across duplicated UV seam vertices
    const posGroups = new Map();
    for (let i = 0; i < vCount; i++) {
      const key = `${Math.round(this.positions[i * 3] * 1e5)}_${Math.round(this.positions[i * 3 + 1] * 1e5)}_${Math.round(this.positions[i * 3 + 2] * 1e5)}`;
      let list = posGroups.get(key);
      if (!list) {
        list = [];
        posGroups.set(key, list);
      }
      list.push(i);
    }

    for (let t = 0; t < this.indices.length; t += 3) {
      const a = this.indices[t];
      const b = this.indices[t + 1];
      const c = this.indices[t + 2];
      const pa = [this.positions[a * 3], this.positions[a * 3 + 1], this.positions[a * 3 + 2]];
      const pb = [this.positions[b * 3], this.positions[b * 3 + 1], this.positions[b * 3 + 2]];
      const pc = [this.positions[c * 3], this.positions[c * 3 + 1], this.positions[c * 3 + 2]];
      const fn = cross3(sub3(pb, pa), sub3(pc, pa));
      for (const idx of [a, b, c]) {
        normAccum[idx * 3] += fn[0];
        normAccum[idx * 3 + 1] += fn[1];
        normAccum[idx * 3 + 2] += fn[2];
      }
    }

    // Average normals across coincident seam positions (unless fixedN is specified)
    const normals = new Float32Array(vCount * 3);
    for (const group of posGroups.values()) {
      let sx = 0, sy = 0, sz = 0;
      for (const idx of group) {
        sx += normAccum[idx * 3];
        sy += normAccum[idx * 3 + 1];
        sz += normAccum[idx * 3 + 2];
      }
      const n = norm3([sx, sy, sz]);
      for (const idx of group) {
        const ov = this.fixedNormals[idx];
        const useN = ov ? norm3(ov) : n;
        normals[idx * 3] = useN[0];
        normals[idx * 3 + 1] = useN[1];
        normals[idx * 3 + 2] = useN[2];
      }
    }

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < vCount; i++) {
      const x = this.positions[i * 3];
      const y = this.positions[i * 3 + 1];
      const z = this.positions[i * 3 + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    return {
      materialIndex: this.materialIndex,
      positions: new Float32Array(this.positions),
      normals,
      uvs: new Float32Array(this.uvs),
      indices: new Uint16Array(this.indices),
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      triCount: this.indices.length / 3,
      vertCount: vCount,
    };
  }
}

/**
 * Generic smooth organic tube loft with Bishop/stabilized frames.
 * Each section sample has: { pos: [x,y,z], tangent: [tx,ty,tz], rx, ry, upHint, tNorm, shapeFn? }
 * Angle phi in [0, 2*PI]: phi=0 corresponds to -up (bottom/belly or back of leg), phi=PI corresponds to +up!
 */
function loftOrganicTube(samples, radialSegs, uvFn, { capStart = true, capEnd = true, flatMinY = null } = {}) {
  const mesh = new SmoothMesh(0);
  const ringVerts = [];

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const tang = norm3(s.tangent);
    // Construct right & up orthogonal frame anchored to upHint
    let right = norm3(cross3(tang, s.upHint));
    if (Math.hypot(right[0], right[1], right[2]) < 0.01) {
      right = [1, 0, 0];
    }
    const up = norm3(cross3(right, tang));

    const ring = [];
    for (let j = 0; j <= radialSegs; j++) {
      const frac = j / radialSegs; // 0..1 around circumference (0=bottom/back, 0.5=top/front, 1=bottom/back)
      const phi = frac * Math.PI * 2;
      // -cos(phi) puts phi=0 at -up (bottom) and phi=PI at +up (top)
      const cUp = -Math.cos(phi);
      const sRight = Math.sin(phi);
      const mult = s.shapeFn ? s.shapeFn(phi, s.tNorm) : 1.0;

      let p = add3(
        s.pos,
        add3(scale3(right, sRight * s.rx * mult), scale3(up, cUp * s.ry * mult))
      );
      if (flatMinY !== null && p[1] < flatMinY) {
        p = [p[0], flatMinY, p[2]];
      }
      const uv = uvFn(frac, s.tNorm, p);
      ring.push(mesh.addVert(p, uv));
    }
    ringVerts.push(ring);
  }

  for (let i = 0; i < samples.length - 1; i++) {
    const r0 = ringVerts[i];
    const r1 = ringVerts[i + 1];
    const midCenter = scale3(add3(samples[i].pos, samples[i + 1].pos), 0.5);
    for (let j = 0; j < radialSegs; j++) {
      const i00 = r0[j];
      const i10 = r1[j];
      const i11 = r1[j + 1];
      const i01 = r0[j + 1];
      const pQuad = [
        (mesh.positions[i00 * 3] + mesh.positions[i11 * 3]) * 0.5,
        (mesh.positions[i00 * 3 + 1] + mesh.positions[i11 * 3 + 1]) * 0.5,
        (mesh.positions[i00 * 3 + 2] + mesh.positions[i11 * 3 + 2]) * 0.5,
      ];
      const outward = sub3(pQuad, midCenter);
      mesh.addQuad(i00, i10, i11, i01, outward);
    }
  }

  if (capStart) {
    const s0 = samples[0];
    let pC = s0.pos;
    if (flatMinY !== null && pC[1] < flatMinY) pC = [pC[0], flatMinY, pC[2]];
    const cIdx = mesh.addVert(pC, uvFn(0.5, s0.tNorm, pC));
    const r0 = ringVerts[0];
    const hint = scale3(norm3(s0.tangent), -1);
    for (let j = 0; j < radialSegs; j++) {
      mesh.addTri(cIdx, r0[j + 1], r0[j], hint);
    }
  }

  if (capEnd) {
    const sN = samples[samples.length - 1];
    let pC = sN.pos;
    if (flatMinY !== null && pC[1] < flatMinY) pC = [pC[0], flatMinY, pC[2]];
    const cIdx = mesh.addVert(pC, uvFn(0.5, sN.tNorm, pC));
    const rN = ringVerts[samples.length - 1];
    const hint = norm3(sN.tangent);
    for (let j = 0; j < radialSegs; j++) {
      mesh.addTri(cIdx, rN[j], rN[j + 1], hint);
    }
  }

  return mesh.finalize();
}

function sampleSpline(ctrlPts, numSteps, upHint, shapeFn = null) {
  const samples = [];
  for (let i = 0; i < numSteps; i++) {
    const t = i / (numSteps - 1);
    const cur = catmullRomPoint(ctrlPts, t);
    const prev = catmullRomPoint(ctrlPts, Math.max(0, t - 0.015));
    const next = catmullRomPoint(ctrlPts, Math.min(1, t + 0.015));
    samples.push({
      pos: [cur[0], cur[1], cur[2]],
      tangent: sub3([next[0], next[1], next[2]], [prev[0], prev[1], prev[2]]),
      rx: cur[3],
      ry: cur[4],
      upHint,
      tNorm: t,
      shapeFn,
    });
  }
  return samples;
}

// --- 1. BODY ---
function buildBody() {
  const ctrl = [
    [0, 0.172, -0.158, 0.010, 0.010],
    [0, 0.173, -0.146, 0.045, 0.048],
    [0, 0.172, -0.112, 0.056, 0.061],
    [0, 0.168, -0.055, 0.052, 0.058],
    [0, 0.166,  0.015, 0.057, 0.063],
    [0, 0.171,  0.078, 0.056, 0.062],
    [0, 0.190,  0.115, 0.046, 0.049],
    [0, 0.218,  0.129, 0.038, 0.039],
    [0, 0.244,  0.136, 0.018, 0.018],
  ];

  const shapeFn = (phi, t) => {
    const cUp = -Math.cos(phi);
    return cUp < 0 ? 1.0 + 0.08 * Math.sin(clamp01((t - 0.45) / 0.45) * Math.PI) * (-cUp) : 1.0;
  };

  const samples = sampleSpline(ctrl, 24, [0, 1, 0], shapeFn);
  return loftOrganicTube(
    samples,
    22,
    (frac, t) => [0.02 + frac * 0.46, 0.02 + (1 - t) * 0.46],
    { capStart: true, capEnd: true }
  );
}

// --- 2. HEAD ---
const HEAD_PIVOT = [0, 0.226, 0.134];
const HEAD_CENTER = [0, 0.016, 0.016];
const HEAD_RADII = [0.068, 0.056, 0.059];

function evalHeadPoint(dx, dy, dz) {
  const yaw = Math.atan2(dx, dz);
  const phi = Math.acos(clamp(dy, -1, 1));

  let px = dx * HEAD_RADII[0];
  let py = dy * HEAD_RADII[1];
  let pz = dz * HEAD_RADII[2];

  const cheekZone =
    Math.exp(-Math.pow((Math.abs(yaw) - 0.98) / 0.55, 2)) *
    Math.exp(-Math.pow((phi - 1.82) / 0.45, 2));
  px += Math.sign(dx) * cheekZone * 0.0085;
  py -= cheekZone * 0.002;

  const muzzleZone =
    Math.exp(-Math.pow(yaw / 0.46, 2)) *
    Math.exp(-Math.pow((phi - 1.84) / 0.34, 2));
  pz += muzzleZone * 0.020;
  py -= muzzleZone * 0.0025;

  for (const sgn of [-1, 1]) {
    const pad =
      Math.exp(-Math.pow((yaw - sgn * 0.19) / 0.16, 2)) *
      Math.exp(-Math.pow((phi - 1.88) / 0.16, 2));
    pz += pad * 0.0045;
  }

  const chinZone =
    Math.exp(-Math.pow(yaw / 0.50, 2)) *
    Math.exp(-Math.pow((phi - 2.28) / 0.30, 2));
  pz += chinZone * 0.006;

  for (const sgn of [-1, 1]) {
    const socket =
      Math.exp(-Math.pow((yaw - sgn * 0.45) / 0.19, 2)) *
      Math.exp(-Math.pow((phi - 1.40) / 0.15, 2));
    pz -= socket * 0.0038;
  }

  return add3(HEAD_CENTER, [px, py, pz]);
}

function buildHead() {
  const mesh = new SmoothMesh(0);
  const segU = 32;
  const segV = 20;

  const grid = [];
  for (let iv = 0; iv <= segV; iv++) {
    const vFrac = iv / segV;
    const phi = vFrac * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const row = [];
    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = iu / segU;
      const yaw = (uFrac - 0.5) * Math.PI * 2;
      const dx = sinP * Math.sin(yaw);
      const dy = cosP;
      const dz = sinP * Math.cos(yaw);

      const pos = evalHeadPoint(dx, dy, dz);
      const u = 0.75 + (yaw / Math.PI) * 0.23;
      const v = 0.02 + (phi / Math.PI) * 0.46;
      row.push(mesh.addVert(pos, [u, v]));
    }
    grid.push(row);
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const i00 = grid[iv][iu];
      const i10 = grid[iv + 1][iu];
      const i11 = grid[iv + 1][iu + 1];
      const i01 = grid[iv][iu + 1];
      const pQuad = [
        (mesh.positions[i00 * 3] + mesh.positions[i11 * 3]) * 0.5,
        (mesh.positions[i00 * 3 + 1] + mesh.positions[i11 * 3 + 1]) * 0.5,
        (mesh.positions[i00 * 3 + 2] + mesh.positions[i11 * 3 + 2]) * 0.5,
      ];
      const outward = sub3(pQuad, HEAD_CENTER);
      mesh.addQuad(i00, i10, i11, i01, outward);
    }
  }

  return mesh.finalize();
}

// --- 3. EARS (left = +X, right = -X in head local space) ---
function buildEar(sideSign) {
  const mesh = new SmoothMesh(0);

  const basePos = [sideSign * 0.034, 0.052, 0.008];
  const tiltOut = sideSign * 0.28;
  const tiltFwd = 0.12;
  const yawEar = sideSign * -0.18;

  function rotateEarVec(lx, ly, lz) {
    const cy = Math.cos(yawEar), sy = Math.sin(yawEar);
    const x1 = lx * cy + lz * sy;
    const z1 = -lx * sy + lz * cy;
    const y1 = ly;
    const cz = Math.cos(-tiltOut), sz = Math.sin(-tiltOut);
    const x2 = x1 * cz - y1 * sz;
    const y2 = x1 * sz + y1 * cz;
    const cx = Math.cos(tiltFwd), sx = Math.sin(tiltFwd);
    const y3 = y2 * cx - z1 * sx;
    const z3 = y2 * sx + z1 * cx;
    return [x2, y3, z3];
  }

  function toEarWorld(lx, ly, lz) {
    return add3(basePos, rotateEarVec(lx, ly, lz));
  }

  const levels = 7;
  const ringPts = 12;
  const height = 0.048;

  function evalCross(hFrac, j) {
    const t = hFrac;
    const halfW = lerp(0.022, 0.0028, Math.pow(t, 0.86));
    const thick = lerp(0.0105, 0.0022, Math.pow(t, 0.82));
    const y = t * height;

    const ang = (j / ringPts) * Math.PI * 2;
    const lx = Math.cos(ang) * halfW;
    const sAng = Math.sin(ang);
    let lz;
    if (sAng >= 0) {
      // Gently flattened/slightly concave front face that ALWAYS stays forward of -0.002 relative to back!
      const scoop = (1 - Math.abs(Math.cos(ang))) * (1 - t * 0.55) * 0.0028;
      lz = sAng * thick * 0.55 - scoop;
    } else {
      lz = sAng * thick * 1.15;
    }
    return { pos: toEarWorld(lx, y, lz), ang };
  }

  for (let i = 0; i < levels - 1; i++) {
    const t0 = i / (levels - 1);
    const t1 = (i + 1) / (levels - 1);
    for (let j = 0; j < ringPts; j++) {
      const jNext = (j + 1) % ringPts;
      const isPinkInner = j >= 1 && j <= 4 && i <= levels - 3;

      const c00 = evalCross(t0, j).pos;
      const c10 = evalCross(t1, j).pos;
      const c11 = evalCross(t1, jNext).pos;
      const c01 = evalCross(t0, jNext).pos;

      const u0 = isPinkInner ? lerp(0.79, 0.96, j / 5) : lerp(0.79, 0.96, j / ringPts);
      const u1 = isPinkInner ? lerp(0.79, 0.96, (j + 1) / 5) : lerp(0.79, 0.96, (j + 1) / ringPts);
      const v0 = isPinkInner ? lerp(0.72, 0.65, t0) : lerp(0.60, 0.52, t0);
      const v1 = isPinkInner ? lerp(0.72, 0.65, t1) : lerp(0.60, 0.52, t1);

      const i00 = mesh.addVert(c00, [u0, v0]);
      const i10 = mesh.addVert(c10, [u0, v1]);
      const i11 = mesh.addVert(c11, [u1, v1]);
      const i01 = mesh.addVert(c01, [u1, v0]);

      // Use true angular outward direction in ear space so concave front face NEVER flips winding!
      const angMid = ((j + 0.5) / ringPts) * Math.PI * 2;
      const outwardDir = norm3(rotateEarVec(Math.cos(angMid), 0.15, Math.sin(angMid)));
      mesh.addQuad(i00, i10, i11, i01, outwardDir);
    }
  }

  const tipApex = mesh.addVert(toEarWorld(0, height + 0.002, -0.0005), [0.88, 0.53]);
  const topHint = norm3(rotateEarVec(0, 1, 0));
  for (let j = 0; j < ringPts; j++) {
    const jNext = (j + 1) % ringPts;
    const pA = evalCross(1, j).pos;
    const pB = evalCross(1, jNext).pos;
    const iA = mesh.addVert(pA, [0.85, 0.53]);
    const iB = mesh.addVert(pB, [0.90, 0.53]);
    mesh.addTri(tipApex, iA, iB, topHint);
  }

  return mesh.finalize();
}

// --- 4. EXPRESSIVE GLOSSY EYES (Material 1) ---
function buildEye(sideSign) {
  const yaw = sideSign * 0.45;
  const phi = 1.40;
  const dx = Math.sin(phi) * Math.sin(yaw);
  const dy = Math.cos(phi);
  const dz = Math.sin(phi) * Math.cos(yaw);
  const surf = evalHeadPoint(dx, dy, dz);
  // Embedded slightly deeper so eye lens sits sleek and flush without bulging
  const eyeCenter = add3(surf, [-dx * 0.0036, -dy * 0.001, -dz * 0.0040]);

  const mesh = new SmoothMesh(1);
  const segU = 18;
  const segV = 12;
  const rx = 0.0108;
  const ry = 0.0118;
  const rz = 0.0052;
  const eyeYaw = sideSign * 0.36;
  const cy = Math.cos(eyeYaw), sy = Math.sin(eyeYaw);

  function toHeadLocal(lx, ly, lz) {
    return add3(eyeCenter, [lx * cy + lz * sy, ly, -lx * sy + lz * cy]);
  }

  const U_C = 0.625;
  const V_C = 0.871;
  const UV_R = 0.088;

  const grid = [];
  for (let iv = 0; iv <= segV; iv++) {
    const p = (iv / segV) * Math.PI;
    const sp = Math.sin(p), cp = Math.cos(p);
    const row = [];
    for (let iu = 0; iu <= segU; iu++) {
      const a = (iu / segU) * Math.PI * 2 - Math.PI;
      const nx = sp * Math.sin(a);
      const ny = cp;
      const nz = sp * Math.cos(a);
      const pos = toHeadLocal(nx * rx, ny * ry, nz * rz);
      const clampNz = nz >= 0 ? 1 : 0.99;
      const u = U_C + nx * UV_R * clampNz;
      const v = V_C - ny * UV_R * clampNz;
      row.push(mesh.addVert(pos, [u, v]));
    }
    grid.push(row);
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const i00 = grid[iv][iu];
      const i10 = grid[iv + 1][iu];
      const i11 = grid[iv + 1][iu + 1];
      const i01 = grid[iv][iu + 1];
      const mid = [
        (mesh.positions[i00 * 3] + mesh.positions[i11 * 3]) * 0.5,
        (mesh.positions[i00 * 3 + 1] + mesh.positions[i11 * 3 + 1]) * 0.5,
        (mesh.positions[i00 * 3 + 2] + mesh.positions[i11 * 3 + 2]) * 0.5,
      ];
      mesh.addQuad(i00, i10, i11, i01, sub3(mid, eyeCenter));
    }
  }

  return mesh.finalize();
}

// --- 5. ROSY PINK NOSE (Material 1) ---
function buildNose() {
  const phi = 1.70;
  const surf = evalHeadPoint(0, Math.cos(phi), Math.sin(phi));
  const noseCenter = add3(surf, [0, 0.001, -0.003]);

  const mesh = new SmoothMesh(1);
  const segU = 14;
  const segV = 8;

  const grid = [];
  for (let iv = 0; iv <= segV; iv++) {
    const p = (iv / segV) * Math.PI;
    const sp = Math.sin(p), cp = Math.cos(p);
    const triScaleX = lerp(0.55, 1.15, smoothstep(-0.8, 0.7, cp));
    const row = [];
    for (let iu = 0; iu <= segU; iu++) {
      const a = (iu / segU) * Math.PI * 2 - Math.PI;
      const nx = sp * Math.sin(a);
      const ny = cp;
      const nz = sp * Math.cos(a);
      const pos = add3(noseCenter, [nx * 0.0076 * triScaleX, ny * 0.0054, nz * 0.0054]);
      const u = 0.82 + nx * 0.042;
      const v = 0.805 - ny * 0.038;
      row.push(mesh.addVert(pos, [u, v]));
    }
    grid.push(row);
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const i00 = grid[iv][iu];
      const i10 = grid[iv + 1][iu];
      const i11 = grid[iv + 1][iu + 1];
      const i01 = grid[iv][iu + 1];
      const mid = [
        (mesh.positions[i00 * 3] + mesh.positions[i11 * 3]) * 0.5,
        (mesh.positions[i00 * 3 + 1] + mesh.positions[i11 * 3 + 1]) * 0.5,
        (mesh.positions[i00 * 3 + 2] + mesh.positions[i11 * 3 + 2]) * 0.5,
      ];
      mesh.addQuad(i00, i10, i11, i01, sub3(mid, noseCenter));
    }
  }

  return mesh.finalize();
}

// --- 6. WHISKERS ---
function buildWhiskers() {
  const mesh = new SmoothMesh(0);
  const sides = [-1, 1];
  const configs = [
    { dy: 0.004, pitch: 0.14, sweepZ: -0.012, len: 0.042 },
    { dy: 0.000, pitch: 0.02, sweepZ: -0.015, len: 0.046 },
    { dy: -0.004, pitch: -0.11, sweepZ: -0.012, len: 0.040 },
  ];

  const radial = 5;
  const steps = 4;

  for (const sgn of sides) {
    const yaw = sgn * 0.24;
    const phi = 1.88;
    const anchorSurf = evalHeadPoint(
      Math.sin(phi) * Math.sin(yaw),
      Math.cos(phi),
      Math.sin(phi) * Math.cos(yaw)
    );

    for (const cfg of configs) {
      const p0 = add3(anchorSurf, [0, cfg.dy, -0.002]);
      const ringVerts = [];
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const cx = p0[0] + sgn * cfg.len * t;
        const cy = p0[1] + cfg.pitch * cfg.len * t - 0.006 * t * t;
        const cz = p0[2] + cfg.sweepZ * t;
        const r = lerp(0.00085, 0.00025, t);
        const ring = [];
        for (let j = 0; j < radial; j++) {
          const ang = (j / radial) * Math.PI * 2;
          const p = [cx, cy + Math.cos(ang) * r, cz + Math.sin(ang) * r];
          ring.push(mesh.addVert(p, [0.94, 0.88]));
        }
        ringVerts.push(ring);
      }
      for (let i = 0; i < steps - 1; i++) {
        const center = [
          (mesh.positions[ringVerts[i][0] * 3] + mesh.positions[ringVerts[i + 1][0] * 3]) * 0.5,
          p0[1],
          p0[2],
        ];
        for (let j = 0; j < radial; j++) {
          const jn = (j + 1) % radial;
          const i00 = ringVerts[i][j];
          const i10 = ringVerts[i + 1][j];
          const i11 = ringVerts[i + 1][jn];
          const i01 = ringVerts[i][jn];
          const mid = [
            (mesh.positions[i00 * 3] + mesh.positions[i11 * 3]) * 0.5,
            (mesh.positions[i00 * 3 + 1] + mesh.positions[i11 * 3 + 1]) * 0.5,
            (mesh.positions[i00 * 3 + 2] + mesh.positions[i11 * 3 + 2]) * 0.5,
          ];
          mesh.addQuad(i00, i10, i11, i01, sub3(mid, center));
        }
      }
      const tip = mesh.addVert(
        [p0[0] + sgn * cfg.len, p0[1] + cfg.pitch * cfg.len - 0.006, p0[2] + cfg.sweepZ],
        [0.94, 0.88]
      );
      const last = ringVerts[steps - 1];
      for (let j = 0; j < radial; j++) {
        mesh.addTri(tip, last[j], last[(j + 1) % radial], [sgn, 0, 0]);
      }
    }
  }

  return mesh.finalize();
}

// --- 7. CURLED TAIL ---
const TAIL_PIVOT = [0, 0.194, -0.144];

function buildTail() {
  const ctrl = [
    [0, -0.005,  0.014, 0.017, 0.017],
    [0,  0.006, -0.030, 0.016, 0.016],
    [0,  0.044, -0.068, 0.015, 0.015],
    [0,  0.098, -0.082, 0.015, 0.015],
    [0,  0.142, -0.086, 0.015, 0.015],
    [0,  0.168, -0.104, 0.016, 0.016],
    [0,  0.158, -0.128, 0.013, 0.013],
    [0,  0.146, -0.136, 0.004, 0.004],
  ];

  const samples = sampleSpline(ctrl, 18, [1, 0, 0]);
  return loftOrganicTube(
    samples,
    12,
    (frac, t) => [0.52 + frac * 0.21, 0.52 + t * 0.21],
    { capStart: true, capEnd: true }
  );
}

// --- 8. LEGS & PAWS (exact world bottom at Y = 0.000!) ---
const FRONT_LEFT_PIVOT  = [ 0.032, 0.164, 0.074];
const FRONT_RIGHT_PIVOT = [-0.032, 0.164, 0.074];
const BACK_LEFT_PIVOT   = [ 0.035, 0.158, -0.108];
const BACK_RIGHT_PIVOT  = [-0.035, 0.158, -0.108];

function buildFrontLeg(sideSign) {
  const H = 0.164;
  const ctrl = [
    [sideSign * -0.004,  0.016,  0.000, 0.025, 0.028],
    [0,                 -0.036, -0.004, 0.020, 0.022],
    [0,                 -0.092,  0.001, 0.0165, 0.0175],
    [0,                 -0.136,  0.005, 0.0155, 0.0165],
    [0,                 -0.153,  0.016, 0.0205, 0.0255],
    [0,                 -H + 0.001, 0.018, 0.017, 0.020],
  ];

  const shapeFn = (phi, t) => {
    if (t > 0.78 && Math.cos(phi) < 0) {
      return 1.0 + 0.05 * Math.cos(phi * 4.0) * smoothstep(0.78, 0.92, t);
    }
    return 1.0;
  };

  const samples = sampleSpline(ctrl, 16, [0, 0, 1], shapeFn);
  return loftOrganicTube(
    samples,
    14,
    (frac, t) => [0.02 + frac * 0.21, 0.52 + t * 0.445],
    { capStart: true, capEnd: true, flatMinY: -H }
  );
}

function buildBackLeg(sideSign) {
  const H = 0.158; // pivot Y = 0.158 -> local flat bottom at -0.158 => world Y = 0.000!
  const ctrl = [
    [sideSign * -0.009,  0.008,  0.000, 0.023, 0.031], // upper thigh neatly below black saddle!
    [0,                 -0.032,  0.014, 0.022, 0.027], // knee
    [0,                 -0.082, -0.015, 0.0175, 0.0205], // hock / ankle backward (t ~ 0.50 -> black spot!)
    [0,                 -0.126, -0.006, 0.016, 0.017], // lower shin
    [0,                 -0.146,  0.009, 0.0205, 0.0255], // paw cushion
    [0,                 -H + 0.001, 0.012, 0.017, 0.020], // sole
  ];

  // Note: in loftOrganicTube with upHint=[0,0,1] and tangent ~ -Y,
  // phi=0 (-up = -Z = BACK of leg!) corresponds to frac=0 and frac=1, while phi=PI (+Z = FRONT) is frac=0.5!
  // Wait: in paint_legs_quadrant, s=0.5 (center of Hind strip u=0.375) is where the BLACK HEEL SPOT is painted!
  // So we shift frac by +0.5 (modulo 1, or better: map `frac` with `u_center` on BACK -Z by setting upHint=[0, 0, -1]!)
  // Let's check upHint = [0, 0, -1]:
  // right = (-Y) x (-Z) = +X; up = (+X) x (-Y) = -Z!
  // With up = -Z: cUp = -cos(phi) => phi=PI (frac=0.5) is +up = -Z = BACK OF LEG!!
  // YES! Passing upHint = [0, 0, -1] puts frac = 0.5 (center of the Hind Leg UV strip x=384) squarely on the BACK (-Z) of the leg!!
  const shapeFn = (phi, t) => {
    if (t > 0.78 && Math.cos(phi) > 0) {
      // With up=-Z, front of paw (+Z) is -up -> cos(phi) > 0
      return 1.0 + 0.05 * Math.cos(phi * 4.0) * smoothstep(0.78, 0.92, t);
    }
    return 1.0;
  };

  const samples = sampleSpline(ctrl, 18, [0, 0, -1], shapeFn);
  return loftOrganicTube(
    samples,
    14,
    // Hind leg strip: u in [0.27, 0.48], v in [0.52, 0.97] (center u=0.375 is BACK of ankle/heel!)
    (frac, t) => [0.27 + frac * 0.21, 0.52 + t * 0.445],
    { capStart: true, capEnd: true, flatMinY: -H }
  );
}

// --- GLB Packager ---
function align4(n) {
  return (n + 3) & ~3;
}

function writeGlb(nodesSpec, texBuffer) {
  const parts = [];
  const bufferViews = [];
  const accessors = [];
  let offset = 0;

  function appendPart(buf, target) {
    const padded = align4(buf.length);
    const out = Buffer.alloc(padded);
    buf.copy(out);
    const idx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: buf.length,
      ...(target ? { target } : {}),
    });
    parts.push(out);
    offset += padded;
    return idx;
  }

  const texBv = appendPart(texBuffer, undefined);
  const gltfMeshes = [];
  const gltfNodes = [];

  function registerNode(spec) {
    let meshIdx;
    if (spec.meshData) {
      const m = spec.meshData;
      const posBuf = Buffer.from(m.positions.buffer, m.positions.byteOffset, m.positions.byteLength);
      const normBuf = Buffer.from(m.normals.buffer, m.normals.byteOffset, m.normals.byteLength);
      const uvBuf = Buffer.from(m.uvs.buffer, m.uvs.byteOffset, m.uvs.byteLength);
      const idxBuf = Buffer.from(m.indices.buffer, m.indices.byteOffset, m.indices.byteLength);

      const posBv = appendPart(posBuf, 34962);
      const normBv = appendPart(normBuf, 34962);
      const uvBv = appendPart(uvBuf, 34962);
      const idxBv = appendPart(idxBuf, 34963);

      const posAcc = accessors.length;
      accessors.push({
        bufferView: posBv,
        componentType: 5126,
        count: m.vertCount,
        type: 'VEC3',
        min: m.min.map((v) => Math.fround(v)),
        max: m.max.map((v) => Math.fround(v)),
      });
      const normAcc = accessors.length;
      accessors.push({ bufferView: normBv, componentType: 5126, count: m.vertCount, type: 'VEC3' });
      const uvAcc = accessors.length;
      accessors.push({ bufferView: uvBv, componentType: 5126, count: m.vertCount, type: 'VEC2' });
      const idxAcc = accessors.length;
      accessors.push({ bufferView: idxBv, componentType: 5123, count: m.indices.length, type: 'SCALAR' });

      meshIdx = gltfMeshes.length;
      gltfMeshes.push({
        name: spec.name,
        primitives: [
          {
            attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc },
            indices: idxAcc,
            material: m.materialIndex,
          },
        ],
      });
    }

    const childIndices = (spec.children || []).map(registerNode);
    const nodeIdx = gltfNodes.length;
    const nodeObj = { name: spec.name };
    if (spec.translation) nodeObj.translation = spec.translation;
    if (meshIdx !== undefined) nodeObj.mesh = meshIdx;
    if (childIndices.length > 0) nodeObj.children = childIndices;
    gltfNodes.push(nodeObj);
    return nodeIdx;
  }

  const rootIdx = registerNode(nodesSpec);

  const gltfJson = {
    asset: { version: '2.0', generator: `${MODEL_ID}_generator` },
    scene: 0,
    scenes: [{ name: 'Scene', nodes: [rootIdx] }],
    nodes: gltfNodes,
    meshes: gltfMeshes,
    materials: [
      {
        name: 'tuxedo_cat_fur',
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0.0,
          roughnessFactor: 0.80,
        },
        doubleSided: false,
      },
      {
        name: 'tuxedo_cat_gloss',
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0.04,
          roughnessFactor: 0.10,
        },
        doubleSided: false,
      },
    ],
    textures: [{ sampler: 0, source: 0 }],
    samplers: [
      {
        magFilter: 9729,
        minFilter: 9987,
        wrapS: 33071,
        wrapT: 33071,
      },
    ],
    images: [{ bufferView: texBv, mimeType: 'image/jpeg', name: 'tuxedo_cat_atlas' }],
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonChunk = Buffer.alloc(align4(jsonRaw.length), 0x20);
  jsonRaw.copy(jsonChunk);

  const binChunk = Buffer.concat(parts);
  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const glb = Buffer.alloc(totalLen);

  let p = 0;
  glb.write('glTF', p, 4, 'ascii'); p += 4;
  glb.writeUInt32LE(2, p); p += 4;
  glb.writeUInt32LE(totalLen, p); p += 4;

  glb.writeUInt32LE(jsonChunk.length, p); p += 4;
  glb.writeUInt32LE(0x4E4F534A, p); p += 4;
  jsonChunk.copy(glb, p); p += jsonChunk.length;

  glb.writeUInt32LE(binChunk.length, p); p += 4;
  glb.writeUInt32LE(0x004E4942, p); p += 4;
  binChunk.copy(glb, p);

  return glb;
}

// --- Build & Export ---
const texBuffer = fs.readFileSync(TEX_PATH);

const parts = {
  body: buildBody(),
  head: buildHead(),
  ear_left: buildEar(1),
  ear_right: buildEar(-1),
  eye_left: buildEye(1),
  eye_right: buildEye(-1),
  nose: buildNose(),
  whiskers: buildWhiskers(),
  tail: buildTail(),
  leg_front_left: buildFrontLeg(1),
  leg_front_right: buildFrontLeg(-1),
  leg_back_left: buildBackLeg(1),
  leg_back_right: buildBackLeg(-1),
};

const hierarchy = {
  name: MODEL_ID,
  children: [
    { name: 'body', meshData: parts.body },
    {
      name: 'head',
      translation: HEAD_PIVOT,
      meshData: parts.head,
      children: [
        { name: 'ear_left', meshData: parts.ear_left },
        { name: 'ear_right', meshData: parts.ear_right },
        { name: 'eye_left', meshData: parts.eye_left },
        { name: 'eye_right', meshData: parts.eye_right },
        { name: 'nose', meshData: parts.nose },
        { name: 'whiskers', meshData: parts.whiskers },
      ],
    },
    { name: 'tail', translation: TAIL_PIVOT, meshData: parts.tail },
    { name: 'leg_front_left', translation: FRONT_LEFT_PIVOT, meshData: parts.leg_front_left },
    { name: 'leg_front_right', translation: FRONT_RIGHT_PIVOT, meshData: parts.leg_front_right },
    { name: 'leg_back_left', translation: BACK_LEFT_PIVOT, meshData: parts.leg_back_left },
    { name: 'leg_back_right', translation: BACK_RIGHT_PIVOT, meshData: parts.leg_back_right },
  ],
};

// Compute world-space bbox & stats recursively
let totalTris = 0;
let meshCount = 0;
const wMin = [Infinity, Infinity, Infinity];
const wMax = [-Infinity, -Infinity, -Infinity];

function accumulateBounds(node, offset) {
  const pos = add3(offset, node.translation || [0, 0, 0]);
  if (node.meshData) {
    meshCount++;
    totalTris += node.meshData.triCount;
    for (let k = 0; k < 3; k++) {
      wMin[k] = Math.min(wMin[k], node.meshData.min[k] + pos[k]);
      wMax[k] = Math.max(wMax[k], node.meshData.max[k] + pos[k]);
    }
  }
  for (const c of node.children || []) {
    accumulateBounds(c, pos);
  }
}
accumulateBounds(hierarchy, [0, 0, 0]);

const glbBuf = writeGlb(hierarchy, texBuffer);
fs.writeFileSync(OUT_GLB, glbBuf);

console.log(`Exported GLB: ${(glbBuf.length / 1024).toFixed(1)} KB (${glbBuf.length} bytes)`);
console.log(`Magic header: ${glbBuf.subarray(0, 4).toString('utf8')}`);
console.log(`Meshes: ${meshCount}, Triangles: ${totalTris}`);
for (const [k, v] of Object.entries(parts)) {
  console.log(`  - ${k}: ${v.triCount} tris`);
}
console.log(`World BBox min: (${wMin[0].toFixed(3)}, ${wMin[1].toFixed(3)}, ${wMin[2].toFixed(3)})`);
console.log(`World BBox max: (${wMax[0].toFixed(3)}, ${wMax[1].toFixed(3)}, ${wMax[2].toFixed(3)})`);
console.log(
  `World BBox size (W x H x D): ${(wMax[0] - wMin[0]).toFixed(3)}m x ${(wMax[1] - wMin[1]).toFixed(3)}m x ${(wMax[2] - wMin[2]).toFixed(3)}m`
);
console.log(`Saved -> ${OUT_GLB}`);
