/**
 * Antes de reservar un paquete: en qué salida confirmada viaja (fechas exactas), cuántas personas y qué habitación.
 * "Continuar" lleva al paso de tours (#/tours?paquete=…) y de ahí al checkout. Lo elegido se recuerda mientras dure la sesión.
 */
import { icon } from '../js/icons.js';
import { formatPrice } from '../js/data.js';
import { totalFor } from '../js/flights.js';
import { GROUP, ROOM_TYPES, packageDepartures, packageHref } from '../js/packages.js';
import { openSheet, toast } from './sheet.js';
import { fromKey } from './pickers.js';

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
  const departures = packageDepartures(d.id);
  if (!departures.some((x) => x.start === state.start)) Object.assign(state, { start: null, end: null });

  const part = (key, opts) => fromKey(key).toLocaleDateString('es-PE', opts).replace(/[.,]/g, '');
  // "12 – 16 ene" o, si cambia el mes, "30 ene – 3 feb"
  const span = ({ start, end }) => {
    const [a, b] = [start, end].map((x) => part(x, { month: 'short' }));
    return `${part(start, { day: 'numeric' })}${a === b ? '' : ` ${a}`} – ${part(end, { day: 'numeric' })} ${b}`;
  };
  const week = (x) => part(x, { weekday: 'long' });

  openSheet({
    title: `Tu viaje a ${d.name}`,
    body: `
      <div class="pkg-opt">
        <h3>Elige tu salida <small>${d.duration}</small></h3>
        <div class="pkg-dep" role="radiogroup" aria-label="Salidas confirmadas">
          ${departures.map((x) => `
            <button type="button" class="pkg-dep__item" role="radio" data-dep="${x.start}">
              <strong>${span(x)}</strong><small>De ${week(x.start)} a ${week(x.end)}</small>
            </button>`).join('') || '<p class="pkg-opt__window">Por ahora no hay salidas. Pronto publicaremos nuevas fechas.</p>'}
        </div>
        ${departures.length ? `<p class="pkg-opt__window">${icon('check')}Salidas confirmadas, en fechas exactas</p>` : ''}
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
        el.querySelectorAll('[data-dep]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.dep === state.start)));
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
      el.addEventListener('click', (e) => {
        const dep = e.target.closest('[data-dep]');
        if (dep) {
          Object.assign(state, departures.find((x) => x.start === dep.dataset.dep));
          el.querySelector('.pkg-dep').classList.remove('is-error');
          return paint();
        }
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
          el.querySelector('.pkg-dep').classList.add('is-error');
          el.querySelector('.sheet__body').scrollTo({ top: 0, behavior: 'smooth' });
          toast('Elige tu salida', { type: 'error' });
          return;
        }
        sheet.close();
        location.hash = packageHref(d.id, state, 'tours');
      });
      paint();
    },
  });
}
