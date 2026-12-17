/**
 * Controles del simulador (solo en tablet / desktop).
 * En ventanas anchas es un panel a la derecha (el celular usa todo el alto);
 * en ventanas angostas vuelve a ser una barra arriba.
 *   Equipo: iPhone ↔ Android · Orientación: Vertical ↔ Horizontal · Tema: Claro ↔ Oscuro
 *   Zoom: − / + / Ajustar (llena el alto de la ventana)
 * Atajos: R gira · + / − zoom · 0 ajustar.
 */
import { icon } from '../js/icons.js';

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 1.6;
const ZOOM_STEP = 0.1;

export function renderSimToolbar(el, device) {
  const seg = (key, value, label, extra = '') => {
    const pressed = device[key] === value;
    return `<button type="button" data-key="${key}" data-value="${value}" aria-pressed="${pressed}">${extra}${label}</button>`;
  };
  const group = (title, html) => `
    <div class="sim-group">
      <span class="sim-group__title">${title}</span>
      ${html}
    </div>`;

  const draw = () => {
    const pct = Math.round(device.scale * 100);
    el.innerHTML = `
      <div class="sim-brand">
        <img class="logo-light" src="img/logo-mevoydeviaje-2026.png" alt="mevoydeviaje.com" />
        <img class="logo-dark" src="img/logo-mvdv-blanco-new.png" alt="mevoydeviaje.com" />
        <em>mockup</em>
      </div>
      ${group('Equipo', `
        <div class="sim-seg" role="group" aria-label="Sistema operativo">
          ${seg('platform', 'ios', 'iPhone')}
          ${seg('platform', 'android', 'Android')}
        </div>`)}
      ${group('Orientación', `
        <div class="sim-seg" role="group" aria-label="Orientación">
          ${seg('orientation', 'portrait', 'Vertical', icon('smartphone'))}
          ${seg('orientation', 'landscape', 'Horizontal', icon('smartphone', 'rot'))}
        </div>`)}
      ${group('Tema', `
        <div class="sim-seg" role="group" aria-label="Tema">
          ${seg('theme', 'light', 'Claro', icon('sun'))}
          ${seg('theme', 'dark', 'Oscuro', icon('moon'))}
        </div>`)}
      ${group('Zoom', `
        <div class="sim-zoom" role="group" aria-label="Zoom">
          <button type="button" class="sim-zoom__btn" data-zoom="-1" aria-label="Alejar" ${device.scale <= ZOOM_MIN + 0.001 ? 'disabled' : ''}>${icon('minus')}</button>
          <output class="sim-zoom__value" aria-live="polite">${pct} %</output>
          <button type="button" class="sim-zoom__btn" data-zoom="1" aria-label="Acercar" ${device.scale >= ZOOM_MAX - 0.001 ? 'disabled' : ''}>${icon('plus')}</button>
        </div>
        <button type="button" class="sim-fit" data-zoom="fit" aria-pressed="${device.zoom === 'fit'}">Ajustar a la ventana</button>`)}
      <p class="sim-hint">${icon('smartphone')}<span>Abre esta dirección en tu celular para verla a pantalla completa.</span></p>
      <p class="sim-keys"><kbd>R</kbd> girar · <kbd>+</kbd><kbd>−</kbd> zoom · <kbd>0</kbd> ajustar</p>`;
    device.fit();
  };

  const zoomBy = (dir) => {
    const next = Math.round((device.scale + dir * ZOOM_STEP) * 10) / 10;
    device.set({ zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next)) });
    draw();
  };

  el.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.key) device.set({ [btn.dataset.key]: btn.dataset.value });
    else if (btn.dataset.zoom === 'fit') device.set({ zoom: 'fit' });
    else if (btn.dataset.zoom) return zoomBy(Number(btn.dataset.zoom));
    draw();
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'r' || e.key === 'R') {
      device.set({ orientation: device.orientation === 'portrait' ? 'landscape' : 'portrait' });
      draw();
    } else if (e.key === '+' || e.key === '=') zoomBy(1);
    else if (e.key === '-' || e.key === '_') zoomBy(-1);
    else if (e.key === '0') {
      device.set({ zoom: 'fit' });
      draw();
    }
  });

  // Al cambiar el tamaño de la ventana, "Ajustar" recalcula el zoom: se actualiza el porcentaje
  window.addEventListener('resize', () => {
    const out = el.querySelector('.sim-zoom__value');
    if (out) out.textContent = `${Math.round(device.scale * 100)} %`;
  });

  // El aviso ahora vive dentro del panel
  document.getElementById('stage-hint')?.remove();

  draw();
}
