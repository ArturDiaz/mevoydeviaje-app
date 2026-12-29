/** Agregar tours a un paquete (paso opcional antes del checkout). Datos en js/tours.js. */
import { icon } from '../js/icons.js';
import { formatPrice } from '../js/data.js';
import { reveal } from '../js/collapse.js';
import { addDays, totalFor } from '../js/flights.js';
import { shortDate } from '../js/trips.js';
import { packageBooking, packageHref, pickTime, tourDays, tourIssue, tourKey, tourPrice, tourSlots } from '../js/packages.js';
import { isFullDay, tourLength, tourPhoto, tourSpan, tourTimes } from '../js/tours.js';

const KEY = 'mvdv.tours';

export function init(view, params) {
  const $ = (s) => view.querySelector(s);
  // Lo elegido se recuerda al volver del checkout (mismo paquete y misma fecha)
  const tripKey = `${params.get('paquete')}|${params.get('ida')}`;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved?.trip === tripKey && saved.picks) params.set('tours', saved.picks.join(','));
  } catch {
    /* sin datos */
  }
  const b = packageBooking(params);
  if (!b) return location.replace('#/explorar');
  const { dest, search } = b;
  const people = search.adults + search.children + search.infants;
  const payers = search.adults + search.children; // los bebés no pagan tours

  const chosen = new Map(b.tours.map((t) => [t.id, { day: t.day, time: t.time }])); // tour → día del viaje (0 = llegada) y salida
  const dateOf = (day) => addDays(search.legs[0].date, day);
  const days = Array.from({ length: dest.nights + 1 }, (_, i) => {
    const [dow, num] = shortDate(dateOf(i)).split(' ');
    const month = new Date(`${dateOf(i)}T12:00`).toLocaleDateString('es', { month: 'long' });
    return { dow, num, month };
  });
  const months = [...new Set(days.map((d) => d.month))].join(' – ');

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
          <span class="tr-tags">${t.popular ? '<em>Más elegido</em>' : ''}<em class="${isFullDay(t) ? 'is-full' : 'is-len'}">${tourLength(t)}</em></span>
          <strong>${t.name}</strong>
          <small data-when></small>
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
      <p class="tr-card__pair" data-pair hidden></p>
      <div class="tr-card__foot">
        <p><b>${formatPrice(t.price)}</b> por persona</p>
        <button type="button" class="btn btn--sm btn--ghost" data-add></button>
      </div>
      <div class="tr-days" data-days hidden>
        <p id="tr-q-${t.id}">¿Qué día lo quieres? <span>${months}</span></p>
        <div class="tr-days__row" role="group" aria-labelledby="tr-q-${t.id}">
          ${days.map((d, i) => `<button type="button" data-day="${i}" aria-label="${shortDate(dateOf(i))}"><small>${d.dow}</small><b>${d.num}</b></button>`).join('')}
        </div>
        ${tourTimes(t).length < 2 ? '' : `
        <p id="tr-h-${t.id}">¿A qué hora sales?</p>
        <div class="tr-days__row" role="group" aria-labelledby="tr-h-${t.id}">
          ${tourTimes(t).map((time) => `<button type="button" data-time="${time}"><b>${time}</b><small>a ${tourSpan({ ...t, time }).slice(-5)}</small></button>`).join('')}
        </div>`}
        <p class="tr-days__note" data-note aria-live="polite"></p>
      </div>
    </article>`)
    .join('');

  // Sin internet: se quita la foto y queda el ícono de atrás
  view.querySelectorAll('.tr-card__photo img').forEach((img) => img.addEventListener('error', () => img.remove()));

  const plus = $('#tr-plus');

  const picked = () => b.allTours.filter((t) => chosen.has(t.id)).map((t) => ({ ...t, ...chosen.get(t.id) }));
  const othersOf = (id) => picked().filter((t) => t.id !== id);
  // Tour corto que cabe el mismo día que otro ya agregado (hasta dos por día): se sugiere juntarlos
  const pairFor = (t) => {
    const list = picked();
    if (isFullDay(t)) return null;
    return list.find((o) => list.filter((x) => x.day === o.day).length === 1 && tourSlots(dest.id, t, o.day, list).length) || null;
  };
  const paint = () => {
    view.querySelectorAll('[data-tour]').forEach((c) => {
      const t = b.allTours.find((x) => x.id === c.dataset.tour);
      const on = chosen.has(t.id);
      const { day, time } = chosen.get(t.id) || {};
      const others = othersOf(t.id);
      const free = tourDays(dest.id, t, others);
      const pair = !on && pairFor(t);
      const open = [...new Set(free.flatMap((i) => tourSlots(dest.id, t, i, others)))]; // salidas que quedan libres
      c.querySelector('[data-when]').textContent = on
        ? `${shortDate(dateOf(day))} · ${tourSpan({ ...t, time })}`
        : !free.length
          ? 'Se cruza con lo que ya agregaste'
          : `${open.length > 1 ? `${open.length} horarios` : `Sale ${open[0]}`} · ${free.length > 1 ? `${free.length} días disponibles` : `solo ${shortDate(dateOf(free[0])).toLowerCase()}`}`;
      const tip = c.querySelector('[data-pair]');
      tip.hidden = !pair;
      if (pair) tip.textContent = `Cabe el ${shortDate(dateOf(pair.day)).toLowerCase()}, el mismo día que ${pair.name}`;
      const slots = on ? tourSlots(dest.id, t, day, others) : [];
      c.querySelectorAll('[data-time]').forEach((x) => {
        x.setAttribute('aria-pressed', String(on && x.dataset.time === time));
        x.setAttribute('aria-disabled', String(on && !slots.includes(x.dataset.time)));
      });
      c.querySelectorAll('[data-day]').forEach((d, i) => {
        d.setAttribute('aria-pressed', String(on && i === day));
        d.setAttribute('aria-disabled', String(!free.includes(i)));
      });
      const same = on && others.filter((o) => o.day === day);
      c.querySelector('[data-note]').textContent = same?.length
        ? `Ese día también tienes ${same.map((o) => `${o.name} (${o.time})`).join(' y ')}.`
        : '';
      reveal(c.querySelector('[data-days]'), on);
      c.classList.toggle('is-on', on);
      const btn = c.querySelector('[data-add]');
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled = !on && !free.length;
      btn.innerHTML = on ? `${icon('check')}Agregado` : `${icon('plus')}Agregar`;
    });
    const n = chosen.size;
    const label = n ? `+${n}` : '';
    if (plus.dataset.n !== label) {
      if (plus.dataset.n !== undefined && n) plus.animate?.([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 260);
      plus.dataset.n = label;
      plus.innerHTML = label || icon('plus');
    }
    $('#tr-label').textContent = n ? `Paquete + ${n} tour${n > 1 ? 's' : ''}` : 'Total del paquete';
    $('#tr-total').textContent = formatPrice(totalFor(search, dest.price) + tourPrice(picked(), payers));
    $('#tr-go').textContent = n ? 'Continuar' : 'Seguir sin tours';
    sessionStorage.setItem(KEY, JSON.stringify({ trip: tripKey, picks: picked().map(tourKey) }));
  };

  view.querySelector('.page').addEventListener('click', (e) => {
    const card = e.target.closest('[data-tour]');
    if (card && e.target.closest('[data-add]')) {
      const { tour } = card.dataset;
      if (chosen.has(tour)) chosen.delete(tour);
      else {
        const t = b.allTours.find((x) => x.id === tour);
        const day = pairFor(t)?.day ?? tourDays(dest.id, t, othersOf(tour))[0];
        chosen.set(tour, { day, time: pickTime(dest.id, t, day, othersOf(tour)) });
      }
      return paint();
    }
    const pick = e.target.closest('[data-day], [data-time]');
    if (pick) {
      const t = b.allTours.find((x) => x.id === card.dataset.tour);
      const now = chosen.get(t.id);
      const others = othersOf(t.id);
      const day = pick.dataset.day ? Number(pick.dataset.day) : now.day;
      // Al cambiar de día se mantiene la hora si se puede
      const time = pick.dataset.time || pickTime(dest.id, t, day, others, now.time);
      const tries = time ? [time] : tourTimes(t);
      const issues = [...new Set(tries.map((x) => tourIssue(dest.id, { ...t, time: x }, day, others)).filter(Boolean))];
      if (issues.length) {
        card.querySelector('[data-note]').textContent = `${pick.dataset.time || shortDate(dateOf(day))}: ${issues.join(' ')}`;
        return;
      }
      chosen.set(t.id, { day, time });
      return paint();
    }
    const head = e.target.closest('[data-toggle]');
    if (head) {
      const open = head.getAttribute('aria-expanded') !== 'true';
      head.setAttribute('aria-expanded', String(open));
      return reveal(card.querySelector('.tr-card__body'), open);
    }
    if (e.target.closest('#tr-go')) {
      location.hash = packageHref(dest.id, { start: search.legs[0].date, ...search, room: b.room, tours: picked().map(tourKey) });
    }
  });
  paint();
}
