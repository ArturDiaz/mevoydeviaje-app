/** Agregar tours a un paquete (paso opcional antes del checkout). Datos en js/tours.js. */
import { icon } from '../js/icons.js';
import { formatPrice } from '../js/data.js';
import { reveal } from '../js/collapse.js';
import { totalFor } from '../js/flights.js';
import { shortDate } from '../js/trips.js';
import { packageBooking, packageHref, tourPrice } from '../js/packages.js';
import { tourPhoto } from '../js/tours.js';

const KEY = 'mvdv.tours';

export function init(view, params) {
  const $ = (s) => view.querySelector(s);
  const b = packageBooking(params);
  if (!b) return location.replace('#/explorar');
  const { dest, search } = b;
  const people = search.adults + search.children + search.infants;
  const payers = search.adults + search.children; // los bebés no pagan tours

  // Lo elegido se recuerda al volver del checkout (mismo paquete y misma fecha)
  const tripKey = `${dest.id}|${search.legs[0].date}`;
  let chosen = new Set(b.tours.map((t) => t.id));
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved?.trip === tripKey) chosen = new Set(saved.ids);
  } catch {
    /* sin datos */
  }

  const back = $('#tr-back');
  back.href = back.dataset.back = `#/destino?id=${dest.id}`;
  $('#tr-name').textContent = `${dest.name} · ${dest.duration}`;
  $('#tr-when').textContent = `${shortDate(search.legs[0].date)} – ${shortDate(search.legs[1].date)} · ${people} personas`;

  $('#tr-list').innerHTML = b.allTours
    .map((t) => `
    <article class="tr-card" data-tour="${t.id}">
      <button type="button" class="tr-card__head" data-toggle aria-expanded="false" aria-controls="tr-${t.id}">
        <span class="tr-card__photo">${icon(t.icon)}<img src="${tourPhoto(t)}" alt="" referrerpolicy="no-referrer" /></span>
        <span class="tr-card__text">
          ${t.popular ? '<em>Más elegido</em>' : ''}
          <strong>${t.name}</strong>
          <small>${shortDate(t.date)} · ${t.time} · ${t.hours} h</small>
        </span>
        ${icon('chevron', 'tr-card__chev')}
      </button>
      <div class="tr-card__body" id="tr-${t.id}" hidden>
        <p>${t.text}</p>
        <ul>
          ${t.has.map((x) => `<li>${icon('check')}${x}</li>`).join('')}
          ${t.not ? `<li class="is-not">${icon('close')}${t.not} no incluido</li>` : ''}
        </ul>
      </div>
      <div class="tr-card__foot">
        <p><b>${formatPrice(t.price)}</b> por persona</p>
        <button type="button" class="btn btn--sm" data-add></button>
      </div>
    </article>`)
    .join('');

  // Sin internet: se quita la foto y queda el ícono de atrás
  view.querySelectorAll('.tr-card__photo img').forEach((img) => img.addEventListener('error', () => img.remove()));

  const picked = () => b.allTours.filter((t) => chosen.has(t.id));
  const paint = () => {
    view.querySelectorAll('[data-tour]').forEach((c) => {
      const on = chosen.has(c.dataset.tour);
      c.classList.toggle('is-on', on);
      const btn = c.querySelector('[data-add]');
      btn.classList.toggle('btn--ghost', !on);
      btn.setAttribute('aria-pressed', String(on));
      btn.innerHTML = on ? `${icon('check')}Agregado` : `${icon('plus')}Agregar`;
    });
    const n = chosen.size;
    $('#tr-label').textContent = n ? `Paquete + ${n} tour${n > 1 ? 's' : ''}` : 'Total del paquete';
    $('#tr-total').textContent = formatPrice(totalFor(search, dest.price) + tourPrice(picked(), payers));
    $('#tr-go').textContent = n ? 'Continuar' : 'Seguir sin tours';
    sessionStorage.setItem(KEY, JSON.stringify({ trip: tripKey, ids: [...chosen] }));
  };

  view.querySelector('.page').addEventListener('click', (e) => {
    const card = e.target.closest('[data-tour]');
    if (card && e.target.closest('[data-add]')) {
      const { tour } = card.dataset;
      chosen.has(tour) ? chosen.delete(tour) : chosen.add(tour);
      return paint();
    }
    const head = e.target.closest('[data-toggle]');
    if (head) {
      const open = head.getAttribute('aria-expanded') !== 'true';
      head.setAttribute('aria-expanded', String(open));
      return reveal(card.querySelector('.tr-card__body'), open);
    }
    if (e.target.closest('#tr-go')) {
      location.hash = packageHref(dest.id, { start: search.legs[0].date, ...search, room: b.room, tours: picked().map((t) => t.id) });
    }
  });
  paint();
}
