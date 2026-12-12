import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Layers/effectLayerSceneComponent';
import '@babylonjs/loaders/glTF';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { RawCubeTexture } from '@babylonjs/core/Materials/Textures/rawCubeTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Constants } from '@babylonjs/core/Engines/constants';
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader';

function fillFace(size, topRGB, botRGB) {
  const buf = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1);
    const r = Math.round(topRGB[0] + (botRGB[0] - topRGB[0]) * t);
    const g = Math.round(topRGB[1] + (botRGB[1] - topRGB[1]) * t);
    const b = Math.round(topRGB[2] + (botRGB[2] - topRGB[2]) * t);
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

function setupProceduralStudioEnv(scene) {
  const size = 32;
  const faces = [
    fillFace(size, [246, 236, 218], [168, 152, 134]), // +X
    fillFace(size, [246, 236, 218], [168, 152, 134]), // -X
    fillFace(size, [255, 250, 238], [252, 242, 222]), // +Y ceiling
    fillFace(size, [182, 132, 96], [148, 102, 72]),   // -Y warm floor bounce
    fillFace(size, [234, 246, 255], [202, 218, 228]), // +Z window
    fillFace(size, [238, 226, 206], [156, 144, 128]), // -Z back
  ];

  const envTex = new RawCubeTexture(
    scene,
    faces,
    size,
    Constants.TEXTUREFORMAT_RGBA,
    Constants.TEXTURETYPE_UNSIGNED_BYTE,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE
  );
  envTex.gammaSpace = true;
  scene.environmentTexture = envTex;
  scene.environmentIntensity = 1.05;
  return envTex;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const LED_PRESETS = {
  idle: { base: new Color3(0.08, 0.78, 0.36), emissive: new Color3(0.14, 0.95, 0.44), label: 'Idle (พร้อมชง)' },
  brewing: { base: new Color3(0.95, 0.46, 0.08), emissive: new Color3(1.0, 0.45, 0.06), label: 'Brewing (กำลังชง)' },
  ready: { base: new Color3(0.12, 0.68, 0.98), emissive: new Color3(0.18, 0.76, 1.0), label: 'Ready (พร้อมเสิร์ฟ)' },
};

async function initGallery() {
  const canvas = document.getElementById('renderCanvas');
  const drawerEl = document.getElementById('modelDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const toggleDrawerBtn = document.getElementById('toggleDrawerBtn');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const catFiltersEl = document.getElementById('catFilters');
  const modelListEl = document.getElementById('modelList');
  const activeTitleEl = document.getElementById('activeTitle');
  const activeSubtitleEl = document.getElementById('activeSubtitle');
  const statsBadgeEl = document.getElementById('statsBadge');
  const loadingOverlayEl = document.getElementById('loadingOverlay');
  const refBtn = document.getElementById('refBtn');
  const copyJsonBtn = document.getElementById('copyJsonBtn');
  const autoRotateBtn = document.getElementById('autoRotateBtn');
  const wireframeBtn = document.getElementById('wireframeBtn');
  const resetCamBtn = document.getElementById('resetCamBtn');
  const ledControlsEl = document.getElementById('ledControls');
  const ledButtons = document.querySelectorAll('[data-led]');
  const refModal = document.getElementById('refModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const refModalTitle = document.getElementById('refModalTitle');
  const refModalDesc = document.getElementById('refModalDesc');
  const refImg3q = document.getElementById('refImg3q');
  const refImgTurn = document.getElementById('refImgTurn');
  const refCardTurn = document.getElementById('refCardTurn');
  const briefLink = document.getElementById('briefLink');
  const glbLink = document.getElementById('glbLink');

  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
  });
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.125, 0.092, 0.075, 1);

  setupProceduralStudioEnv(scene);

  const camera = new ArcRotateCamera(
    'orbitCam',
    Math.PI * 0.68,
    1.12,
    1.35,
    new Vector3(0, 0.34, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.wheelPrecision = 48;
  camera.pinchPrecision = 45;
  camera.panningSensibility = 1600;
  camera.minZ = 0.02;
  camera.lowerBetaLimit = 0.15;
  camera.upperBetaLimit = Math.PI * 0.49;

  const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, 0.3), scene);
  hemi.intensity = 0.95;
  hemi.diffuse = new Color3(1.0, 0.96, 0.9);
  hemi.groundColor = new Color3(0.32, 0.25, 0.2);

  const keyLight = new DirectionalLight('keyLight', new Vector3(-0.6, -1.0, -0.7), scene);
  keyLight.intensity = 1.35;
  keyLight.diffuse = new Color3(1.0, 0.95, 0.88);

  const fillLight = new DirectionalLight('fillLight', new Vector3(0.8, -0.4, 0.7), scene);
  fillLight.intensity = 0.55;
  fillLight.diffuse = new Color3(0.86, 0.92, 1.0);

  const glow = new GlowLayer('glow', scene, { blurKernelSize: 32 });
  glow.intensity = 0.65;

  // Grounding studio pedestal disc (y <= 0)
  const stageMat = new StandardMaterial('stageMat', scene);
  stageMat.diffuseColor = new Color3(0.24, 0.19, 0.16);
  stageMat.specularColor = new Color3(0.18, 0.15, 0.12);
  const stageDisc = MeshBuilder.CreateCylinder(
    'studioStage',
    { diameter: 1.35, height: 0.04, tessellation: 48 },
    scene
  );
  stageDisc.position.y = -0.021;
  stageDisc.material = stageMat;
  stageDisc.isPickable = false;

  const rimMat = new StandardMaterial('rimMat', scene);
  rimMat.diffuseColor = new Color3(0.42, 0.33, 0.25);
  rimMat.emissiveColor = new Color3(0.08, 0.05, 0.02);
  const stageRim = MeshBuilder.CreateTorus(
    'stageRim',
    { diameter: 1.35, thickness: 0.012, tessellation: 56 },
    scene
  );
  stageRim.position.y = -0.002;
  stageRim.material = rimMat;
  stageRim.isPickable = false;

  const state = {
    catalog: null,
    selectedCategory: 'all',
    selectedModel: null,
    autoRotate: true,
    wireframe: false,
    ledMode: 'idle',
    loadedMeshes: [],
    ledMesh: null,
    frameCenter: new Vector3(0, 0.34, 0),
    frameRadius: 1.35,
    loadToken: 0,
  };

  scene.registerBeforeRender(() => {
    if (state.autoRotate) {
      camera.alpha += 0.0042;
    }
  });

  function setDrawerOpen(open) {
    drawerEl.classList.toggle('open', open);
    drawerBackdrop.classList.toggle('open', open);
  }

  toggleDrawerBtn.addEventListener('click', () => {
    setDrawerOpen(!drawerEl.classList.contains('open'));
  });
  closeDrawerBtn.addEventListener('click', () => setDrawerOpen(false));
  drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

  function applyWireframe() {
    const visited = new Set();
    for (const m of state.loadedMeshes) {
      if (m.material && !visited.has(m.material)) {
        visited.add(m.material);
        m.material.wireframe = state.wireframe;
      }
    }
    wireframeBtn.classList.toggle('active', state.wireframe);
  }

  function applyLedState(mode) {
    state.ledMode = mode;
    ledButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.led === mode);
    });
    if (!state.ledMesh || !state.ledMesh.material) return;
    const preset = LED_PRESETS[mode] || LED_PRESETS.idle;
    const mat = state.ledMesh.material;
    if ('albedoColor' in mat) mat.albedoColor = preset.base.clone();
    if ('diffuseColor' in mat) mat.diffuseColor = preset.base.clone();
    if ('emissiveColor' in mat) mat.emissiveColor = preset.emissive.clone();
  }

  function resetCamera() {
    const w = engine.getRenderWidth() || canvas.clientWidth || 1;
    const h = engine.getRenderHeight() || canvas.clientHeight || 1;
    const aspect = w / Math.max(1, h);
    const portraitZoom = aspect < 0.85 ? Math.min(1.6, 0.96 / Math.max(0.42, aspect)) : 1.0;
    camera.alpha = Math.PI * 0.68;
    camera.beta = 1.12;
    camera.target = state.frameCenter.clone();
    camera.radius = state.frameRadius * portraitZoom;
  }

  autoRotateBtn.addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    autoRotateBtn.classList.toggle('active', state.autoRotate);
  });

  wireframeBtn.addEventListener('click', () => {
    state.wireframe = !state.wireframe;
    applyWireframe();
  });

  resetCamBtn.addEventListener('click', () => {
    resetCamera();
  });

  ledButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyLedState(btn.dataset.led));
  });

  refBtn.addEventListener('click', () => {
    if (!state.selectedModel) return;
    const m = state.selectedModel;
    refModalTitle.textContent = `${m.name} (${m.id})`;
    refModalDesc.textContent = m.description || '';
    refImg3q.src = `./${m.thumbnailPath}`;
    refImg3q.alt = `${m.name} 3/4 Reference`;
    if (m.turnaroundPath) {
      refCardTurn.style.display = '';
      refImgTurn.src = `./${m.turnaroundPath}`;
      refImgTurn.alt = `${m.name} Turnaround 4-View`;
    } else {
      refCardTurn.style.display = 'none';
    }
    briefLink.href = `./${m.briefPath}`;
    glbLink.href = `./${m.glbPath}`;
    refModal.classList.add('open');
  });

  closeModalBtn.addEventListener('click', () => refModal.classList.remove('open'));
  refModal.addEventListener('click', (e) => {
    if (e.target === refModal) refModal.classList.remove('open');
  });

  copyJsonBtn.addEventListener('click', async () => {
    if (!state.selectedModel || !state.catalog) return;
    const m = state.selectedModel;
    const snippet = JSON.stringify(
      {
        repository: state.catalog.repository || 'Chayyyy05-cmd/models',
        ref: state.catalog.defaultRef || 'main',
        assets: [
          {
            id: m.id,
            source: m.glbPath,
            target: m.recommendedTarget || `assets/models/${m.category}/${m.id}.glb`,
          },
        ],
      },
      null,
      2
    );

    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(snippet);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = snippet;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      ta.remove();
    }

    const orig = copyJsonBtn.textContent;
    copyJsonBtn.textContent = copied ? 'Copied!' : 'Copy Failed';
    setTimeout(() => {
      copyJsonBtn.textContent = orig;
    }, 1800);
  });

  function clearLoadedModel() {
    state.ledMesh = null;
    for (const m of state.loadedMeshes) {
      if (m && !m.isDisposed()) {
        m.dispose(false, true);
      }
    }
    state.loadedMeshes = [];
  }

  async function selectModel(model) {
    state.selectedModel = model;
    renderModelList();
    setDrawerOpen(false);

    activeTitleEl.textContent = model.name;
    activeSubtitleEl.textContent = `${model.category} · ${model.nameTh || model.id}`;

    // Populate modal fields eagerly so ref images begin loading right away
    refModalTitle.textContent = `${model.name} (${model.id})`;
    refModalDesc.textContent = model.description || '';
    refImg3q.src = `./${model.thumbnailPath}`;
    refImg3q.alt = `${model.name} 3/4 Reference`;
    if (model.turnaroundPath) {
      refCardTurn.style.display = '';
      refImgTurn.src = `./${model.turnaroundPath}`;
      refImgTurn.alt = `${model.name} Turnaround 4-View`;
    } else {
      refCardTurn.style.display = 'none';
    }
    briefLink.href = `./${model.briefPath}`;
    glbLink.href = `./${model.glbPath}`;

    const token = ++state.loadToken;
    loadingOverlayEl.classList.add('visible');
    loadingOverlayEl.textContent = `Loading ${model.id}.glb ...`;

    clearLoadedModel();

    try {
      const res = await ImportMeshAsync(`./${model.glbPath}`, scene, { pluginExtension: '.glb' });
      if (token !== state.loadToken) {
        res.meshes.forEach((m) => m && !m.isDisposed() && m.dispose(false, true));
        return;
      }

      state.loadedMeshes = res.meshes;
      let totalTris = 0;
      let geometryMeshCount = 0;
      let minV = new Vector3(Infinity, Infinity, Infinity);
      let maxV = new Vector3(-Infinity, -Infinity, -Infinity);

      for (const m of res.meshes) {
        if (m.material && 'environmentIntensity' in m.material) {
          m.material.environmentIntensity = 1.15;
        }
        const nameLower = (m.name || '').toLowerCase();
        if (nameLower === 'led_status' || nameLower.includes('led_status')) {
          state.ledMesh = m;
        }
        if (typeof m.getTotalVertices === 'function' && m.getTotalVertices() > 0) {
          geometryMeshCount++;
          totalTris += Math.round((m.getTotalIndices() || 0) / 3);
          m.computeWorldMatrix(true);
          const bb = m.getBoundingInfo().boundingBox;
          minV = Vector3.Minimize(minV, bb.minimumWorld);
          maxV = Vector3.Maximize(maxV, bb.maximumWorld);
        }
      }

      if (!Number.isFinite(minV.x)) {
        minV = new Vector3(-0.35, 0, -0.35);
        maxV = new Vector3(0.35, 0.7, 0.35);
      }

      const size = maxV.subtract(minV);
      const center = minV.add(maxV).scale(0.5);
      const maxDim = Math.max(size.x, size.y, size.z, 0.25);
      const horizDim = Math.max(size.x, size.z, 0.4);

      // Keep pedestal smoothly fitted under minY
      const stageScale = Math.max(1.0, horizDim * 1.35) / 1.35;
      stageDisc.scaling.set(stageScale, 1, stageScale);
      stageRim.scaling.set(stageScale, 1, stageScale);
      stageDisc.position.y = minV.y - 0.022;
      stageRim.position.y = minV.y - 0.002;

      state.frameCenter = center;
      state.frameRadius = maxDim * 1.85;
      camera.lowerRadiusLimit = maxDim * 0.6;
      camera.upperRadiusLimit = maxDim * 5.0;
      resetCamera();

      applyWireframe();

      const hasLed = Boolean(state.ledMesh);
      ledControlsEl.style.display = hasLed ? 'inline-flex' : 'none';
      if (hasLed) {
        applyLedState(state.ledMode);
      }

      const statsTris = (model.stats?.triangles || totalTris).toLocaleString();
      const statsMeshes = model.stats?.meshes || geometryMeshCount;
      const statsKb = model.stats?.sizeKB ? `${model.stats.sizeKB} KB` : '';
      const dimsText = `${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)}m`;
      statsBadgeEl.textContent = [
        `${statsTris} tris`,
        `${statsMeshes} meshes`,
        statsKb,
        dimsText,
      ]
        .filter(Boolean)
        .join(' · ');

      loadingOverlayEl.classList.remove('visible');
    } catch (err) {
      console.error('Failed to load GLB:', err);
      loadingOverlayEl.textContent = `Load error: ${err.message || err}`;
    }
  }

  function renderCategoryFilters() {
    const cats = [
      { id: 'all', label: 'All' },
      ...(state.catalog.categories || []).map((c) => ({ id: c.id, label: c.label })),
    ];
    catFiltersEl.innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="chip ${state.selectedCategory === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
      )
      .join('');

    catFiltersEl.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.dataset.cat;
        renderCategoryFilters();
        renderModelList();
      });
    });
  }

  function renderModelList() {
    const allModels = state.catalog.models || [];
    const filtered =
      state.selectedCategory === 'all'
        ? allModels
        : allModels.filter((m) => m.category === state.selectedCategory);

    if (filtered.length === 0) {
      modelListEl.innerHTML = `<div class="empty-note">ยังไม่มีโมเดลในหมวดนี้ — เพิ่มโฟลเดอร์ใหม่ลงใน <code>catalog.json</code> ได้ทันที</div>`;
      return;
    }

    modelListEl.innerHTML = filtered
      .map((m) => {
        const isActive = state.selectedModel && state.selectedModel.id === m.id;
        return `
          <button type="button" class="model-card ${isActive ? 'active' : ''}" data-model-id="${escapeHtml(m.id)}">
            <img class="thumb" src="./${escapeHtml(m.thumbnailPath)}" alt="${escapeHtml(m.name)}" loading="lazy" />
            <div class="meta">
              <div class="m-name">${escapeHtml(m.name)}</div>
              <div class="m-th">${escapeHtml(m.nameTh || m.id)}</div>
              <div class="m-specs">${escapeHtml(m.category)} · ${escapeHtml(String(m.stats?.triangles || '?'))} tris · ${escapeHtml(String(m.stats?.sizeKB || '?'))} KB</div>
            </div>
          </button>
        `;
      })
      .join('');

    modelListEl.querySelectorAll('[data-model-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = allModels.find((x) => x.id === btn.dataset.modelId);
        if (target) selectModel(target);
      });
    });
  }

  try {
    const resp = await fetch('./catalog.json');
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    state.catalog = await resp.json();
    renderCategoryFilters();
    renderModelList();

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('model');
    const first =
      (requestedId && state.catalog.models.find((m) => m.id === requestedId)) ||
      state.catalog.models[0];
    if (first) {
      await selectModel(first);
    } else {
      loadingOverlayEl.textContent = 'No models found in catalog.json';
    }
  } catch (err) {
    console.error('Failed to load catalog.json:', err);
    loadingOverlayEl.textContent = `Catalog error: ${err.message || err}`;
  }

  engine.runRenderLoop(() => {
    scene.render();
  });

  window.addEventListener('resize', () => {
    engine.resize();
    if (state.loadedMeshes.length > 0) {
      const w = engine.getRenderWidth() || canvas.clientWidth || 1;
      const h = engine.getRenderHeight() || canvas.clientHeight || 1;
      const aspect = w / Math.max(1, h);
      const portraitZoom = aspect < 0.85 ? Math.min(1.6, 0.96 / Math.max(0.42, aspect)) : 1.0;
      camera.radius = state.frameRadius * portraitZoom;
    }
  });
}

initGallery();
