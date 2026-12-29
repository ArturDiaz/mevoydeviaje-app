import { destinations, formatPrice, getDestination } from '../js/data.js';
import { favButton, mediaArt } from '../components/cards.js';
import { icon } from '../js/icons.js';
import { getPackage } from '../js/packages.js';
import { getTours } from '../js/tours.js';
import { fmtDuration } from '../js/flights.js';
import { legDuration, stopsText } from '../js/trips.js';
import { openSheet } from '../components/sheet.js';
import { legCard } from '../components/itinerary.js';
import { openPackageOptions } from '../components/package-options.js';
import { hotelGallery, hotelThumb } from '../components/hotel-photos.js';

// Lo incluido además de vuelo y hotel, en este orden (js/data.js → includes): [ícono, título, detalle]
const EXTRAS = {
  Seguro: () => ['shield', 'Seguro de viaje', 'Para todos los pasajeros, durante todo el viaje'],
  Traslado: () => ['bus', 'Traslados', 'Del aeropuerto al hotel y de regreso'],
  Tours: (tours) => ['compass', 'Tours con guía', tours.join(' · ')],
};
const stars = (n) => `<span class="hotel-stars" role="img" aria-label="${n} estrellas">${icon('star').repeat(n)}</span>`;

function openFlight(flight, book) {
  const bag = (ic, label, sub, on) => `
    <li class="tv-bag">
      <span class="tv-bag__icon">${icon(ic)}</span>
      <span class="tv-bag__label">${label}<small>${sub}</small></span>
      <span class="tv-bag__state ${on ? 'is-in' : 'is-out'}">${on ? 'Incluido' : 'No incluido'}</span>
    </li>`;
  openSheet({
    title: 'Vuelo ida y vuelta',
    full: true,
    body: `
      <div class="pkg-sheet">
        ${flight.legs.map((l, i) => legCard(flight, l, i)).join('')}
        <h3 class="section-title">Equipaje por persona</h3>
        <div class="tv-bagsbox"><section class="tv-pax"><ul class="tv-bags">
          ${bag('backpack', 'Artículo personal', 'Bajo el asiento', true)}
          ${bag('carryon', 'Equipaje de mano', 'Hasta 10 kg', true)}
          ${bag('luggage', 'Maleta de bodega', '23 kg', flight.checked)}
        </ul></section></div>
        <p class="pkg-note">${icon('info')}Clase económica. Los horarios pueden variar según la fecha que elijas; tu asesor te los confirma.</p>
      </div>`,
    footer: '<button type="button" class="btn btn--block" data-book>Elegir mis fechas</button>',
    onMount: (el, sheet) => el.querySelector('[data-book]').addEventListener('click', () => {
      sheet.close();
      book();
    }),
  });
}

function openHotel(d, hotel, book) {
  openSheet({
    title: 'Tu hotel',
    full: true,
    body: `
      <div class="pkg-sheet">
        ${hotelGallery(hotel)}
        <div class="hotel-info">
          ${stars(hotel.stars)}
          <h3>${hotel.title}</h3>
          <p class="muted with-icon">${icon('pin')}<span>${hotel.area}</span></p>
        </div>
        <dl class="facts">
          <div><dt>Entrada</dt><dd>${hotel.checkin}</dd></div>
          <div><dt>Salida</dt><dd>${hotel.checkout}</dd></div>
          <div><dt>Estadía</dt><dd>${d.nights} noches</dd></div>
        </dl>
        <ul class="hotel-list">
          ${[hotel.meals, ...hotel.services].map((s) => `<li>${icon('check')}${s}</li>`).join('')}
        </ul>
        <p class="pkg-note">${icon('info')}Hotel referencial: según disponibilidad puede ser otro de la misma categoría.${hotel.photos.length ? '' : ' Imágenes ilustrativas.'}</p>
      </div>`,
    footer: '<button type="button" class="btn btn--block" data-book>Elegir mis fechas</button>',
    onMount: (el, sheet) => el.querySelector('[data-book]').addEventListener('click', () => {
      sheet.close();
      book();
    }),
  });
}

export function init(view, params) {
  const d = getDestination(params.get('id')) || destinations[0];
  const $ = (sel) => view.querySelector(sel);

  const hero = $('#hero');
  hero.style.setProperty('--c1', d.colors[0]);
  hero.style.setProperty('--c2', d.colors[1]);
  if (d.image) {
    // Ruta absoluta: dentro de una variable CSS, url() se resolvería respecto a la hoja de estilos
    hero.style.setProperty('--img', `url('${new URL(d.image, document.baseURI).href}')`);
    hero.classList.add('has-img');
  }
  hero.insertAdjacentHTML('afterbegin', mediaArt(d));

  $('#fav-slot').outerHTML = favButton(d).replace('class="fav', 'class="round-btn fav');
  $('#d-tag').textContent = d.tag;
  $('#d-name').textContent = d.name;
  $('#d-country').textContent = `${d.country} · ${d.summary}`;
  $('#d-rating').textContent = `${d.rating} (${d.reviews.toLocaleString('en-US')})`;
  $('#d-duration').textContent = d.duration;
  $('#d-desc').textContent = d.description;
  $('#d-price').textContent = formatPrice(d.price);

  // Reservar: primero fechas, personas y habitación; de ahí al checkout
  const book = () => openPackageOptions(d);
  $('#d-book').addEventListener('click', book);
  // Desde el carrito (reserva vencida): se abre con las mismas personas, solo faltan las fechas
  if (params.get('reservar')) {
    const n = (k) => Number(params.get(k)) || 0;
    openPackageOptions(d, { start: null, end: null, adults: n('adt') || 2, children: n('chd'), infants: n('inf') });
  }

  const { flight, hotel } = getPackage(d.id);
  const row = (what, media, title, sub) => `
    <button type="button" class="pkg-row" data-open="${what}">
      ${media}
      <span class="pkg-row__text"><strong>${title}</strong><small>${sub}</small><em>Ver detalle</em></span>
      ${icon('chevron')}
    </button>`;
  const logo = `<span class="airline-badge"><img src="${new URL(`img/logos/${flight.airline}.png`, document.baseURI).href}" alt="" width="55" height="55" /></span>`;
  $('#d-rows').innerHTML =
    row('flight', logo, 'Vuelo ida y vuelta', `${flight.airlineName} · ${stopsText(flight.legs[0]).split(' · ')[0]} · ${fmtDuration(legDuration(flight.legs[0]))}`) +
    row('hotel', hotelThumb(hotel), hotel.title, `${hotel.stars} estrellas · ${d.nights} noches · ${hotel.meals.split(':')[0]}`);
  $('#d-rows').addEventListener('click', (e) => {
    const what = e.target.closest('[data-open]')?.dataset.open;
    if (what === 'flight') openFlight(flight, book);
    if (what === 'hotel') openHotel(d, hotel, book);
  });
  const { included } = getTours(d.id);
  $('#d-includes').innerHTML = Object.keys(EXTRAS)
    .filter((x) => d.includes.includes(x))
    .map((x) => {
      const [ic, title, sub] = EXTRAS[x](included.map((t) => t.name));
      return `<li><span class="includes__icon">${icon(ic)}</span><span><strong>${title}</strong><small>${sub}</small></span></li>`;
    })
    .join('');

  document.title = `${d.name} · Mockup`;
}
