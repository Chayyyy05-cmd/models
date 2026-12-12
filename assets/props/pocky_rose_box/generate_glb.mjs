import fs from 'node:fs';
import path from 'node:path';

const scriptDir = path.dirname(new URL(import.meta.url).pathname);
const MODEL_ID = 'pocky_rose_box';
const TEX_PATH = path.resolve(scriptDir, 'texture.jpg');
const OUT_GLB = path.resolve(scriptDir, `${MODEL_ID}.glb`);

// Atlas size and exact pixel rects (x0, y0, x1, y1) inside texture.jpg (1024x1024)
const ATLAS = 1024;
const RECTS = {
  front: [8, 8, 396, 706],
  back: [406, 8, 794, 706],
  left: [804, 8, 906, 706],
  right: [914, 8, 1016, 706],
  top: [8, 722, 396, 834],
  bottom: [406, 722, 794, 834],
};

function uvBox(rect, inset = 1.0) {
  return {
    u0: (rect[0] + inset) / ATLAS,
    v0: (rect[1] + inset) / ATLAS,
    u1: (rect[2] - inset) / ATLAS,
    v1: (rect[3] - inset) / ATLAS,
  };
}

function norm3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function createMeshBuilder() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  function pushVert(p, n, uv) {
    const idx = positions.length / 3;
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    uvs.push(uv[0], uv[1]);
    return idx;
  }

  // Adds a triangle and automatically verifies/enforces outward CCW winding
  function addTri(p0, p1, p2, n0, n1, n2, uv0, uv1, uv2, outwardHint) {
    const e1 = sub3(p1, p0);
    const e2 = sub3(p2, p0);
    const faceN = cross3(e1, e2);
    const i0 = pushVert(p0, n0, uv0);
    const i1 = pushVert(p1, n1, uv1);
    const i2 = pushVert(p2, n2, uv2);
    if (dot3(faceN, outwardHint) >= 0) {
      indices.push(i0, i1, i2);
    } else {
      indices.push(i0, i2, i1);
    }
  }

  // Adds quad [tl, bl, br, tr] with outward CCW check
  function addQuad(pTL, pBL, pBR, pTR, nTL, nBL, nBR, nTR, uvTL, uvBL, uvBR, uvTR, outwardHint) {
    addTri(pTL, pBL, pBR, nTL, nBL, nBR, uvTL, uvBL, uvBR, outwardHint);
    addTri(pTL, pBR, pTR, nTL, nBR, nTR, uvTL, uvBR, uvTR, outwardHint);
  }

  // Flat-shaded panel quad
  function addFlatQuad(pTL, pBL, pBR, pTR, faceNormal, uv) {
    addQuad(
      pTL, pBL, pBR, pTR,
      faceNormal, faceNormal, faceNormal, faceNormal,
      [uv.u0, uv.v0], [uv.u0, uv.v1], [uv.u1, uv.v1], [uv.u1, uv.v0],
      faceNormal
    );
  }

  function finalize() {
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i], y = positions[i + 1], z = positions[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      triCount: indices.length / 3,
      vertCount: positions.length / 3,
    };
  }

  return { addTri, addQuad, addFlatQuad, finalize };
}

function buildBoxBody() {
  // W=0.090, H=0.162, D=0.026 -> body goes Y=0.000..0.1616, top_flap sits 0.1612..0.1620
  const hw = 0.045;
  const hd = 0.013;
  const y0 = 0.0;
  const y1 = 0.1616;
  const b = 0.0018; // 1.8mm rounded bevel

  const ix = hw - b;
  const iz = hd - b;
  const iy0 = y0 + b;
  const iy1 = y1 - b;

  const uvF = uvBox(RECTS.front);
  const uvB = uvBox(RECTS.back);
  const uvL = uvBox(RECTS.left);
  const uvR = uvBox(RECTS.right);
  const uvT = uvBox(RECTS.top);
  const uvBo = uvBox(RECTS.bottom);

  const mb = createMeshBuilder();

  // 1. Six main flat panels (12 tris)
  // Front (+Z): viewer looks from +Z toward -Z (-X left, +X right, +Y up)
  mb.addFlatQuad([-ix, iy1, hd], [-ix, iy0, hd], [ix, iy0, hd], [ix, iy1, hd], [0, 0, 1], uvF);
  // Back (-Z): viewer looks from -Z toward +Z (+X left, -X right, +Y up)
  mb.addFlatQuad([ix, iy1, -hd], [ix, iy0, -hd], [-ix, iy0, -hd], [-ix, iy1, -hd], [0, 0, -1], uvB);
  // Right (+X): viewer looks from +X toward -X (+Z left, -Z right, +Y up)
  mb.addFlatQuad([hw, iy1, iz], [hw, iy0, iz], [hw, iy0, -iz], [hw, iy1, -iz], [1, 0, 0], uvR);
  // Left (-X): viewer looks from -X toward +X (-Z left, +Z right, +Y up)
  mb.addFlatQuad([-hw, iy1, -iz], [-hw, iy0, -iz], [-hw, iy0, iz], [-hw, iy1, iz], [-1, 0, 0], uvL);
  // Top (+Y): viewer looks down (-X left, +X right, -Z top, +Z bottom)
  mb.addFlatQuad([-ix, y1, -iz], [-ix, y1, iz], [ix, y1, iz], [ix, y1, -iz], [0, 1, 0], uvT);
  // Bottom (-Y): viewer looks up (-X left, +X right, +Z top, -Z bottom)
  mb.addFlatQuad([-ix, y0, iz], [-ix, y0, -iz], [ix, y0, -iz], [ix, y0, iz], [0, -1, 0], uvBo);

  // 2. Smooth 2-segment rounded bevels on all 12 edges (12 * 4 = 48 tris)
  // Helper builds 2-step arc between edge side A (normal nA) and side B (normal nB)
  // along segment P_start -> P_end, sampling UVs smoothly from panel A edge!
  function addBevelEdge(c0, c1, nA, nB, uvA0, uvA1) {
    const steps = 2;
    const pts = [];
    const nrms = [];
    for (let s = 0; s <= steps; s++) {
      const ang = (s / steps) * (Math.PI / 2);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const dir = norm3([
        nA[0] * ca + nB[0] * sa,
        nA[1] * ca + nB[1] * sa,
        nA[2] * ca + nB[2] * sa,
      ]);
      nrms.push(dir);
      pts.push([
        [c0[0] + dir[0] * b, c0[1] + dir[1] * b, c0[2] + dir[2] * b],
        [c1[0] + dir[0] * b, c1[1] + dir[1] * b, c1[2] + dir[2] * b],
      ]);
    }
    const hint = norm3([nA[0] + nB[0], nA[1] + nB[1], nA[2] + nB[2]]);
    for (let s = 0; s < steps; s++) {
      mb.addQuad(
        pts[s][0], pts[s][1], pts[s + 1][1], pts[s + 1][0],
        nrms[s], nrms[s], nrms[s + 1], nrms[s + 1],
        uvA0, uvA1, uvA1, uvA0,
        hint
      );
    }
  }

  // 4 Vertical edges
  addBevelEdge([-ix, iy1, iz], [-ix, iy0, iz], [0, 0, 1], [-1, 0, 0], [uvF.u0, uvF.v0], [uvF.u0, uvF.v1]); // Front-Left
  addBevelEdge([ix, iy1, iz], [ix, iy0, iz], [0, 0, 1], [1, 0, 0], [uvF.u1, uvF.v0], [uvF.u1, uvF.v1]);   // Front-Right
  addBevelEdge([ix, iy1, -iz], [ix, iy0, -iz], [0, 0, -1], [1, 0, 0], [uvB.u0, uvB.v0], [uvB.u0, uvB.v1]); // Back-Right
  addBevelEdge([-ix, iy1, -iz], [-ix, iy0, -iz], [0, 0, -1], [-1, 0, 0], [uvB.u1, uvB.v0], [uvB.u1, uvB.v1]); // Back-Left

  // 4 Top horizontal edges
  addBevelEdge([-ix, iy1, iz], [ix, iy1, iz], [0, 0, 1], [0, 1, 0], [uvF.u0, uvF.v0], [uvF.u1, uvF.v0]);   // Top-Front
  addBevelEdge([ix, iy1, -iz], [-ix, iy1, -iz], [0, 0, -1], [0, 1, 0], [uvB.u0, uvB.v0], [uvB.u1, uvB.v0]); // Top-Back
  addBevelEdge([ix, iy1, iz], [ix, iy1, -iz], [1, 0, 0], [0, 1, 0], [uvR.u0, uvR.v0], [uvR.u1, uvR.v0]);   // Top-Right
  addBevelEdge([-ix, iy1, -iz], [-ix, iy1, iz], [-1, 0, 0], [0, 1, 0], [uvL.u0, uvL.v0], [uvL.u1, uvL.v0]); // Top-Left

  // 4 Bottom horizontal edges
  addBevelEdge([-ix, iy0, iz], [ix, iy0, iz], [0, 0, 1], [0, -1, 0], [uvF.u0, uvF.v1], [uvF.u1, uvF.v1]);   // Bot-Front
  addBevelEdge([ix, iy0, -iz], [-ix, iy0, -iz], [0, 0, -1], [0, -1, 0], [uvB.u0, uvB.v1], [uvB.u1, uvB.v1]); // Bot-Back
  addBevelEdge([ix, iy0, iz], [ix, iy0, -iz], [1, 0, 0], [0, -1, 0], [uvR.u0, uvR.v1], [uvR.u1, uvR.v1]);   // Bot-Right
  addBevelEdge([-ix, iy0, -iz], [-ix, iy0, iz], [-1, 0, 0], [0, -1, 0], [uvL.u0, uvL.v1], [uvL.u1, uvL.v1]); // Bot-Left

  // 3. Eight 2-step spherical corner patches matching the 2-step bevel arcs (8 * 4 = 32 tris)
  const corners = [
    { c: [-ix, iy1, iz], sx: -1, sy: 1, sz: 1, uv: [uvF.u0, uvF.v0] },
    { c: [ix, iy1, iz], sx: 1, sy: 1, sz: 1, uv: [uvF.u1, uvF.v0] },
    { c: [ix, iy1, -iz], sx: 1, sy: 1, sz: -1, uv: [uvB.u0, uvB.v0] },
    { c: [-ix, iy1, -iz], sx: -1, sy: 1, sz: -1, uv: [uvB.u1, uvB.v0] },
    { c: [-ix, iy0, iz], sx: -1, sy: -1, sz: 1, uv: [uvF.u0, uvF.v1] },
    { c: [ix, iy0, iz], sx: 1, sy: -1, sz: 1, uv: [uvF.u1, uvF.v1] },
    { c: [ix, iy0, -iz], sx: 1, sy: -1, sz: -1, uv: [uvB.u0, uvB.v1] },
    { c: [-ix, iy0, -iz], sx: -1, sy: -1, sz: -1, uv: [uvB.u1, uvB.v1] },
  ];

  const s45 = Math.SQRT1_2;
  for (const { c, sx, sy, sz, uv } of corners) {
    // 6 vertices on octant: 3 main axes + 3 edge midpoints (matching bevel step 1!)
    const nX = [sx, 0, 0];
    const nY = [0, sy, 0];
    const nZ = [0, 0, sz];
    const nXY = [sx * s45, sy * s45, 0];
    const nXZ = [sx * s45, 0, sz * s45];
    const nYZ = [0, sy * s45, sz * s45];
    const p = (n) => [c[0] + n[0] * b, c[1] + n[1] * b, c[2] + n[2] * b];
    const hint = norm3([sx, sy, sz]);

    // 4 triangles seamlessly stitching the 2-step corner:
    // outer 3 corner-edge tris + center triangle (nXY, nYZ, nXZ)
    mb.addTri(p(nX), p(nXY), p(nXZ), nX, nXY, nXZ, uv, uv, uv, hint);
    mb.addTri(p(nY), p(nYZ), p(nXY), nY, nYZ, nXY, uv, uv, uv, hint);
    mb.addTri(p(nZ), p(nXZ), p(nYZ), nZ, nXZ, nYZ, uv, uv, uv, hint);
    mb.addTri(p(nXY), p(nYZ), p(nXZ), nXY, nYZ, nXZ, uv, uv, uv, hint);
  }

  return mb.finalize();
}

function buildTopFlap() {
  // Subtle folded top tuck-flap lid sitting cleanly on top of box_body (Y = 0.1613 .. 0.1620)
  // Leaves box_body footprint 0.090 x 0.026 exact while bringing max Y to exact 0.1620!
  const hw = 0.0422;
  const hd = 0.0102;
  const y0 = 0.1613;
  const y1 = 0.1620;

  const uvT = uvBox(RECTS.top, 2.0);
  // Sample thin border from top panel edges for flap side walls
  const uvEdgeTop = { u0: uvT.u0, v0: uvT.v0, u1: uvT.u1, v1: uvT.v0 + 0.004 };
  const uvEdgeBot = { u0: uvT.u0, v0: uvT.v1 - 0.004, u1: uvT.u1, v1: uvT.v1 };
  const uvEdgeL = { u0: uvT.u0, v0: uvT.v0, u1: uvT.u0 + 0.004, v1: uvT.v1 };
  const uvEdgeR = { u0: uvT.u1 - 0.004, v0: uvT.v0, u1: uvT.u1, v1: uvT.v1 };

  const mb = createMeshBuilder();
  // Top face (+Y)
  mb.addFlatQuad([-hw, y1, -hd], [-hw, y1, hd], [hw, y1, hd], [hw, y1, -hd], [0, 1, 0], uvT);
  // Front wall (+Z)
  mb.addFlatQuad([-hw, y1, hd], [-hw, y0, hd], [hw, y0, hd], [hw, y1, hd], [0, 0, 1], uvEdgeBot);
  // Back wall (-Z)
  mb.addFlatQuad([hw, y1, -hd], [hw, y0, -hd], [-hw, y0, -hd], [-hw, y1, -hd], [0, 0, -1], uvEdgeTop);
  // Right wall (+X)
  mb.addFlatQuad([hw, y1, hd], [hw, y0, hd], [hw, y0, -hd], [hw, y1, -hd], [1, 0, 0], uvEdgeR);
  // Left wall (-X)
  mb.addFlatQuad([-hw, y1, -hd], [-hw, y0, -hd], [-hw, y0, hd], [-hw, y1, hd], [-1, 0, 0], uvEdgeL);
  // Bottom cap (-Y)
  mb.addFlatQuad([-hw, y0, hd], [-hw, y0, -hd], [hw, y0, -hd], [hw, y0, hd], [0, -1, 0], uvT);

  return mb.finalize();
}

function align4(n) {
  return (n + 3) & ~3;
}

function buildGlb(meshes, texBuffer) {
  // Pack BIN chunk: [texBuffer] + [for each mesh: pos, norm, uv, idx] (each 4-byte aligned)
  const parts = [];
  const bufferViews = [];
  const accessors = [];
  let offset = 0;

  function appendPart(buf, target) {
    const paddedLen = align4(buf.length);
    const out = Buffer.alloc(paddedLen);
    buf.copy(out);
    const bvIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: buf.length,
      ...(target ? { target } : {}),
    });
    parts.push(out);
    offset += paddedLen;
    return bvIdx;
  }

  const texViewIdx = appendPart(texBuffer, undefined);

  const gltfMeshes = [];
  const gltfNodes = [];

  for (const m of meshes) {
    const posBuf = Buffer.from(m.data.positions.buffer, m.data.positions.byteOffset, m.data.positions.byteLength);
    const normBuf = Buffer.from(m.data.normals.buffer, m.data.normals.byteOffset, m.data.normals.byteLength);
    const uvBuf = Buffer.from(m.data.uvs.buffer, m.data.uvs.byteOffset, m.data.uvs.byteLength);
    const idxBuf = Buffer.from(m.data.indices.buffer, m.data.indices.byteOffset, m.data.indices.byteLength);

    const posBv = appendPart(posBuf, 34962); // ARRAY_BUFFER
    const normBv = appendPart(normBuf, 34962);
    const uvBv = appendPart(uvBuf, 34962);
    const idxBv = appendPart(idxBuf, 34963); // ELEMENT_ARRAY_BUFFER

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBv,
      componentType: 5126, // FLOAT
      count: m.data.vertCount,
      type: 'VEC3',
      min: m.data.min.map((v) => Math.fround(v)),
      max: m.data.max.map((v) => Math.fround(v)),
    });

    const normAcc = accessors.length;
    accessors.push({
      bufferView: normBv,
      componentType: 5126,
      count: m.data.vertCount,
      type: 'VEC3',
    });

    const uvAcc = accessors.length;
    accessors.push({
      bufferView: uvBv,
      componentType: 5126,
      count: m.data.vertCount,
      type: 'VEC2',
    });

    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxBv,
      componentType: 5123, // UNSIGNED_SHORT
      count: m.data.indices.length,
      type: 'SCALAR',
    });

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: m.name,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            TEXCOORD_0: uvAcc,
          },
          indices: idxAcc,
          material: 0,
        },
      ],
    });

    gltfNodes.push({
      name: m.name,
      mesh: meshIdx,
    });
  }

  const rootNodeIdx = gltfNodes.length;
  gltfNodes.push({
    name: MODEL_ID,
    children: gltfNodes.map((_, i) => i),
  });

  const gltfJson = {
    asset: {
      version: '2.0',
      generator: `${MODEL_ID}_generator`,
    },
    scene: 0,
    scenes: [{ name: 'Scene', nodes: [rootNodeIdx] }],
    nodes: gltfNodes,
    meshes: gltfMeshes,
    materials: [
      {
        name: `${MODEL_ID}_cardboard_mat`,
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0.0,
          roughnessFactor: 0.42,
        },
        doubleSided: false,
      },
    ],
    textures: [{ sampler: 0, source: 0 }],
    samplers: [
      {
        magFilter: 9729, // LINEAR
        minFilter: 9987, // LINEAR_MIPMAP_LINEAR
        wrapS: 33071,    // CLAMP_TO_EDGE
        wrapT: 33071,
      },
    ],
    images: [
      {
        bufferView: texViewIdx,
        mimeType: 'image/jpeg',
        name: `${MODEL_ID}_atlas`,
      },
    ],
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonPadLen = align4(jsonRaw.length);
  const jsonChunk = Buffer.alloc(jsonPadLen, 0x20); // space padded
  jsonRaw.copy(jsonChunk);

  const binChunk = Buffer.concat(parts);
  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const glb = Buffer.alloc(totalLen);

  let p = 0;
  glb.write('glTF', p, 4, 'ascii'); p += 4;
  glb.writeUInt32LE(2, p); p += 4;
  glb.writeUInt32LE(totalLen, p); p += 4;

  glb.writeUInt32LE(jsonChunk.length, p); p += 4;
  glb.writeUInt32LE(0x4E4F534A, p); p += 4; // JSON
  jsonChunk.copy(glb, p); p += jsonChunk.length;

  glb.writeUInt32LE(binChunk.length, p); p += 4;
  glb.writeUInt32LE(0x004E4942, p); p += 4; // BIN\0
  binChunk.copy(glb, p);

  return glb;
}

const texBuffer = fs.readFileSync(TEX_PATH);
const boxBody = buildBoxBody();
const topFlap = buildTopFlap();
const glbBuf = buildGlb(
  [
    { name: 'box_body', data: boxBody },
    { name: 'top_flap', data: topFlap },
  ],
  texBuffer
);

fs.writeFileSync(OUT_GLB, glbBuf);

const minB = [
  Math.min(boxBody.min[0], topFlap.min[0]),
  Math.min(boxBody.min[1], topFlap.min[1]),
  Math.min(boxBody.min[2], topFlap.min[2]),
];
const maxB = [
  Math.max(boxBody.max[0], topFlap.max[0]),
  Math.max(boxBody.max[1], topFlap.max[1]),
  Math.max(boxBody.max[2], topFlap.max[2]),
];
const totalTris = boxBody.triCount + topFlap.triCount;

console.log(`Exported GLB: ${(glbBuf.length / 1024).toFixed(1)} KB (${glbBuf.length} bytes)`);
console.log(`Magic header: ${glbBuf.subarray(0, 4).toString('utf8')}`);
console.log(`Meshes: 2 (box_body: ${boxBody.triCount} tris, top_flap: ${topFlap.triCount} tris)`);
console.log(`Triangles: ${totalTris}`);
console.log(`BBox min: (${minB[0].toFixed(3)}, ${minB[1].toFixed(3)}, ${minB[2].toFixed(3)})`);
console.log(`BBox max: (${maxB[0].toFixed(3)}, ${maxB[1].toFixed(3)}, ${maxB[2].toFixed(3)})`);
console.log(
  `BBox size (W x H x D): ${(maxB[0] - minB[0]).toFixed(3)}m x ${(maxB[1] - minB[1]).toFixed(3)}m x ${(maxB[2] - minB[2]).toFixed(3)}m`
);
console.log(`Saved -> ${OUT_GLB}`);
