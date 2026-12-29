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
import { openSheet, toast } from './sheet.js';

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
/** Solo paquetes (nights): texto bajo el primer y último día, "Ida" y "Regreso" (lo pinta .cal-day span::after) */
function tagDay(btn, start, end, labels = ['Ida', 'Regreso']) {
  const k = btn.dataset.day;
  const tag = k === start && k === end ? 'Mismo día' : k === start ? labels[0] : k === end ? labels[1] : '';
  const num = btn.firstElementChild;
  if (tag) num.dataset.tag = tag;
  else delete num.dataset.tag;
}

// nights: estadía fija (paquetes). Se toca solo el día de salida y el regreso se marca solo.
// min / max: rango permitido (AAAA-MM-DD); el viaje completo debe caber y solo se muestran esos meses.
export function pickDates({ title = 'Fechas', range = true, start = null, end = null, labels = ['Desde', 'Hasta'], nights = 0, min = null, max = null } = {}) {
  return new Promise((resolve) => {
    let result = null;
    let selecting = 'start';
    const today = todayKey();

    const from = min && min > today ? min : today;
    const shift = (k, n) => {
      const d = fromKey(k);
      d.setDate(d.getDate() + n);
      return toKey(d);
    };
    const lastStart = max && shift(max, -nights); // última salida para volver dentro del rango
    const longDay = (k) => fromKey(k).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });

    const now = fromKey(from);
    let monthsHtml = '';
    for (let i = 0; i < 12; i++) {
      const first = new Date(now.getFullYear(), now.getMonth() + i, 1);
      if (max && toKey(first) > max) break;
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      // El primer mes empieza en la semana actual (las semanas ya pasadas no se muestran)
      const d0 = i === 0 ? Math.max(1, now.getDate() - ((now.getDay() + 6) % 7)) : 1;
      let cells = d0 === 1 ? '<span></span>'.repeat((first.getDay() + 6) % 7) : '';
      for (let d = d0; d <= days; d++) {
        const key = toKey(new Date(first.getFullYear(), first.getMonth(), d));
        cells += `<button type="button" class="cal-day${key === today ? ' is-today' : ''}${max && key > lastStart && key <= max ? ' is-late' : ''}" data-day="${key}"
          ${key < from || (max && key > max) ? 'disabled' : ''} aria-label="${fmtDateLong(key)}"><span>${d}</span></button>`;
      }
      const name = first.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
      monthsHtml += `<div class="cal-month" data-month="${toKey(first).slice(0, 7)}">
        <h3 class="cal-month__title">${name}</h3><div class="cal-grid">${cells}</div></div>`;
    }

    openSheet({
      title,
      full: true,
      body: `
        ${max ? `<p class="cal-range">${icon('calendar')}<span>Viaja entre el <b>${longDay(from)}</b> y el <b>${longDay(max)}</b></span></p>` : ''}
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
            if (nights) tagDay(b, start, end, labels);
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
            if (max && k > lastStart) {
              toast(`Con ${nights} noches, la última salida es el ${longDay(lastStart)}`, { type: 'error' });
              return;
            }
            if (nights) {
              start = k;
              end = shift(k, nights);
            } else if (!range || selecting === 'start' || !start || k <= start) {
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
          if (sum && !nights) {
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

// =================================================================== Una fecha (nacimiento, vencimientos…)
/**
 * Calendario de un solo día con mes y año elegibles, para fechas lejanas (pasadas o futuras).
 *   const key = await pickDay({ title: 'Fecha de nacimiento', value, min, max, view });
 * value/min/max/view son claves AAAA-MM-DD; view es el mes que se muestra si no hay value.
 * Los días fuera de [min, max] quedan deshabilitados. Devuelve la clave elegida o null.
 */
export function pickDay({ title = 'Elige una fecha', value = null, min = '1900-01-01', max = '2100-12-31', view = null } = {}) {
  return new Promise((resolve) => {
    let result = null;
    let picked = value;
    const clamp = (k) => (k < min ? min : k > max ? max : k);
    const start = fromKey(clamp(value || view || todayKey()));
    let y = start.getFullYear();
    let m = start.getMonth();
    const minD = fromKey(min);
    const maxD = fromKey(max);
    const MONTHS = Array.from({ length: 12 }, (_, i) =>
      new Date(2000, i, 1).toLocaleDateString('es-PE', { month: 'long' }).replace(/^./, (c) => c.toUpperCase()),
    );
    const years = [];
    for (let yy = maxD.getFullYear(); yy >= minD.getFullYear(); yy--) years.push(yy);

    openSheet({
      title,
      body: `
        <div class="dp1">
          <div class="dp1__nav">
            <button type="button" class="dp1__arrow" data-step="-1" aria-label="Mes anterior">${icon('chevron-left')}</button>
            <label class="dp1__sel"><select data-m aria-label="Mes">${MONTHS.map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select>${icon('chevron', 'dp1__chev')}</label>
            <label class="dp1__sel"><select data-y aria-label="Año">${years.map((yy) => `<option value="${yy}">${yy}</option>`).join('')}</select>${icon('chevron', 'dp1__chev')}</label>
            <button type="button" class="dp1__arrow" data-step="1" aria-label="Mes siguiente">${icon('chevron')}</button>
          </div>
          <div class="cal-weekdays dp1__weekdays"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
          <div class="cal-grid" data-grid></div>
          <p class="dp1__picked" data-picked></p>
        </div>`,
      footer: '<button type="button" class="btn btn--block" data-done>Listo</button>',
      onClose: () => resolve(result),
      onMount(el, sheet) {
        const grid = el.querySelector('[data-grid]');
        const selM = el.querySelector('[data-m]');
        const selY = el.querySelector('[data-y]');
        const done = el.querySelector('[data-done]');
        const today = todayKey();

        const render = () => {
          // no salir del rango permitido
          if (y < minD.getFullYear() || (y === minD.getFullYear() && m < minD.getMonth())) [y, m] = [minD.getFullYear(), minD.getMonth()];
          if (y > maxD.getFullYear() || (y === maxD.getFullYear() && m > maxD.getMonth())) [y, m] = [maxD.getFullYear(), maxD.getMonth()];
          selM.value = String(m);
          selY.value = String(y);
          const first = new Date(y, m, 1);
          const days = new Date(y, m + 1, 0).getDate();
          let cells = '<span></span>'.repeat((first.getDay() + 6) % 7);
          for (let d = 1; d <= days; d++) {
            const key = toKey(new Date(y, m, d));
            const cls = `${key === today ? ' is-today' : ''}${key === picked ? ' is-start' : ''}`;
            cells += `<button type="button" class="cal-day${cls}" data-day="${key}" ${key < min || key > max ? 'disabled' : ''}
              aria-label="${fmtDateLong(key)}"><span>${d}</span></button>`;
          }
          grid.innerHTML = cells;
          el.querySelector('[data-step="-1"]').disabled = y === minD.getFullYear() && m === minD.getMonth();
          el.querySelector('[data-step="1"]').disabled = y === maxD.getFullYear() && m === maxD.getMonth();
          el.querySelector('[data-picked]').textContent = picked
            ? fromKey(picked).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })
            : 'Toca un día';
          done.disabled = !picked;
          done.style.opacity = picked ? '' : '0.5';
        };

        // Si ya hay un día elegido y se cambia el mes o el año, se conserva el día en el nuevo mes
        // (12 mar 2031 → año 2033 = 12 mar 2033). Si ese mes es más corto, va al último día;
        // si queda fuera del rango permitido, se ajusta al límite.
        const keepDay = () => {
          if (!picked) return;
          const day = Math.min(fromKey(picked).getDate(), new Date(y, m + 1, 0).getDate());
          picked = clamp(toKey(new Date(y, m, day)));
        };
        selM.addEventListener('change', () => ((m = Number(selM.value)), keepDay(), render()));
        selY.addEventListener('change', () => ((y = Number(selY.value)), keepDay(), render()));
        el.addEventListener('click', (e) => {
          const step = e.target.closest('[data-step]');
          if (step && !step.disabled) {
            const d = new Date(y, m + Number(step.dataset.step), 1);
            [y, m] = [d.getFullYear(), d.getMonth()];
            keepDay();
            render();
            return;
          }
          const day = e.target.closest('[data-day]');
          if (day && !day.disabled) {
            picked = day.dataset.day;
            render();
            return;
          }
          if (e.target.closest('[data-done]') && picked) {
            result = picked;
            sheet.close();
          }
        });
        render();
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
