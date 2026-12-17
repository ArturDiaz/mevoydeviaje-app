/**
 * pickers.js — Selectores reutilizables para formularios (hoteles, tours…).
 * Todos se abren como hoja deslizable y devuelven una promesa con lo elegido
 * (o null si el usuario cierra sin elegir).
 *
 *   const code = await pickPlace({ title: '¿A dónde vas?', value: 'CUZ' });
 *   const r    = await pickDates({ title: 'Fechas', range: true, start, end, labels: ['Entrada', 'Salida'] });
 *   const v    = await pickCounts({ title: 'Huéspedes', rows: [...], values: {...} });
 */
import { airports } from '../js/data.js';
import { icon } from '../js/icons.js';
import { openSheet } from './sheet.js';

// ---------------------------------------------------------------- Fechas
const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayKey = () => toKey(new Date());
export const fmtDate = (k) =>
  fromKey(k).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
const fmtDateLong = (k) => fromKey(k).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
export const nightsBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);

const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Ciudad (se usa la lista de aeropuertos: una ciudad por código). */
export const findPlace = (code) => airports.find((a) => a.code === code);

// =================================================================== Destino
export function pickPlace({ title = '¿A dónde vas?', value = null } = {}) {
  return new Promise((resolve) => {
    let result = null;
    const row = (a) => `
      <li><button type="button" class="airport${value === a.code ? ' is-selected' : ''}" data-code="${a.code}">
        <span class="airport__pin">${icon('pin')}</span>
        <span class="airport__text"><strong>${a.city}</strong><span>${a.country}</span></span>
        ${value === a.code ? icon('check', 'airport__check') : ''}
      </button></li>`;

    openSheet({
      title,
      full: true,
      body: `
        <label class="search-field">${icon('search')}
          <input type="search" placeholder="Ciudad o país" autocomplete="off" enterkeyhint="search" />
          <button type="button" class="search-field__clear" data-clear aria-label="Borrar búsqueda">${icon('close')}</button>
        </label>
        <div data-list></div>`,
      onClose: () => resolve(result),
      onMount(el, sheet) {
        const list = el.querySelector('[data-list]');
        const input = el.querySelector('input');
        const draw = () => {
          const q = normalize(input.value.trim());
          if (!q) {
            list.innerHTML = `
              <p class="airport-group">Destinos populares</p>
              <ul class="airport-list">${airports.filter((a) => a.popular).map(row).join('')}</ul>
              <p class="airport-group">Más destinos</p>
              <ul class="airport-list">${airports.filter((a) => !a.popular).map(row).join('')}</ul>`;
            return;
          }
          const found = airports.filter((a) => normalize(`${a.city} ${a.country}`).includes(q));
          list.innerHTML = found.length
            ? `<p class="airport-group">Resultados</p><ul class="airport-list">${found.map(row).join('')}</ul>`
            : '<p class="empty">No encontramos ese destino.</p>';
        };
        input.addEventListener('input', draw);
        list.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-code]');
          if (!btn) return;
          result = btn.dataset.code;
          sheet.close();
        });
        draw();
        setTimeout(() => input.focus({ preventScroll: true }), 420);
      },
    });
  });
}

// =================================================================== Calendario
export function pickDates({ title = 'Fechas', range = true, start = null, end = null, labels = ['Desde', 'Hasta'] } = {}) {
  return new Promise((resolve) => {
    let result = null;
    let selecting = 'start';
    const today = todayKey();

    const now = new Date();
    let monthsHtml = '';
    for (let i = 0; i < 12; i++) {
      const first = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      let cells = '<span></span>'.repeat((first.getDay() + 6) % 7);
      for (let d = 1; d <= days; d++) {
        const key = toKey(new Date(first.getFullYear(), first.getMonth(), d));
        cells += `<button type="button" class="cal-day${key === today ? ' is-today' : ''}" data-day="${key}"
          ${key < today ? 'disabled' : ''} aria-label="${fmtDateLong(key)}"><span>${d}</span></button>`;
      }
      const name = first.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
      monthsHtml += `<div class="cal-month" data-month="${toKey(first).slice(0, 7)}">
        <h3 class="cal-month__title">${name}</h3><div class="cal-grid">${cells}</div></div>`;
    }

    openSheet({
      title,
      full: true,
      body: `
        <div class="cal-summary"${range ? '' : ' style="grid-template-columns:1fr"'}>
          <div data-sum="start"><small>${labels[0]}</small><strong></strong></div>
          ${range ? `<div data-sum="end"><small>${labels[1]}</small><strong></strong></div>` : ''}
        </div>
        <div class="cal-weekdays"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
        ${monthsHtml}`,
      footer: '<button type="button" class="btn btn--block" data-done>Listo</button>',
      onClose: () => resolve(result),
      onMount(el, sheet) {
        const done = el.querySelector('[data-done]');
        const paint = () => {
          el.querySelectorAll('.cal-day').forEach((b) => {
            const k = b.dataset.day;
            b.classList.toggle('is-start', k === start);
            b.classList.toggle('has-end', k === start && Boolean(end));
            b.classList.toggle('is-end', k === end);
            b.classList.toggle('in-range', Boolean(start && end && k > start && k < end));
          });
          [['start', start], ['end', end]].forEach(([key, val]) => {
            const box = el.querySelector(`[data-sum="${key}"]`);
            if (!box) return;
            const strong = box.querySelector('strong');
            strong.textContent = val ? fmtDate(val) : 'Elige una fecha';
            strong.classList.toggle('is-empty', !val);
            box.classList.toggle('is-active', selecting === key);
          });
          const ready = range ? Boolean(start && end) : Boolean(start);
          done.disabled = !ready;
          done.style.opacity = ready ? '' : '0.5';
        };

        el.addEventListener('click', (e) => {
          const day = e.target.closest('[data-day]');
          if (day && !day.disabled) {
            const k = day.dataset.day;
            if (!range || selecting === 'start' || !start || k <= start) {
              start = k;
              end = range && end && end > k ? end : null;
              selecting = range ? 'end' : 'start';
            } else {
              end = k;
              selecting = 'start';
            }
            paint();
            return;
          }
          const sum = e.target.closest('[data-sum]');
          if (sum) {
            selecting = sum.dataset.sum === 'end' && start ? 'end' : 'start';
            paint();
          }
          if (e.target.closest('[data-done]') && !done.disabled) {
            result = { start, end: range ? end : null };
            sheet.close();
          }
        });

        paint();
        if (start) {
          const target = el.querySelector(`[data-month="${start.slice(0, 7)}"]`);
          const body = el.querySelector('.sheet__body');
          if (target) body.scrollTop = target.offsetTop - body.offsetTop - 120;
        }
      },
    });
  });
}

// =================================================================== Contadores
/**
 * rows: [{ key, label, hint, min, max }]   values: { key: número }
 * max puede ser una función (valores) => número, para reglas como "infantes ≤ adultos".
 */
export function pickCounts({ title, rows, values, note = '', button = 'Aplicar' }) {
  return new Promise((resolve) => {
    let result = null;
    const draft = { ...values };
    openSheet({
      title,
      body: `
        <div class="counter-list">
          ${rows
            .map(
              (r) => `
            <div class="counter">
              <div class="counter__text"><strong>${r.label}</strong><span>${r.hint || ''}</span></div>
              <div class="stepper" data-key="${r.key}">
                <button type="button" data-step="-1" aria-label="Quitar ${r.label.toLowerCase()}">${icon('minus')}</button>
                <output></output>
                <button type="button" data-step="1" aria-label="Agregar ${r.label.toLowerCase()}">${icon('plus')}</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>
        ${note ? `<p class="note">${note}</p>` : ''}`,
      footer: `<button type="button" class="btn btn--block" data-done>${button}</button>`,
      onClose: () => resolve(result),
      onMount(el, sheet) {
        const paint = () => {
          rows.forEach((r) => {
            const st = el.querySelector(`[data-key="${r.key}"]`);
            const max = typeof r.max === 'function' ? r.max(draft) : r.max;
            st.querySelector('output').textContent = draft[r.key];
            st.querySelector('[data-step="-1"]').disabled = draft[r.key] <= r.min;
            st.querySelector('[data-step="1"]').disabled = draft[r.key] >= max;
          });
        };
        el.addEventListener('click', (e) => {
          const step = e.target.closest('[data-step]');
          if (step && !step.disabled) {
            draft[step.closest('.stepper').dataset.key] += Number(step.dataset.step);
            // Ajusta los que quedaron por encima de su máximo (p. ej. infantes > adultos)
            rows.forEach((r) => {
              const max = typeof r.max === 'function' ? r.max(draft) : r.max;
              if (draft[r.key] > max) draft[r.key] = max;
            });
            paint();
          }
          if (e.target.closest('[data-done]')) {
            result = draft;
            sheet.close();
          }
        });
        paint();
      },
    });
  });
}
