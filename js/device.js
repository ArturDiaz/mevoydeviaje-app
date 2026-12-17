/**
 * device.js — Detecta el dispositivo y decide cómo se muestra la app.
 *
 *  · Celular (iOS / Android)  → modo "native": pantalla completa, áreas seguras reales,
 *                               orientación real del equipo y tema del sistema.
 *  · Tablet / desktop         → modo "framed": la app dentro de un marco de celular,
 *                               con controles para cambiar iPhone/Android y vertical/horizontal.
 *
 * Todo se refleja como atributos en <html> para que el CSS reaccione:
 *   class="is-native | is-framed"
 *   data-platform="ios | android"        (estilo de la app)
 *   data-orientation="portrait | landscape"
 *   data-theme="light | dark"
 *   data-form-factor="phone | tablet | desktop"   (equipo real)
 *
 * Parámetros de URL para forzar un modo (útil para presentar o probar):
 *   ?modo=nativo | marco     ?os=ios | android     ?orientacion=horizontal     ?tema=oscuro
 */

/** Medidas de pantalla (en px CSS) de los equipos simulados. */
export const DEVICES = {
  ios: { label: 'iPhone', screenW: 393, screenH: 852, bezel: 12, radius: 64 },
  android: { label: 'Android', screenW: 412, screenH: 892, bezel: 10, radius: 46 },
};

const STORAGE_KEY = 'mvdv.simulador';
/** Ventanas donde los controles van en un panel a la derecha (si no, arriba). */
export const SIDE_PANEL_MQ = '(min-width: 900px)';

/** Lee el equipo real a partir del user agent y de las capacidades táctiles. */
export function detectEnvironment() {
  const ua = navigator.userAgent;
  const touchPoints = navigator.maxTouchPoints || 0;

  // iPadOS 13+ se presenta como "Macintosh", pero tiene pantalla táctil.
  const isIPadOS = /Macintosh/.test(ua) && touchPoints > 1;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || isIPadOS;
  const isAndroid = /Android/i.test(ua);

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const shortSide = Math.min(window.screen.width, window.screen.height);

  const isPhone =
    /iPhone|iPod/.test(ua) ||
    (isAndroid && /Mobile/i.test(ua)) ||
    (coarsePointer && shortSide < 600);

  const isTablet = !isPhone && (isIPadOS || /iPad/.test(ua) || isAndroid || (coarsePointer && touchPoints > 0));

  return {
    platform: isIOS ? 'ios' : isAndroid ? 'android' : 'other',
    formFactor: isPhone ? 'phone' : isTablet ? 'tablet' : 'desktop',
    isPhone,
  };
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function initDevice() {
  const root = document.documentElement;
  const env = detectEnvironment();
  const params = new URLSearchParams(location.search);

  const forcedMode = params.get('modo');
  const mode =
    forcedMode === 'nativo' ? 'native' : forcedMode === 'marco' ? 'framed' : env.isPhone ? 'native' : 'framed';

  const paramOS = ['ios', 'android'].includes(params.get('os')) ? params.get('os') : null;
  const paramOrientation =
    params.get('orientacion') === 'horizontal' ? 'landscape' : params.get('orientacion') === 'vertical' ? 'portrait' : null;
  const paramTheme = params.get('tema') === 'oscuro' ? 'dark' : params.get('tema') === 'claro' ? 'light' : null;

  root.classList.add(`is-${mode}`);
  root.dataset.formFactor = env.formFactor;

  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn(api));

  // ---------------------------------------------------------------- Modo celular
  if (mode === 'native') {
    root.dataset.platform = paramOS || (env.platform === 'android' ? 'android' : 'ios');

    const landscapeMQ = window.matchMedia('(orientation: landscape)');
    const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');

    const applyOrientation = () => {
      root.dataset.orientation = landscapeMQ.matches ? 'landscape' : 'portrait';
      notify();
    };
    const applyTheme = () => {
      root.dataset.theme = paramTheme || (darkMQ.matches ? 'dark' : 'light');
      notify();
    };

    landscapeMQ.addEventListener('change', applyOrientation);
    darkMQ.addEventListener('change', applyTheme);
    applyOrientation();
    applyTheme();
  }

  // ---------------------------------------------------------------- Modo marco
  const saved = readSaved();
  const sim = {
    platform: paramOS || saved.platform || (env.platform === 'android' ? 'android' : 'ios'),
    orientation: paramOrientation || saved.orientation || 'portrait',
    theme: paramTheme || saved.theme || 'light',
    zoom: saved.zoom || 'fit', // 'fit' = llenar el alto de la ventana · número = zoom fijo (0.5 … 1.6)
  };
  let currentScale = 1;
  let fitScale = 1;

  const deviceEl = document.getElementById('device');
  const holderEl = document.getElementById('device-holder');

  /**
   * Tamaño del celular en pantalla.
   * · Zoom "Ajustar": llena el alto (o ancho) libre de la ventana, incluso más grande que el real (hasta 160 %).
   * · Zoom fijo: el que elija la persona; si no entra, el escenario se desplaza.
   * En ventanas anchas los controles van en un panel a la derecha, así el celular usa todo el alto.
   */
  function fit() {
    if (mode !== 'framed') return;
    const d = DEVICES[sim.platform];
    const landscape = sim.orientation === 'landscape';
    const screenW = landscape ? d.screenH : d.screenW;
    const screenH = landscape ? d.screenW : d.screenH;
    const frameW = screenW + d.bezel * 2;
    const frameH = screenH + d.bezel * 2;

    const toolbar = document.getElementById('sim-toolbar');
    const side = window.matchMedia(SIDE_PANEL_MQ).matches;
    const panelW = side ? (toolbar?.offsetWidth || 0) + 40 : 0;
    const panelH = side ? 0 : (toolbar?.offsetHeight || 0) + 24;
    const availW = window.innerWidth - panelW - 48;
    const availH = window.innerHeight - panelH - 40;
    fitScale = Math.max(0.3, Math.min(1.6, availW / frameW, availH / frameH));
    const scale = sim.zoom === 'fit' ? fitScale : Number(sim.zoom);
    currentScale = scale;

    deviceEl.style.setProperty('--screen-w', `${screenW}px`);
    deviceEl.style.setProperty('--screen-h', `${screenH}px`);
    deviceEl.style.setProperty('--bezel', `${d.bezel}px`);
    deviceEl.style.setProperty('--radius', `${d.radius}px`);
    deviceEl.style.setProperty('--scale', scale.toFixed(4));
    holderEl.style.width = `${frameW * scale}px`;
    holderEl.style.height = `${frameH * scale}px`;
  }

  function applySim() {
    root.dataset.platform = sim.platform;
    root.dataset.orientation = sim.orientation;
    root.dataset.theme = sim.theme;
    fit();
    notify();
  }

  if (mode === 'framed') {
    applySim();
    window.addEventListener('resize', fit);
  }

  const api = {
    mode,
    env,
    get platform() {
      return root.dataset.platform;
    },
    get orientation() {
      return root.dataset.orientation;
    },
    get theme() {
      return root.dataset.theme;
    },
    /** Zoom elegido ('fit' o número) y el tamaño real con el que se está dibujando. */
    get zoom() {
      return sim.zoom;
    },
    get scale() {
      return currentScale;
    },
    get fitScale() {
      return fitScale;
    },
    /** Solo en modo marco: cambia iPhone/Android, orientación o tema. */
    set(patch) {
      if (mode !== 'framed') return;
      Object.assign(sim, patch);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sim));
      applySim();
    },
    fit,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  return api;
}
