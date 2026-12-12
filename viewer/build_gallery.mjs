import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const viewerDir = path.join(rootDir, 'viewer');
const entryFile = path.join(viewerDir, 'src', 'gallery.js');
const siteDir = path.join(rootDir, '_site');
const bundleOut = path.join(siteDir, 'gallery.bundle.js');

fs.rmSync(siteDir, { recursive: true, force: true });
fs.mkdirSync(siteDir, { recursive: true });

await esbuild.build({
  entryPoints: [entryFile],
  bundle: true,
  minify: true,
  sourcemap: false,
  format: 'iife',
  target: ['es2020'],
  outfile: bundleOut,
});

execFileSync('node', ['--check', bundleOut], { stdio: 'inherit' });
const bundleCode = fs.readFileSync(bundleOut, 'utf8');
fs.rmSync(bundleOut, { force: true });

// Copy catalog.json and assets/ into _site/
const catalogSrc = path.join(rootDir, 'catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogSrc, 'utf8'));
fs.copyFileSync(catalogSrc, path.join(siteDir, 'catalog.json'));

const assetsSrc = path.join(rootDir, 'assets');
if (fs.existsSync(assetsSrc)) {
  fs.cpSync(assetsSrc, path.join(siteDir, 'assets'), { recursive: true });
}
fs.writeFileSync(path.join(siteDir, '.nojekyll'), '');

const html = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#1e1510" />
  <link rel="icon" href="data:," />
  <title>3D Model Gallery — Chayyyy05-cmd/models</title>
  <style>
    :root {
      --bg: #1e1510;
      --panel: rgba(34, 24, 18, 0.92);
      --panel-solid: #241913;
      --border: rgba(245, 184, 92, 0.22);
      --text: #fef3c7;
      --muted: #cbbba8;
      --accent: #f59e0b;
      --accent-soft: rgba(245, 158, 11, 0.16);
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Thai', sans-serif;
    }
    .app-shell {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      grid-template-columns: 276px minmax(0, 1fr);
      width: 100%;
      max-width: 100vw;
      height: 100dvh;
      overflow: hidden;
    }
    .topbar {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      padding: 8px 14px;
      background: var(--panel-solid);
      border-bottom: 1px solid var(--border);
      z-index: 30;
    }
    .top-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
    }
    .title-wrap {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
    }
    .active-title {
      font-size: 14px;
      font-weight: 800;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #fffbeb;
    }
    .active-sub {
      font-size: 11px;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .top-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.05);
      color: var(--text);
      border-radius: 9px;
      padding: 6px 11px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }
    .btn:hover { background: rgba(245, 158, 11, 0.14); border-color: rgba(245, 184, 92, 0.45); }
    .btn.primary { background: var(--accent); color: #1f140d; border-color: #fbbf24; }
    .btn.primary:hover { background: #fbbf24; }
    .btn.active { background: var(--accent-soft); border-color: var(--accent); color: #fcd34d; }
    .drawer-toggle { display: none; }
    .drawer-close { display: none; }

    .drawer {
      background: var(--panel-solid);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      min-height: 0;
      z-index: 40;
    }
    .drawer-head {
      padding: 10px 12px 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #fcd34d;
    }
    .cat-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 4px 12px 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    }
    .chip {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
      color: var(--muted);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .chip.active {
      background: var(--accent);
      color: #1c120b;
      border-color: var(--accent);
    }
    .model-list {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .model-card {
      appearance: none;
      width: 100%;
      text-align: left;
      display: grid;
      grid-template-columns: 58px 1fr;
      gap: 10px;
      align-items: center;
      padding: 8px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.03);
      color: var(--text);
      cursor: pointer;
    }
    .model-card.active {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .model-card .thumb {
      width: 58px;
      height: 58px;
      border-radius: 8px;
      object-fit: cover;
      background: #140e0a;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .model-card .meta { min-width: 0; }
    .model-card .m-name {
      font-size: 12.5px;
      font-weight: 800;
      color: #fffbeb;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .model-card .m-th {
      font-size: 11px;
      color: #fcd34d;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .model-card .m-specs {
      font-size: 10.5px;
      color: var(--muted);
      margin-top: 3px;
    }
    .empty-note {
      font-size: 12px;
      color: var(--muted);
      padding: 16px 8px;
      line-height: 1.5;
    }

    .stage-wrap {
      position: relative;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      max-width: 100%;
      overflow: hidden;
      background: radial-gradient(circle at 50% 42%, #31241c 0%, #17100c 100%);
    }
    #renderCanvas {
      width: 100%;
      height: 100%;
      display: block;
      outline: none;
      touch-action: none;
    }
    .stats-pill {
      position: absolute;
      top: 10px;
      left: 12px;
      padding: 5px 10px;
      border-radius: 999px;
      background: rgba(24, 17, 13, 0.78);
      border: 1px solid var(--border);
      font-size: 11px;
      font-weight: 600;
      color: #fde68a;
      pointer-events: none;
      max-width: calc(100% - 24px);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .loading-overlay {
      position: absolute;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(20, 14, 10, 0.6);
      font-size: 13px;
      font-weight: 700;
      color: #fcd34d;
      pointer-events: none;
      z-index: 15;
    }
    .loading-overlay.visible { display: flex; }

    .controls-dock {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: max(10px, env(safe-area-inset-bottom, 10px));
      width: fit-content;
      max-width: calc(100% - 20px);
      margin-inline: auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 10px;
      border-radius: 14px;
      background: var(--panel);
      border: 1px solid var(--border);
      backdrop-filter: blur(8px);
      z-index: 20;
    }
    .led-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding-left: 6px;
      border-left: 1px solid rgba(255, 255, 255, 0.14);
    }
    .led-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      margin-right: 2px;
    }
    .backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      z-index: 35;
    }

    /* Modal */
    .modal-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(12, 8, 6, 0.8);
      z-index: 60;
      align-items: center;
      justify-content: center;
      padding: 14px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-card {
      width: 100%;
      max-width: 780px;
      max-height: 90dvh;
      overflow-y: auto;
      background: #231812;
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px;
    }
    .modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 8px;
    }
    .modal-head h2 {
      margin: 0;
      font-size: 16px;
      color: #fffbeb;
    }
    .modal-desc {
      margin: 0 0 12px 0;
      font-size: 12.5px;
      color: var(--muted);
      line-height: 1.5;
    }
    .ref-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 12px;
    }
    .ref-item {
      background: #17100c;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      padding: 8px;
    }
    .ref-cap {
      font-size: 11px;
      font-weight: 700;
      color: #fcd34d;
      margin-bottom: 6px;
    }
    .ref-item img {
      width: 100%;
      height: auto;
      display: block;
      border-radius: 6px;
      object-fit: contain;
      max-height: 280px;
      background: #120c09;
    }
    .modal-links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    .modal-links a {
      text-decoration: none;
      font-size: 12px;
      font-weight: 700;
      color: #1f140d;
      background: #fcd34d;
      padding: 6px 12px;
      border-radius: 8px;
    }

    /* Mobile / narrow or short landscape */
    @media (max-width: 780px), (max-height: 480px) {
      .app-shell {
        grid-template-columns: minmax(0, 1fr);
      }
      .drawer-toggle, .drawer-close { display: inline-flex; }
      .drawer {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        width: min(300px, 84vw);
        transform: translateX(-105%);
        transition: transform 0.2s ease-out;
        box-shadow: 12px 0 30px rgba(0, 0, 0, 0.55);
      }
      .drawer.open { transform: translateX(0); }
      .backdrop.open { display: block; }
      .topbar { padding: 7px 10px; }
      .btn { padding: 5px 9px; font-size: 11px; }
      .controls-dock {
        padding: 5px 8px;
        gap: 4px;
        bottom: max(6px, env(safe-area-inset-bottom, 6px));
      }
      .led-group {
        border-left: none;
        padding-left: 0;
      }
      .stats-pill {
        top: 6px;
        left: 8px;
        font-size: 10px;
        padding: 4px 8px;
      }
    }

    @media (max-width: 480px) {
      .topbar { padding: 6px 8px; gap: 6px; }
      .top-left { gap: 6px; }
      .top-actions { gap: 4px; }
      .btn { padding: 5px 7px; font-size: 10.5px; }
      .active-title { font-size: 12.5px; }
      .active-sub { font-size: 10px; }
      .led-group {
        width: 100%;
        justify-content: center;
      }
    }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="topbar">
      <div class="top-left">
        <button id="toggleDrawerBtn" type="button" class="btn drawer-toggle">Models (${catalog.models.length})</button>
        <div class="title-wrap">
          <div id="activeTitle" class="active-title">3D Model Gallery</div>
          <div id="activeSubtitle" class="active-sub">Chayyyy05-cmd/models</div>
        </div>
      </div>
      <div class="top-actions">
        <button id="refBtn" type="button" class="btn">Ref Images</button>
        <button id="copyJsonBtn" type="button" class="btn primary">Copy models.json</button>
      </div>
    </header>

    <div id="drawerBackdrop" class="backdrop"></div>
    <aside id="modelDrawer" class="drawer" aria-label="Model Catalog">
      <div class="drawer-head">
        <span>Model Catalog (${catalog.models.length})</span>
        <button id="closeDrawerBtn" type="button" class="btn drawer-close">Close</button>
      </div>
      <div id="catFilters" class="cat-filters"></div>
      <div id="modelList" class="model-list"></div>
    </aside>

    <main class="stage-wrap">
      <canvas id="renderCanvas"></canvas>
      <div id="statsBadge" class="stats-pill">Loading catalog...</div>
      <div id="loadingOverlay" class="loading-overlay visible">Loading 3D Model...</div>

      <div class="controls-dock">
        <button id="autoRotateBtn" type="button" class="btn active">Auto-Rotate</button>
        <button id="wireframeBtn" type="button" class="btn">Wireframe</button>
        <button id="resetCamBtn" type="button" class="btn">Reset View</button>
        <div id="ledControls" class="led-group" style="display:none;">
          <span class="led-label">LED:</span>
          <button type="button" class="btn active" data-led="idle">Idle</button>
          <button type="button" class="btn" data-led="brewing">Brewing</button>
          <button type="button" class="btn" data-led="ready">Ready</button>
        </div>
      </div>
    </main>
  </div>

  <div id="refModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="refModalTitle">
    <div class="modal-card">
      <div class="modal-head">
        <h2 id="refModalTitle">Reference Images</h2>
        <button id="closeModalBtn" type="button" class="btn">Close</button>
      </div>
      <p id="refModalDesc" class="modal-desc"></p>
      <div class="ref-grid">
        <div class="ref-item">
          <div class="ref-cap">Mode A — 3/4 Hero Reference</div>
          <img id="refImg3q" src="" alt="3/4 Reference" />
        </div>
        <div id="refCardTurn" class="ref-item">
          <div class="ref-cap">Mode B — 4-View Turnaround Sheet</div>
          <img id="refImgTurn" src="" alt="Turnaround Reference" />
        </div>
      </div>
      <div class="modal-links">
        <a id="briefLink" href="#" target="_blank" rel="noopener">Open brief.md</a>
        <a id="glbLink" href="#" download>Download .glb</a>
      </div>
    </div>
  </div>

  <script>${bundleCode}</script>
</body>
</html>
`;

fs.writeFileSync(path.join(siteDir, 'index.html'), html);
const htmlKB = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built 3D Model Gallery -> ${path.join(siteDir, 'index.html')} (${htmlKB} KB)`);
