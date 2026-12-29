/**
 * Antes de reservar un paquete: cuándo viaja, cuántas personas y qué habitación.
 * "Continuar" lleva al paso de tours (#/tours?paquete=…) y de ahí al checkout. Lo elegido se recuerda mientras dure la sesión.
 */
import { icon } from '../js/icons.js';
import { formatPrice } from '../js/data.js';
import { totalFor } from '../js/flights.js';
import { GROUP, ROOM_TYPES, packageHref, travelWindow } from '../js/packages.js';
import { openSheet, toast } from './sheet.js';
import { fmtDate, fromKey, pickDates } from './pickers.js';

const COUNTS = [
  { key: 'adults', label: 'Adultos', hint: '12 años o más', min: 1 },
  { key: 'children', label: 'Niños', hint: 'De 2 a 11 años', min: 0 },
  { key: 'infants', label: 'Bebés', hint: 'Menores de 2 años, en brazos', min: 0 },
];

export function openPackageOptions(d, preset = {}) {
  const KEY = `mvdv.paquete.${d.id}`;
  const state = { start: null, end: null, adults: 2, children: 0, infants: 0, room: ROOM_TYPES[0] };
  try {
    Object.assign(state, JSON.parse(sessionStorage.getItem(KEY)));
  } catch {
    /* sin datos */
  }
  Object.assign(state, preset);
  const win = travelWindow(d.id); // rango para viajar que pone el administrador
  if (state.start && (state.start < win.from || state.end > win.to)) Object.assign(state, { start: null, end: null });

  const date = (key, label) => `
    <button type="button" class="field" data-dates>
      <span class="field__icon">${icon('calendar')}</span>
      <span class="field__text"><span class="field__label">${label}</span><span class="field__value" data-date="${key}"></span></span>
    </button>`;

  openSheet({
    title: `Tu viaje a ${d.name}`,
    body: `
      <div class="pkg-opt">
        <h3>¿Cuándo quieres viajar? <small>${d.duration}</small></h3>
        <div class="dates">${date('start', 'Ida')}${date('end', 'Regreso')}</div>
        <p class="pkg-opt__window">Disponible para viajar hasta el ${fromKey(win.to).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h3>¿Cuántas personas viajan?</h3>
        <div class="counter-list">
          ${COUNTS.map((c) => `
            <div class="counter">
              <div class="counter__text"><strong>${c.label}</strong><span>${c.hint}</span></div>
              <div class="stepper" data-count="${c.key}">
                <button type="button" data-step="-1" aria-label="Quitar ${c.label.toLowerCase()}">${icon('minus')}</button>
                <output aria-live="polite"></output>
                <button type="button" data-step="1" aria-label="Agregar ${c.label.toLowerCase()}">${icon('plus')}</button>
              </div>
            </div>`).join('')}
        </div>
        <h3>Habitación</h3>
        <div class="chips chips--wrap" data-rooms></div>
      </div>`,
    footer: `
      <div class="pkg-opt__foot">
        <div><small data-people></small><strong data-total></strong></div>
        <button type="button" class="btn btn--lg" data-go>Continuar</button>
      </div>`,
    onMount(el, sheet) {
      const people = () => state.adults + state.children + state.infants;
      const can = (c, step) => {
        const next = { ...state, [c.key]: state[c.key] + step };
        const n = next.adults + next.children + next.infants;
        return next[c.key] >= c.min && n >= GROUP.min && n <= GROUP.max && next.infants <= next.adults;
      };
      const paint = () => {
        ['start', 'end'].forEach((k) => {
          const v = el.querySelector(`[data-date="${k}"]`);
          v.textContent = state[k] ? fmtDate(state[k]) : 'Elegir';
          v.classList.toggle('is-empty', !state[k]);
        });
        COUNTS.forEach((c) => {
          const s = el.querySelector(`[data-count="${c.key}"]`);
          s.querySelector('output').textContent = state[c.key];
          s.querySelector('[data-step="-1"]').disabled = !can(c, -1);
          s.querySelector('[data-step="1"]').disabled = !can(c, 1);
        });
        el.querySelector('[data-rooms]').innerHTML = ROOM_TYPES.map((r) => {
          const on = r === state.room;
          return `<button type="button" class="chip${on ? ' is-active' : ''}" aria-pressed="${on}" data-room="${r}">${on ? icon('check', 'chip__check') : ''}${r}</button>`;
        }).join('');
        el.querySelector('[data-people]').textContent = `Total · ${people()} personas`;
        el.querySelector('[data-total]').textContent = formatPrice(totalFor(state, d.price));
        sessionStorage.setItem(KEY, JSON.stringify(state));
      };
      const chooseDates = async () => {
        // El paquete tiene noches fijas: se toca la salida y el regreso sale solo
        const r = await pickDates({ title: '¿Cuándo quieres viajar?', start: state.start, end: state.end, labels: ['Ida', 'Regreso'], nights: d.nights, min: win.from, max: win.to });
        if (!r) return;
        Object.assign(state, r);
        el.querySelectorAll('[data-dates]').forEach((f) => f.classList.remove('is-error'));
        paint();
      };
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-dates]')) return chooseDates();
        const step = e.target.closest('[data-step]');
        if (step && !step.disabled) {
          state[step.closest('[data-count]').dataset.count] += Number(step.dataset.step);
          return paint();
        }
        const room = e.target.closest('[data-room]');
        if (room) {
          state.room = room.dataset.room;
          return paint();
        }
        if (!e.target.closest('[data-go]')) return;
        if (!state.start) {
          el.querySelectorAll('[data-dates]').forEach((f) => f.classList.add('is-error'));
          el.querySelector('.sheet__body').scrollTo({ top: 0, behavior: 'smooth' });
          toast('Elige cuándo quieres viajar', { type: 'error' });
          return;
        }
        sheet.close();
        location.hash = packageHref(d.id, state, 'tours');
      });
      paint();
    },
  });
}
