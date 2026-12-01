const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%235b6cf5'/%3E%3Cpath d='M9 23V9l14 14V9' stroke='white' stroke-width='2.5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

const THEME_VARIABLES = `
  :root {
    --bg: #0a0c11;
    --bg-elev: #0f1219;
    --surface: #121620;
    --surface-2: #161b26;
    --surface-3: #1c2230;
    --border: #232a39;
    --border-strong: #313a4d;
    --text: #e8ecf4;
    --text-2: #c3cad8;
    --muted: #8791a5;
    --muted-2: #677187;
    --accent: #7c8cff;
    --accent-2: #5b6cf5;
    --accent-soft: rgba(124, 140, 255, 0.12);
    --success: #34d3a1;
    --success-soft: rgba(52, 211, 161, 0.12);
    --warning: #f2b34c;
    --danger: #f06e6e;
    --danger-soft: rgba(240, 110, 110, 0.12);
    --radius: 14px;
    --radius-sm: 9px;
    --shadow: 0 22px 55px -24px rgba(0, 0, 0, 0.65);
    --font: "Inter", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    --mono: "SFMono-Regular", ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace;
  }
`;

const BASE_RESET = `
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font);
    font-size: 14px;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }
  body::before {
    content: "";
    position: fixed;
    inset: 0;
    background: radial-gradient(900px 520px at 78% -12%, rgba(124, 140, 255, 0.09), transparent 62%);
    pointer-events: none;
    z-index: 0;
  }
  ::selection { background: rgba(124, 140, 255, 0.3); }
  button, input, select, textarea { font: inherit; }
  a { color: inherit; }
  h1, h2, h3, p { margin: 0; }
  svg { display: block; }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

export function dashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="color-scheme" content="dark" />
  <title>Control Panel · Nexus</title>
  <link rel="icon" href="${FAVICON}" />
  <style>
    ${THEME_VARIABLES}
    ${BASE_RESET}

    .shell {
      position: relative;
      z-index: 1;
      display: grid;
      grid-template-columns: 252px minmax(0, 1fr);
      min-height: 100vh;
    }

    /* Sidebar */
    .sidebar {
      position: sticky;
      top: 0;
      display: flex;
      flex-direction: column;
      height: 100vh;
      padding: 22px 14px;
      background: rgba(13, 16, 23, 0.86);
      border-right: 1px solid var(--border);
      backdrop-filter: blur(14px);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 2px 8px 20px;
    }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 11px;
      background: linear-gradient(135deg, var(--accent), #4d5be6);
      box-shadow: 0 8px 24px -8px rgba(91, 108, 245, 0.8);
      flex: none;
    }
    .brand-mark svg { width: 20px; height: 20px; stroke: #fff; fill: none; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
    .brand-text { display: flex; flex-direction: column; min-width: 0; }
    .brand-name { font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
    .brand-tag { font-size: 10.5px; color: var(--muted-2); letter-spacing: 0.02em; }

    .side-nav { display: flex; flex-direction: column; gap: 2px; }
    .nav-label {
      padding: 0 10px;
      margin: 16px 0 6px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted-2);
    }
    .nav-label:first-child { margin-top: 2px; }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      border-radius: 8px;
      color: var(--text-2);
      font-size: 12.5px;
      font-weight: 500;
      text-decoration: none;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .nav-link svg { width: 15px; height: 15px; flex: none; stroke: currentColor; fill: none; stroke-width: 1.7; opacity: 0.72; }
    .nav-link:hover { background: var(--surface-2); color: var(--text); }
    .nav-link.active { background: var(--accent-soft); color: #c8d0ff; }
    .nav-link.active svg { opacity: 1; stroke: var(--accent); }

    .sidebar-footer {
      margin-top: auto;
      padding: 16px 4px 2px;
      border-top: 1px solid var(--border);
    }
    .connection { display: flex; align-items: center; gap: 8px; padding: 4px 7px; font-size: 11.5px; color: var(--muted); }
    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--muted);
      box-shadow: 0 0 0 3px rgba(135, 145, 165, 0.1);
      flex: none;
    }
    .status-dot.online { background: var(--success); box-shadow: 0 0 0 3px var(--success-soft); }
    .status-dot.offline { background: var(--danger); box-shadow: 0 0 0 3px var(--danger-soft); }
    .secure-note {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-top: 10px;
      padding: 0 7px;
      font-size: 10.5px;
      color: var(--muted-2);
    }
    .secure-note svg { width: 12px; height: 12px; stroke: currentColor; fill: none; stroke-width: 1.8; }

    /* Main frame */
    .main { display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 15px 32px;
      background: rgba(10, 12, 17, 0.82);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(16px);
    }
    .topbar-heading { min-width: 0; }
    .topbar-eyebrow {
      display: block;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted-2);
    }
    .topbar-title { font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
    .topbar-sub { display: block; margin-top: 1px; font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .topbar-actions { display: flex; align-items: center; gap: 8px; flex: none; }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--surface-2);
      font-size: 11.5px;
      font-weight: 500;
      color: var(--text-2);
    }
    .pill .status-dot { width: 6px; height: 6px; box-shadow: none; }
    .pill.is-online { border-color: rgba(52, 211, 161, 0.3); color: #93e9cd; background: rgba(52, 211, 161, 0.08); }
    .pill.is-offline { border-color: rgba(240, 110, 110, 0.3); color: #ffb0b0; background: rgba(240, 110, 110, 0.08); }

    .content {
      width: 100%;
      max-width: 1240px;
      margin: 0 auto;
      padding: 30px 32px 40px;
    }

    /* Sections and panels */
    .section { margin-bottom: 26px; scroll-margin-top: 88px; }
    .section-head { margin-bottom: 12px; }
    .section-head h2 { font-size: 15.5px; font-weight: 650; letter-spacing: -0.01em; }
    .section-head p { margin-top: 3px; font-size: 12px; color: var(--muted); }
    .panel {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.015), transparent 120px), var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    .panel-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      padding: 17px 20px;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .panel-head h3 { font-size: 13px; font-weight: 600; }
    .panel-head p { margin-top: 2px; font-size: 11.5px; color: var(--muted); }
    .panel-body { padding: 20px; }

    /* Metrics */
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 11px; }
    .metric {
      min-width: 0;
      padding: 15px 16px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .metric-label {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .metric-label svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 1.8; opacity: 0.8; }
    .metric-value {
      margin-top: 9px;
      font-size: 22px;
      font-weight: 650;
      letter-spacing: -0.02em;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .metric-value.model { font-family: var(--mono); font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--text-2); white-space: normal; word-break: break-all; }
    .metric-value.value-success { color: var(--success); }
    .metric-value.value-danger { color: var(--danger); }
    .metric-meta { margin-top: 3px; font-size: 11px; color: var(--muted-2); }

    /* Forms */
    .form-section { padding: 20px; }
    .form-section + .form-section { border-top: 1px solid var(--border); }
    .form-section-head { margin-bottom: 15px; }
    .form-section-head h3 { font-size: 12.5px; font-weight: 600; }
    .form-section-head p { margin-top: 2px; font-size: 11.5px; color: var(--muted); }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
    .form-grid.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
    .field.full { grid-column: 1 / -1; }
    .field label { font-size: 11.5px; font-weight: 600; color: var(--text-2); }
    .hint { font-size: 11px; color: var(--muted-2); line-height: 1.45; }
    .control {
      width: 100%;
      padding: 8px 10px;
      background: var(--bg-elev);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      font-size: 12.5px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .control::placeholder { color: var(--muted-2); }
    .control:hover { border-color: var(--border-strong); }
    .control:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
    select.control {
      appearance: none;
      padding-right: 30px;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238791a5' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 10px center;
    }
    .checkbox { display: flex; align-items: flex-start; gap: 8px; margin-top: 3px; font-size: 11px; color: var(--muted); cursor: pointer; }
    .checkbox input { width: auto; margin: 2px 0 0; accent-color: var(--accent); }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 8px 13px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: var(--accent-2);
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.4;
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
      transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }
    .btn:hover { background: #4f5ee8; }
    .btn:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--accent-soft); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 1.9; flex: none; }
    .btn-secondary { background: var(--surface-2); border-color: var(--border); color: var(--text-2); }
    .btn-secondary:hover { background: var(--surface-3); border-color: var(--border-strong); color: var(--text); }
    .btn-ghost { background: transparent; color: var(--muted); }
    .btn-ghost:hover { background: var(--surface-2); color: var(--text); }
    .btn-sm { padding: 6px 10px; font-size: 11.5px; }

    .form-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 16px 20px;
      border-top: 1px solid var(--border);
      background: rgba(0, 0, 0, 0.12);
    }
    .actions-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .test-result {
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg-elev);
      color: var(--muted);
      font-size: 11.5px;
      line-height: 1.5;
      word-break: break-word;
    }
    .test-result.hidden { display: none; }
    .test-result.is-error { border-color: rgba(240, 110, 110, 0.3); background: #1c1214; color: #ffb9b9; }

    /* Banners */
    .banner {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      padding: 10px 13px;
      margin-bottom: 18px;
      border: 1px solid transparent;
      border-radius: 9px;
      font-size: 12px;
      line-height: 1.5;
    }
    .banner.hidden { display: none; }
    .banner-success { background: var(--success-soft); border-color: rgba(52, 211, 161, 0.25); color: #9cebcf; }
    .banner-error { background: var(--danger-soft); border-color: rgba(240, 110, 110, 0.25); color: #ffbcbc; }

    /* Model catalog */
    .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .search { position: relative; }
    .search svg { position: absolute; top: 50%; left: 10px; width: 13px; height: 13px; transform: translateY(-50%); stroke: var(--muted); fill: none; stroke-width: 1.8; pointer-events: none; }
    .search .control { min-width: 215px; padding-left: 31px; }
    .count-badge {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--muted);
      font-size: 10.5px;
      font-weight: 500;
      white-space: nowrap;
    }
    .model-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 9px;
      padding: 16px 20px 20px;
      max-height: 390px;
      overflow-y: auto;
    }
    .model-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 9px;
      min-width: 0;
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg-elev);
      color: var(--text-2);
      text-align: left;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
    }
    .model-card:hover { border-color: var(--border-strong); background: var(--surface-2); color: var(--text); }
    .model-card.active { border-color: rgba(124, 140, 255, 0.55); background: var(--accent-soft); color: #d2d7ff; box-shadow: inset 0 0 0 1px rgba(124, 140, 255, 0.12); }
    .model-name { min-width: 0; font-family: var(--mono); font-size: 11px; line-height: 1.35; word-break: break-all; }
    .model-card:first-child .model-name { font-family: var(--font); font-size: 11.5px; font-weight: 600; }
    .model-tag {
      flex: none;
      padding: 2px 6px;
      border-radius: 5px;
      background: var(--surface-3);
      color: var(--muted-2);
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .model-card.active .model-tag { background: rgba(124, 140, 255, 0.16); color: #b3bcff; }

    /* Logs and commands */
    .split { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 20px; align-items: start; }
    .split .section { margin-bottom: 0; }
    .log-list { max-height: 340px; overflow-y: auto; }
    .log-row {
      display: grid;
      grid-template-columns: 70px 58px minmax(0, 1fr);
      gap: 10px;
      align-items: start;
      padding: 8px 20px;
      border-bottom: 1px solid rgba(35, 42, 57, 0.65);
      font-size: 11.5px;
    }
    .log-row:last-child { border-bottom: 0; }
    .log-row:hover { background: rgba(255, 255, 255, 0.015); }
    .log-time { padding-top: 1px; color: var(--muted-2); font-family: var(--mono); font-size: 10.5px; white-space: nowrap; }
    .log-level {
      padding: 1px 0;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-align: center;
      text-transform: uppercase;
    }
    .log-level-info { background: rgba(124, 140, 255, 0.12); color: #a3adff; }
    .log-level-warn { background: rgba(242, 179, 76, 0.12); color: #ffd18c; }
    .log-level-error { background: var(--danger-soft); color: #ffabab; }
    .log-level-debug { background: var(--surface-3); color: var(--muted); }
    .log-message { color: var(--text-2); word-break: break-word; }

    .command-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 9px;
      padding: 16px 20px 20px;
      max-height: 340px;
      overflow-y: auto;
    }
    .command-card { padding: 10px 11px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg-elev); }
    .command-name { font-family: var(--mono); font-size: 11.5px; color: #bcc4ff; }
    .command-desc { margin-top: 3px; color: var(--muted); font-size: 11px; line-height: 1.45; }

    /* System */
    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; }
    .info-item { min-width: 0; }
    .info-label { font-size: 10px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted-2); }
    .info-value { margin-top: 3px; font-family: var(--mono); font-size: 11.5px; color: var(--text-2); word-break: break-all; }

    .empty { padding: 26px 18px; color: var(--muted); font-size: 12px; text-align: center; }

    .page-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
      color: var(--muted-2);
      font-size: 10.5px;
      flex-wrap: wrap;
    }

    /* Toasts */
    .toast-stack {
      position: fixed;
      right: 22px;
      bottom: 22px;
      z-index: 100;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(380px, calc(100vw - 44px));
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      padding: 11px 13px;
      border: 1px solid var(--border);
      border-radius: 9px;
      background: var(--surface-3);
      box-shadow: 0 18px 40px -12px rgba(0, 0, 0, 0.7);
      color: var(--text-2);
      font-size: 11.5px;
      line-height: 1.5;
      animation: toast-in 0.2s ease;
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    .toast svg { width: 14px; height: 14px; flex: none; margin-top: 1px; stroke: currentColor; fill: none; stroke-width: 2; }
    .toast.success { border-color: rgba(52, 211, 161, 0.3); background: #10201c; color: #a9f0d6; }
    .toast.error { border-color: rgba(240, 110, 110, 0.3); background: #211315; color: #ffc0c0; }
    .toast.leaving { opacity: 0; transform: translateY(4px); }
    @keyframes toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

    @media (max-width: 1060px) {
      .split { grid-template-columns: 1fr; }
      .split .section { margin-bottom: 0; }
    }
    @media (max-width: 960px) {
      .shell { grid-template-columns: 1fr; }
      .sidebar {
        position: static;
        height: auto;
        padding: 13px 16px;
        border-right: 0;
        border-bottom: 1px solid var(--border);
      }
      .brand { padding: 0 0 11px; }
      .side-nav { flex-direction: row; gap: 3px; overflow-x: auto; padding-bottom: 2px; }
      .nav-label, .sidebar-footer { display: none; }
      .nav-link { padding: 7px 10px; font-size: 12px; white-space: nowrap; }
      .nav-link svg { display: none; }
      .topbar { padding: 13px 22px; }
      .content { padding: 24px 22px 34px; }
    }
    @media (max-width: 680px) {
      .topbar-sub { display: none; }
      .topbar { padding: 12px 16px; }
      #topTestAiBtn { display: none; }
      .content { padding: 20px 16px 30px; }
      .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .form-grid, .form-grid.three { grid-template-columns: 1fr; }
      .model-grid { grid-template-columns: 1fr; }
      .log-row { grid-template-columns: 62px 52px minmax(0, 1fr); padding: 8px 14px; }
      .panel-head, .panel-body, .form-section, .form-actions { padding-left: 15px; padding-right: 15px; }
      .model-grid, .command-grid { padding-left: 15px; padding-right: 15px; }
      .search .control { min-width: 0; width: 100%; }
      .toolbar { width: 100%; }
      .search { flex: 1; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M6 18V6l12 12V6" /></svg>
        </div>
        <div class="brand-text">
          <span class="brand-name">Nexus</span>
          <span class="brand-tag">Control Panel</span>
        </div>
      </div>

      <nav class="side-nav" aria-label="Dashboard sections">
        <div class="nav-label">Monitor</div>
        <a class="nav-link active" href="#overview" data-nav="overview">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
          <span>Overview</span>
        </a>
        <div class="nav-label">Configure</div>
        <a class="nav-link" href="#ai" data-nav="ai">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
          <span>AI Routing</span>
        </a>
        <a class="nav-link" href="#models" data-nav="models">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></svg>
          <span>Model Catalog</span>
        </a>
        <div class="nav-label">Inspect</div>
        <a class="nav-link" href="#logs" data-nav="logs">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h10" /></svg>
          <span>Logs</span>
        </a>
        <a class="nav-link" href="#commands" data-nav="commands">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 9 3 3-3 3M12 15h5" /></svg>
          <span>Commands</span>
        </a>
        <a class="nav-link" href="#system" data-nav="system">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></svg>
          <span>System</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <div class="connection">
          <span class="status-dot" id="sidebarStatusDot"></span>
          <span id="sidebarStatusText">Connecting</span>
        </div>
        <div class="secure-note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
          <span>Authenticated session</span>
        </div>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="topbar-heading">
          <span class="topbar-eyebrow">Nexus Bot</span>
          <h1 class="topbar-title">Operations Console</h1>
          <span class="topbar-sub" id="topModel">AI model: auto · Updated —</span>
        </div>
        <div class="topbar-actions">
          <span class="pill" id="topStatus">
            <span class="status-dot" id="topStatusDot"></span>
            <span id="topStatusText">Connecting</span>
          </span>
          <button class="btn btn-secondary btn-sm" type="button" id="topTestAiBtn">Test AI</button>
          <button class="btn btn-ghost btn-sm" type="button" id="logoutBtn">Sign out</button>
        </div>
      </header>

      <div class="content">
        <div id="notice" class="banner banner-success hidden" role="status"></div>
        <div id="error" class="banner banner-error hidden" role="alert"></div>

        <section class="section" id="overview">
          <div class="section-head">
            <h2>Overview</h2>
            <p>Live health and activity for your Discord deployment.</p>
          </div>
          <div class="metrics">
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3 8 4-16 3 8h4" /></svg>
                Status
              </div>
              <div class="metric-value" id="stat-status">—</div>
              <div class="metric-meta" id="stat-status-meta">Waiting for heartbeat</div>
            </article>
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></svg>
                Account
              </div>
              <div class="metric-value" id="stat-username">—</div>
              <div class="metric-meta" id="stat-username-meta">Bot identity</div>
            </article>
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></svg>
                Servers
              </div>
              <div class="metric-value" id="stat-guilds">—</div>
              <div class="metric-meta">Connected guilds</div>
            </article>
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 9 3 3-3 3M12 15h5" /></svg>
                Commands
              </div>
              <div class="metric-value" id="stat-commands">—</div>
              <div class="metric-meta">Registered modules</div>
            </article>
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                Uptime
              </div>
              <div class="metric-value" id="stat-uptime">—</div>
              <div class="metric-meta">Since last restart</div>
            </article>
            <article class="metric">
              <div class="metric-label">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /><circle cx="12" cy="12" r="3.5" /></svg>
                Active Model
              </div>
              <div class="metric-value model" id="stat-ai-model">auto</div>
              <div class="metric-meta">Automatic routing</div>
            </article>
          </div>
        </section>

        <section class="section" id="ai">
          <div class="section-head">
            <h2>AI Routing &amp; Behavior</h2>
            <p>Model selection, failover policy, generation limits, and proactive messaging.</p>
          </div>
          <div class="panel">
            <form id="aiForm" novalidate>
              <div class="form-section">
                <div class="form-section-head">
                  <h3>Model &amp; provider</h3>
                  <p>Leave the model on automatic to let the router choose the best available endpoint.</p>
                </div>
                <div class="form-grid">
                  <div class="field full">
                    <label for="aiModel">AI model</label>
                    <input class="control" type="text" list="modelOptions" id="aiModel" placeholder="auto" autocomplete="off" spellcheck="false" />
                    <datalist id="modelOptions"></datalist>
                    <span class="hint" id="activeModelHint">Loading model status…</span>
                  </div>
                  <div class="field full">
                    <label for="aiFallbackModels">Fallback models</label>
                    <input class="control" type="text" id="aiFallbackModels" placeholder="model-a, model-b" autocomplete="off" spellcheck="false" />
                    <span class="hint">Comma-separated. Used when the provider catalog cannot be reached.</span>
                  </div>
                  <div class="field">
                    <label for="aiApiBaseUrl">API base URL</label>
                    <input class="control" type="url" id="aiApiBaseUrl" placeholder="https://integrate.api.nvidia.com/v1" autocomplete="off" spellcheck="false" />
                  </div>
                  <div class="field">
                    <label for="aiApiKey">API key</label>
                    <input class="control" type="password" id="aiApiKey" placeholder="Leave blank to keep the current key" autocomplete="new-password" />
                    <span class="hint" id="apiKeyHint"></span>
                    <label class="checkbox" for="clearApiKey">
                      <input type="checkbox" id="clearApiKey" />
                      <span>Clear the saved key and use the environment key</span>
                    </label>
                  </div>
                </div>
              </div>

              <div class="form-section">
                <div class="form-section-head">
                  <h3>Routing policy</h3>
                  <p>Control how requests are answered and how unhealthy models are avoided.</p>
                </div>
                <div class="form-grid three">
                  <div class="field">
                    <label for="aiEnabled">AI responses</label>
                    <select class="control" id="aiEnabled">
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="aiAutoRoute">Automatic failover</label>
                    <select class="control" id="aiAutoRoute">
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="aiAutoScanModels">Catalog discovery</label>
                    <select class="control" id="aiAutoScanModels">
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="form-section">
                <div class="form-section-head">
                  <h3>Generation &amp; proactive messaging</h3>
                  <p>Fine-tune response size, latency limits, and autonomous activity.</p>
                </div>
                <div class="form-grid three">
                  <div class="field">
                    <label for="aiTemperature">Temperature</label>
                    <input class="control" type="number" id="aiTemperature" min="0" max="2" step="0.05" />
                    <span class="hint">0.0 precise · 2.0 creative</span>
                  </div>
                  <div class="field">
                    <label for="aiMaxTokens">Max tokens</label>
                    <input class="control" type="number" id="aiMaxTokens" min="16" max="200000" step="1" />
                  </div>
                  <div class="field">
                    <label for="aiTimeoutMs">Request timeout (ms)</label>
                    <input class="control" type="number" id="aiTimeoutMs" min="1000" max="300000" step="1000" />
                  </div>
                  <div class="field">
                    <label for="aiProactiveEnabled">Proactive AI</label>
                    <select class="control" id="aiProactiveEnabled">
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="aiProactiveIntervalMs">Proactive interval (ms)</label>
                    <input class="control" type="number" id="aiProactiveIntervalMs" min="10000" max="86400000" step="1000" />
                    <span class="hint">300000 = 5 minutes</span>
                  </div>
                </div>
              </div>

              <div class="form-actions">
                <div class="actions-row">
                  <button type="submit" class="btn" id="saveBtn">Save &amp; apply</button>
                  <button type="button" class="btn btn-secondary" id="testAiBtn">Test connection</button>
                </div>
                <div class="test-result hidden" id="testResult" role="status"></div>
              </div>
            </form>
          </div>
        </section>

        <section class="section" id="models">
          <div class="section-head">
            <h2>Model Catalog</h2>
            <p>Browse the provider catalog and pin a specific model, or keep automatic selection.</p>
          </div>
          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Available endpoints</h3>
                <p>Chat-capable models are listed first.</p>
              </div>
              <div class="toolbar">
                <span class="count-badge" id="modelCount">Loading</span>
                <div class="search">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input class="control" type="search" id="modelSearch" placeholder="Filter models" aria-label="Filter models" autocomplete="off" />
                </div>
                <button class="btn btn-secondary btn-sm" type="button" id="refreshModelsBtn">Refresh</button>
              </div>
            </div>
            <div class="model-grid" id="modelList">
              <div class="empty">Loading model catalog…</div>
            </div>
          </div>
        </section>

        <div class="split">
          <section class="section" id="logs">
            <div class="section-head">
              <h2>Application Logs</h2>
              <p>Recent audit events, newest first.</p>
            </div>
            <div class="panel">
              <div class="panel-head">
                <div>
                  <h3>Event stream</h3>
                  <p>Sanitized operational activity.</p>
                </div>
                <button class="btn btn-secondary btn-sm" type="button" id="refreshLogs">Refresh</button>
              </div>
              <div class="log-list" id="logsContainer">
                <div class="empty">Loading recent events…</div>
              </div>
            </div>
          </section>

          <section class="section" id="commands">
            <div class="section-head">
              <h2>Commands</h2>
              <p>Slash commands currently loaded by the bot.</p>
            </div>
            <div class="panel">
              <div class="panel-head">
                <div>
                  <h3>Registered modules</h3>
                  <p>Available to members in connected servers.</p>
                </div>
                <span class="count-badge" id="commandCount">—</span>
              </div>
              <div class="command-grid" id="commandsContainer">
                <div class="empty">Loading commands…</div>
              </div>
            </div>
          </section>
        </div>

        <section class="section" id="update">
          <div class="section-head">
            <h2>Updates</h2>
            <p>Pull the latest changes from GitHub, build, and restart.</p>
          </div>
          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Git status</h3>
                <p id="gitStatusText">Checking&#8230;</p>
              </div>
              <div class="toolbar">
                <span class="count-badge" id="gitBehind">&#8212;</span>
                <button class="btn btn-secondary btn-sm" type="button" id="checkUpdateBtn">Check</button>
              </div>
            </div>
            <div class="panel-body">
              <div class="form-grid">
                <div class="field">
                  <label>Current branch</label>
                  <input class="control" type="text" id="gitBranch" readonly />
                </div>
                <div class="field">
                  <label>Current commit</label>
                  <input class="control" type="text" id="gitCommit" readonly />
                </div>
                <div class="field full">
                  <label>Remote URL</label>
                  <input class="control" type="text" id="gitRemote" readonly />
                </div>
              </div>
              <div class="form-actions">
                <div class="actions-row">
                  <button class="btn btn-danger" type="button" id="applyUpdateBtn" disabled>Apply update & restart</button>
                </div>
                <div class="test-result hidden" id="updateResult" role="status"></div>
              </div>
              <div class="hint" style="margin-top: 10px;">
                <strong>Note:</strong> After a successful update, the bot process must be restarted externally (PM2, systemd, Docker).
                If using PM2: <code>pm2 restart nexus-bot</code>
              </div>
            </div>
          </div>
        </section>

        <section class="section" id="system" style="margin-top: 26px;">
          <div class="section-head">
            <h2>System</h2>
            <p>Runtime environment and deployment details.</p>
          </div>
          <div class="panel">
            <div class="panel-body">
              <div class="info-grid">
                <div class="info-item"><div class="info-label">Node runtime</div><div class="info-value" id="sysNode">—</div></div>
                <div class="info-item"><div class="info-label">Platform</div><div class="info-value" id="sysPlatform">—</div></div>
                <div class="info-item"><div class="info-label">Guild ID</div><div class="info-value" id="sysGuild">—</div></div>
                <div class="info-item"><div class="info-label">Database</div><div class="info-value" id="sysDb">—</div></div>
                <div class="info-item"><div class="info-label">Log level</div><div class="info-value" id="sysLogLevel">—</div></div>
                <div class="info-item"><div class="info-label">Dashboard bind</div><div class="info-value" id="sysDashboard">—</div></div>
                <div class="info-item"><div class="info-label">Memory usage</div><div class="info-value" id="sysMemory">—</div></div>
              </div>
            </div>
          </div>
        </section>

        <footer class="page-footer">
          <span>Nexus Bot · Operations Console</span>
          <span>Last synchronized <span id="lastUpdated">—</span></span>
        </footer>
      </div>
    </main>
  </div>

  <div class="toast-stack" id="toastStack" aria-live="polite"></div>

  <script>
    var API_BASE = '';
    var selectedModel = 'auto';
    var activeModel = null;
    var allModels = [];
    var chatModels = [];
    var modelQuery = '';

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    }

    function showToast(message, type) {
      var stack = document.getElementById('toastStack');
      if (!stack) return;
      var toast = document.createElement('div');
      toast.className = 'toast ' + (type || 'success');
      var icon = type === 'error'
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>';
      toast.innerHTML = icon + '<span>' + escapeHtml(String(message)) + '</span>';
      stack.appendChild(toast);
      setTimeout(function () {
        toast.classList.add('leaving');
        setTimeout(function () { toast.remove(); }, 190);
      }, 3800);
    }

    function showNotice(message) {
      var el = document.getElementById('notice');
      if (!el) return;
      el.textContent = message;
      el.className = 'banner banner-success';
      window.clearTimeout(showNotice.timer);
      showNotice.timer = window.setTimeout(function () { el.classList.add('hidden'); }, 4200);
    }

    function showError(message) {
      var el = document.getElementById('error');
      if (!el) return;
      el.textContent = message;
      el.className = 'banner banner-error';
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async function apiRequest(path, options) {
      var opts = options || {};
      var res = await fetch(API_BASE + path, {
        credentials: 'include',
        cache: 'no-store',
        method: opts.method,
        body: opts.body,
        headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      });
      if (res.status === 401) {
        window.location.href = '/login';
        throw new Error('Session expired');
      }
      return res;
    }

    function formatUptime(ms) {
      if (!ms || ms < 1000) return '—';
      var seconds = Math.floor(ms / 1000);
      var days = Math.floor(seconds / 86400);
      var hours = Math.floor((seconds % 86400) / 3600);
      var minutes = Math.floor((seconds % 3600) / 60);
      var secs = seconds % 60;
      if (days > 0) return days + 'd ' + hours + 'h';
      if (hours > 0) return hours + 'h ' + minutes + 'm';
      if (minutes > 0) return minutes + 'm ' + secs + 's';
      return secs + 's';
    }

    function setUpdated() {
      var el = document.getElementById('lastUpdated');
      if (el) el.textContent = new Date().toLocaleTimeString();
    }

    async function loadStatus() {
      try {
        var res = await apiRequest('/api/status');
        if (!res.ok) return;
        var data = await res.json();
        var online = Boolean(data.online);

        var statusEl = document.getElementById('stat-status');
        statusEl.textContent = online ? 'Online' : 'Offline';
        statusEl.className = 'metric-value ' + (online ? 'value-success' : 'value-danger');
        document.getElementById('stat-status-meta').textContent = online ? 'Gateway connected' : 'Gateway disconnected';

        document.getElementById('stat-username').textContent = data.username || '—';
        document.getElementById('stat-username-meta').textContent = data.username ? 'Bot identity' : 'Not signed in';
        document.getElementById('stat-guilds').textContent = data.guilds == null ? '—' : data.guilds;
        document.getElementById('stat-commands').textContent = data.commands == null ? '—' : data.commands;
        document.getElementById('stat-uptime').textContent = formatUptime(data.uptime);

        var model = data.aiModel || 'auto';
        document.getElementById('stat-ai-model').textContent = model;
        document.getElementById('stat-ai-model').title = model;
        document.getElementById('topModel').textContent = 'AI model: ' + model + ' · Updated ' + new Date().toLocaleTimeString();

        var pill = document.getElementById('topStatus');
        pill.className = 'pill ' + (online ? 'is-online' : 'is-offline');
        document.getElementById('topStatusDot').className = 'status-dot ' + (online ? 'online' : 'offline');
        document.getElementById('topStatusText').textContent = online ? 'Online' : 'Offline';

        document.getElementById('sidebarStatusDot').className = 'status-dot ' + (online ? 'online' : 'offline');
        document.getElementById('sidebarStatusText').textContent = online ? 'Bot online' : 'Bot offline';
        setUpdated();
      } catch (err) {
        console.error('Failed to load status:', err);
      }
    }

    async function loadSettings() {
      try {
        var res = await apiRequest('/api/settings/ai');
        if (!res.ok) return;
        var data = await res.json();

        selectedModel = data.aiModel || 'auto';
        activeModel = data.activeModel || null;

        document.getElementById('aiModel').value = selectedModel;
        document.getElementById('aiFallbackModels').value = (data.aiFallbackModels || []).join(', ');
        document.getElementById('aiApiBaseUrl').value = data.aiApiBaseUrl || '';
        document.getElementById('aiEnabled').value = data.aiEnabled ? 'true' : 'false';
        document.getElementById('aiAutoRoute').value = data.aiAutoRoute ? 'true' : 'false';
        document.getElementById('aiAutoScanModels').value = data.aiAutoScanModels ? 'true' : 'false';
        document.getElementById('aiTemperature').value = data.aiTemperature;
        document.getElementById('aiMaxTokens').value = data.aiMaxTokens;
        document.getElementById('aiTimeoutMs').value = data.aiTimeoutMs;
        document.getElementById('aiProactiveEnabled').value = data.aiProactiveEnabled ? 'true' : 'false';
        document.getElementById('aiProactiveIntervalMs').value = data.aiProactiveIntervalMs;

        document.getElementById('activeModelHint').textContent = activeModel
          ? 'Live model: ' + activeModel
          : 'No model has answered yet.';
        document.getElementById('apiKeyHint').textContent = data.hasApiKey
          ? 'Using the ' + (data.aiApiKeySource === 'dashboard' ? 'dashboard-saved' : 'environment') + ' key.'
          : 'No API key configured.';

        if (allModels.length) renderModels();
      } catch (err) {
        console.error('Failed to load settings:', err);
        document.getElementById('activeModelHint').textContent = 'Unable to load settings.';
        document.getElementById('apiKeyHint').textContent = 'Unable to load API key status.';
      }
    }

    function renderModels() {
      var container = document.getElementById('modelList');
      if (!container) return;

      var query = modelQuery.trim().toLowerCase();
      var filtered = allModels.filter(function (model) {
        return model.toLowerCase().indexOf(query) !== -1;
      });
      var chatSet = {};
      chatModels.forEach(function (model) { chatSet[model] = true; });

      filtered.sort(function (a, b) {
        var aChat = chatSet[a] ? 0 : 1;
        var bChat = chatSet[b] ? 0 : 1;
        return aChat - bChat || a.localeCompare(b);
      });

      var models = ['auto'].concat(filtered);
      container.innerHTML = models.map(function (model) {
        var isSelected = model === selectedModel;
        var isLive = model !== 'auto' && model === activeModel;
        var isChat = model === 'auto' || Boolean(chatSet[model]);
        var label = model === 'auto' ? 'Automatic selection' : model;
        var tag = model === 'auto' ? 'Recommended' : isLive ? 'Live' : isChat ? 'Chat' : 'Catalog';
        return '<button type="button" class="model-card' + (isSelected ? ' active' : '') + '" data-model="' + escapeHtml(model) + '" title="' + escapeHtml(model) + '">' +
          '<span class="model-name">' + escapeHtml(label) + '</span>' +
          '<span class="model-tag">' + tag + '</span>' +
          '</button>';
      }).join('');

      container.querySelectorAll('[data-model]').forEach(function (button) {
        button.addEventListener('click', function () {
          pickModel(button.getAttribute('data-model'));
        });
      });

      var count = document.getElementById('modelCount');
      if (count) count.textContent = (filtered.length + 1) + ' of ' + (allModels.length + 1) + ' models';
    }

    function pickModel(model) {
      selectedModel = model;
      document.getElementById('aiModel').value = model;
      renderModels();
      showToast(model === 'auto' ? 'Automatic selection enabled. Save to apply.' : 'Model selected. Save to apply.', 'success');
    }

    async function loadModels(button) {
      var container = document.getElementById('modelList');
      if (!container) return;
      var trigger = button || document.getElementById('refreshModelsBtn');
      if (trigger) trigger.disabled = true;
      container.innerHTML = '<div class="empty">Loading model catalog…</div>';

      try {
        var res = await apiRequest('/api/models');
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          container.innerHTML = '<div class="empty">Unable to load the model catalog.</div>';
          setModelCount('Unavailable');
          return;
        }
        allModels = data.models || [];
        chatModels = data.chatModels || [];
        activeModel = data.activeModel || activeModel;
        selectedModel = data.configuredModel || selectedModel;

        var datalist = document.getElementById('modelOptions');
        datalist.innerHTML = allModels.map(function (model) {
          return '<option value="' + escapeHtml(model) + '"></option>';
        }).join('');
        renderModels();
      } catch (err) {
        console.error('Failed to load models:', err);
        container.innerHTML = '<div class="empty">Unable to load the model catalog.</div>';
        setModelCount('Unavailable');
      } finally {
        if (trigger) trigger.disabled = false;
      }
    }

    function setModelCount(label) {
      var count = document.getElementById('modelCount');
      if (count) count.textContent = label;
    }

    async function loadSystemInfo() {
      try {
        var res = await apiRequest('/api/settings/bot');
        if (!res.ok) return;
        var data = await res.json();
        document.getElementById('sysNode').textContent = data.nodeVersion || '—';
        document.getElementById('sysPlatform').textContent = data.platform || '—';
        document.getElementById('sysGuild').textContent = data.guildId || 'Not configured';
        document.getElementById('sysDb').textContent = data.databasePath || '—';
        document.getElementById('sysLogLevel').textContent = data.logLevel || '—';
        document.getElementById('sysDashboard').textContent = (data.dashboardHost || '0.0.0.0') + ':' + data.dashboardPort;
        document.getElementById('sysMemory').textContent = (data.memoryMb || 0) + ' MB';
      } catch (err) {
        console.error('Failed to load system info:', err);
      }
    }

    async function loadUpdateStatus() {
      try {
        var res = await apiRequest('/api/update/status');
        if (!res.ok) return;
        var data = await res.json();
        document.getElementById('gitBranch').value = data.branch || '—';
        document.getElementById('gitCommit').value = data.commit || '—';
        document.getElementById('gitRemote').value = data.remoteUrl || '—';
        var behind = data.behind || 0;
        document.getElementById('gitBehind').textContent = behind + ' commit' + (behind !== 1 ? 's' : '') + ' behind';
        var statusText = document.getElementById('gitStatusText');
        var applyBtn = document.getElementById('applyUpdateBtn');
        if (data.updateInProgress) {
          statusText.textContent = 'Update in progress…';
          applyBtn.disabled = true;
        } else if (behind > 0) {
          statusText.textContent = 'Updates available';
          applyBtn.disabled = false;
        } else {
          statusText.textContent = 'Up to date';
          applyBtn.disabled = true;
        }
        if (data.lastUpdate) {
          var resultEl = document.getElementById('updateResult');
          resultEl.className = 'test-result ' + (data.lastUpdate.success ? '' : 'is-error');
          resultEl.textContent = 'Last update: ' + new Date(data.lastUpdate.timestamp).toLocaleTimeString() + ' — ' +
            (data.lastUpdate.success ? 'Success' : 'Failed: ' + data.lastUpdate.output);
          resultEl.classList.remove('hidden');
        }
      } catch (err) {
        console.error('Failed to load update status:', err);
      }
    }

    async function checkUpdates() {
      var btn = document.getElementById('checkUpdateBtn');
      if (btn) btn.disabled = true;
      try {
        var res = await apiRequest('/api/update/check', { method: 'POST' });
        if (res.ok) {
          showToast('Update check complete', 'success');
          await loadUpdateStatus();
        }
      } catch (err) {
        console.error('Failed to check updates:', err);
        showToast('Failed to check updates', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async function applyUpdate() {
      var btn = document.getElementById('applyUpdateBtn');
      var resultEl = document.getElementById('updateResult');
      if (btn) btn.disabled = true;
      resultEl.className = 'test-result hidden';
      try {
        var res = await apiRequest('/api/update/apply', { method: 'POST' });
        var data = await res.json();
        if (data.success) {
          resultEl.className = 'test-result';
          resultEl.textContent = 'Update applied successfully. Restart required: ' + (data.restartRequired ? 'Yes' : 'No');
          showToast('Update applied. Restart the bot process.', 'success');
        } else {
          resultEl.className = 'test-result is-error';
          resultEl.textContent = 'Update failed: ' + data.output;
          showToast('Update failed', 'error');
        }
        resultEl.classList.remove('hidden');
        await loadUpdateStatus();
      } catch (err) {
        console.error('Failed to apply update:', err);
        resultEl.className = 'test-result is-error';
        resultEl.textContent = 'Update request failed';
        resultEl.classList.remove('hidden');
        showToast('Update request failed', 'error');
      } finally {
        if (btn) btn.disabled = true;
      }
    }

    async function loadLogs() {
      var button = document.getElementById('refreshLogs');
      if (button) button.disabled = true;
      try {
        var res = await apiRequest('/api/logs?limit=25');
        if (!res.ok) return;
        var data = await res.json();
        var container = document.getElementById('logsContainer');
        var rows = (data.logs || []).map(function (log) {
          var level = String(log.level || 'info').toLowerCase();
          var time = log.created_at ? new Date(log.created_at).toLocaleTimeString() : '—';
          return '<div class="log-row">' +
            '<span class="log-time">' + escapeHtml(time) + '</span>' +
            '<span class="log-level log-level-' + escapeHtml(level) + '">' + escapeHtml(level) + '</span>' +
            '<span class="log-message">' + escapeHtml(log.message || '') + '</span>' +
            '</div>';
        }).join('');
        container.innerHTML = rows || '<div class="empty">No events recorded yet.</div>';
        setUpdated();
      } catch (err) {
        console.error('Failed to load logs:', err);
        document.getElementById('logsContainer').innerHTML = '<div class="empty">Unable to load recent events.</div>';
      } finally {
        if (button) button.disabled = false;
      }
    }

    async function loadCommands() {
      try {
        var res = await apiRequest('/api/commands');
        if (!res.ok) return;
        var data = await res.json();
        var commands = data.commands || [];
        var container = document.getElementById('commandsContainer');
        container.innerHTML = commands.map(function (cmd) {
          return '<div class="command-card">' +
            '<div class="command-name">/' + escapeHtml(cmd.name) + '</div>' +
            '<div class="command-desc">' + escapeHtml(cmd.description || 'No description provided.') + '</div>' +
            '</div>';
        }).join('') || '<div class="empty">No commands are loaded.</div>';
        var count = document.getElementById('commandCount');
        if (count) count.textContent = commands.length + ' loaded';
      } catch (err) {
        console.error('Failed to load commands:', err);
        document.getElementById('commandsContainer').innerHTML = '<div class="empty">Unable to load commands.</div>';
      }
    }

    async function saveSettings(event) {
      event.preventDefault();
      var value = function (id) { return document.getElementById(id).value; };
      var button = document.getElementById('saveBtn');
      var original = button.textContent;
      var payload = {
        aiModel: value('aiModel').trim() || 'auto',
        aiFallbackModels: value('aiFallbackModels'),
        aiApiBaseUrl: value('aiApiBaseUrl'),
        aiEnabled: value('aiEnabled') === 'true',
        aiAutoRoute: value('aiAutoRoute') === 'true',
        aiAutoScanModels: value('aiAutoScanModels') === 'true',
        aiTemperature: Number(value('aiTemperature')),
        aiMaxTokens: Number(value('aiMaxTokens')),
        aiTimeoutMs: Number(value('aiTimeoutMs')),
        aiProactiveEnabled: value('aiProactiveEnabled') === 'true',
        aiProactiveIntervalMs: Number(value('aiProactiveIntervalMs')),
        clearApiKey: document.getElementById('clearApiKey').checked,
      };

      var newKey = value('aiApiKey').trim();
      if (newKey) payload.aiApiKey = newKey;

      document.getElementById('error').classList.add('hidden');

      try {
        button.disabled = true;
        button.textContent = 'Saving…';

        var res = await apiRequest('/api/settings/ai', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          document.getElementById('aiApiKey').value = '';
          document.getElementById('clearApiKey').checked = false;
          showNotice('Settings saved and applied to the running bot.');
          showToast('Settings applied.', 'success');
          await loadSettings();
          await loadModels();
          await loadStatus();
        } else {
          var data = await res.json().catch(function () { return {}; });
          var message = data.error || 'Unable to save settings.';
          showError(message);
          showToast(message, 'error');
        }
      } catch (err) {
        showError('Unable to save settings. Check the server logs for details.');
        showToast('Unable to save settings.', 'error');
      } finally {
        button.disabled = false;
        button.textContent = original;
      }
    }

    async function testAI(button) {
      var buttons = ['testAiBtn', 'topTestAiBtn']
        .map(function (id) { return document.getElementById(id); })
        .filter(Boolean);
      var original = button ? button.textContent : null;

      buttons.forEach(function (item) { item.disabled = true; });
      if (button) button.textContent = 'Testing…';

      try {
        var res = await apiRequest('/api/test-ai', { method: 'POST' });
        var data = await res.json().catch(function () { return {}; });
        var result = document.getElementById('testResult');
        if (res.ok) {
          result.className = 'test-result';
          result.textContent = (data.model || 'The model') + ' responded: ' + (data.response || '');
          showToast('AI connection verified.', 'success');
        } else {
          result.className = 'test-result is-error';
          result.textContent = 'Connection failed: ' + (data.error || 'Unknown error');
          showToast('AI connection failed.', 'error');
        }
      } catch (err) {
        var resultEl = document.getElementById('testResult');
        resultEl.className = 'test-result is-error';
        resultEl.textContent = 'Connection failed. Check the server logs for details.';
        showToast('AI connection failed.', 'error');
      } finally {
        buttons.forEach(function (item) { item.disabled = false; });
        if (button && original !== null) button.textContent = original;
      }
    }

    async function logout() {
      try {
        await apiRequest('/auth/logout', { method: 'POST' });
      } catch (err) {
        // The session may already be expired; continue to the login page.
      }
      window.location.href = '/login';
    }

    function setupNavigation() {
      var links = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
      var sections = ['overview', 'ai', 'models', 'logs', 'commands', 'system']
        .map(function (id) { return document.getElementById(id); })
        .filter(Boolean);

      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            links.forEach(function (link) {
              link.classList.toggle('active', link.getAttribute('data-nav') === entry.target.id);
            });
          });
        }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });
        sections.forEach(function (section) { observer.observe(section); });
      }
    }

    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('aiForm').addEventListener('submit', saveSettings);
    document.getElementById('testAiBtn').addEventListener('click', function () { testAI(this); });
    document.getElementById('topTestAiBtn').addEventListener('click', function () { testAI(this); });
    document.getElementById('refreshModelsBtn').addEventListener('click', function () { loadModels(this); });
    document.getElementById('refreshLogs').addEventListener('click', loadLogs);
    document.getElementById('checkUpdateBtn').addEventListener('click', checkUpdates);
    document.getElementById('applyUpdateBtn').addEventListener('click', applyUpdate);
    document.getElementById('modelSearch').addEventListener('input', function (event) {
      modelQuery = event.target.value;
      renderModels();
    });

    setupNavigation();
    loadStatus();
    loadSettings();
    loadModels();
    loadSystemInfo();
    loadUpdateStatus();
    loadLogs();
    loadCommands();
    setInterval(loadStatus, 10000);
    setInterval(loadLogs, 30000);
    setInterval(loadUpdateStatus, 60000);
  </script>
</body>
</html>`;
}

export function loginHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="color-scheme" content="dark" />
  <title>Sign in · Nexus</title>
  <link rel="icon" href="${FAVICON}" />
  <style>
    ${THEME_VARIABLES}
    ${BASE_RESET}

    .auth {
      position: relative;
      z-index: 1;
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      min-height: 100vh;
    }
    .auth-brand {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 46px;
      border-right: 1px solid var(--border);
      background:
        radial-gradient(700px 420px at 20% 0%, rgba(124, 140, 255, 0.11), transparent 60%),
        linear-gradient(160deg, rgba(124, 140, 255, 0.06), transparent 48%);
      overflow: hidden;
    }
    .auth-brand::after {
      content: "";
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
      background-size: 44px 44px;
      mask-image: radial-gradient(circle at 30% 40%, #000 0%, transparent 72%);
      pointer-events: none;
    }
    .auth-brand > * { position: relative; z-index: 1; }
    .brand { display: flex; align-items: center; gap: 11px; }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 11px;
      background: linear-gradient(135deg, var(--accent), #4d5be6);
      box-shadow: 0 8px 24px -8px rgba(91, 108, 245, 0.8);
    }
    .brand-mark svg { width: 20px; height: 20px; stroke: #fff; fill: none; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
    .brand-name { font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
    .brand-tag { display: block; font-size: 10.5px; color: var(--muted-2); }

    .auth-copy { max-width: 480px; }
    .auth-copy h1 {
      margin: 0;
      font-size: clamp(30px, 3.6vw, 44px);
      font-weight: 650;
      line-height: 1.12;
      letter-spacing: -0.035em;
    }
    .auth-copy h1 span { color: var(--accent); }
    .auth-copy p { margin-top: 16px; max-width: 420px; color: var(--muted); font-size: 14px; line-height: 1.65; }
    .feature-list { display: flex; flex-direction: column; gap: 11px; margin-top: 30px; padding: 0; list-style: none; }
    .feature-list li { display: flex; align-items: center; gap: 10px; color: var(--text-2); font-size: 12.5px; }
    .feature-list svg { width: 15px; height: 15px; flex: none; stroke: var(--success); fill: none; stroke-width: 2; }
    .auth-foot { color: var(--muted-2); font-size: 10.5px; letter-spacing: 0.02em; }

    .auth-panel { display: grid; place-items: center; padding: 32px; }
    .auth-card { width: 100%; max-width: 368px; }
    .auth-mobile-brand { display: none; align-items: center; gap: 10px; margin-bottom: 26px; }
    .auth-eyebrow {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent);
    }
    .auth-card h2 { margin-top: 7px; font-size: 24px; font-weight: 650; letter-spacing: -0.025em; }
    .auth-card > p { margin-top: 7px; color: var(--muted); font-size: 12.5px; }
    .auth-form { margin-top: 26px; }
    .field { display: flex; flex-direction: column; gap: 6px; }
    .field label { font-size: 11.5px; font-weight: 600; color: var(--text-2); }
    .password-wrap { position: relative; }
    .control {
      width: 100%;
      padding: 9px 11px;
      background: var(--bg-elev);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      font-size: 13px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .control::placeholder { color: var(--muted-2); }
    .control:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
    .password-wrap .control { padding-right: 64px; }
    .reveal {
      position: absolute;
      top: 50%;
      right: 7px;
      padding: 4px 7px;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--muted);
      font-size: 10.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .reveal:hover { background: var(--surface-2); color: var(--text); }
    .submit {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      margin-top: 16px;
      padding: 10px 14px;
      border: 0;
      border-radius: 8px;
      background: var(--accent-2);
      color: #fff;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .submit:hover { background: #4f5ee8; }
    .submit:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--accent-soft); }
    .submit:disabled { opacity: 0.55; cursor: not-allowed; }
    .banner {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 9px 11px;
      margin-bottom: 14px;
      border: 1px solid rgba(240, 110, 110, 0.3);
      border-radius: 8px;
      background: var(--danger-soft);
      color: #ffbcbc;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .banner.hidden { display: none; }
    .auth-meta { margin-top: 18px; color: var(--muted-2); font-size: 10.5px; text-align: center; line-height: 1.6; }

    @media (max-width: 860px) {
      .auth { grid-template-columns: 1fr; }
      .auth-brand { display: none; }
      .auth-panel { min-height: 100vh; padding: 28px; }
      .auth-mobile-brand { display: flex; }
    }
  </style>
</head>
<body>
  <main class="auth">
    <section class="auth-brand" aria-label="Product overview">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M6 18V6l12 12V6" /></svg>
        </div>
        <div>
          <div class="brand-name">Nexus</div>
          <span class="brand-tag">Control Panel</span>
        </div>
      </div>

      <div class="auth-copy">
        <h1>Discord operations,<br /><span>under control.</span></h1>
        <p>A single console for AI routing, model health, proactive behavior, and live bot telemetry.</p>
        <ul class="feature-list">
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>Automatic model discovery and failover</li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>Live configuration, applied without restarts</li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>Sanitized audit logs and runtime health</li>
        </ul>
      </div>

      <div class="auth-foot">Authorized access only · Session data stays on your server</div>
    </section>

    <section class="auth-panel">
      <div class="auth-card">
        <div class="auth-mobile-brand">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M6 18V6l12 12V6" /></svg>
          </div>
          <div>
            <div class="brand-name">Nexus</div>
            <span class="brand-tag">Control Panel</span>
          </div>
        </div>

        <span class="auth-eyebrow">Restricted area</span>
        <h2>Sign in to continue</h2>
        <p>Enter the dashboard password configured for this deployment.</p>

        <div id="error" class="banner hidden" role="alert"></div>

        <form id="loginForm" class="auth-form" novalidate>
          <div class="field">
            <label for="loginPassword">Dashboard password</label>
            <div class="password-wrap">
              <input class="control" type="password" id="loginPassword" name="password" placeholder="Enter password" autocomplete="current-password" required autofocus />
              <button class="reveal" type="button" id="togglePassword" aria-label="Show password">Show</button>
            </div>
          </div>
          <button class="submit" type="submit" id="loginBtn">Sign in</button>
        </form>

        <div class="auth-meta">
          Sessions expire after 8 hours.<br />
          Protected by rate limiting and signed session cookies.
        </div>
      </div>
    </section>
  </main>

  <script>
    var form = document.getElementById('loginForm');
    var password = document.getElementById('loginPassword');
    var errorEl = document.getElementById('error');
    var button = document.getElementById('loginBtn');
    var toggle = document.getElementById('togglePassword');

    function showError(message) {
      errorEl.textContent = message;
      errorEl.classList.remove('hidden');
    }

    toggle.addEventListener('click', function () {
      var visible = password.type === 'text';
      password.type = visible ? 'password' : 'text';
      toggle.textContent = visible ? 'Show' : 'Hide';
      toggle.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      errorEl.classList.add('hidden');

      if (!password.value) {
        showError('Enter the dashboard password.');
        password.focus();
        return;
      }

      var original = button.textContent;
      button.disabled = true;
      button.textContent = 'Verifying…';

      try {
        var res = await fetch('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ password: password.value }),
        });

        if (res.ok) {
          window.location.href = '/dashboard';
          return;
        }

        if (res.status === 429) {
          showError('Too many attempts. Wait a minute and try again.');
        } else if (res.status === 401) {
          showError('Incorrect password. Try again.');
        } else {
          var data = await res.json().catch(function () { return {}; });
          showError(data.error || 'Sign in failed. Try again.');
        }
      } catch (err) {
        showError('Unable to reach the server. Try again.');
      } finally {
        button.disabled = false;
        button.textContent = original;
      }
    });
  </script>
</body>
</html>`;
}
