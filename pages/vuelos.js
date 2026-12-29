/**
 * Buscador de vuelos: ida y vuelta, solo ida o multidestino (de 2 a 5 tramos, como en
 * mevoydeviaje.com), con pasajeros y cabina.
 * Cada campo abre un selector propio de la app (hoja deslizable), no los del navegador.
 * La búsqueda se recuerda mientras la pestaña del navegador siga abierta.
 */
import { airports, cabins, currency, CURRENCIES, formatPrice } from '../js/data.js';
import { getOffer } from '../js/offers.js';
import { addDays, cheapestPrice, encodeSearch, decodeSearch } from '../js/flights.js';
import { icon } from '../js/icons.js';
import { pastTrips } from '../js/trips.js';
import { isLoggedIn } from '../js/session.js';
import { openSheet, toast } from '../components/sheet.js';

const STORE_KEY = 'mvdv.busquedaVuelos';
const RECENT_KEY = 'mvdv.vuelosRecientes';

// ---------------------------------------------------------------- Fechas
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const todayKey = () => toKey(new Date());
const fmtDate = (k) =>
  fromKey(k)
    .toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/[.,]/g, '');
const fmtDateLong = (k) =>
  fromKey(k).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

// ---------------------------------------------------------------- Textos
const findAirport = (code) => airports.find((a) => a.code === code);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function passengersText(s) {
  const parts = [plural(s.adults, 'adulto', 'adultos')];
  if (s.children) parts.push(plural(s.children, 'niño', 'niños'));
  if (s.infants) parts.push(plural(s.infants, 'infante', 'infantes'));
  const cabin = cabins.find((c) => c.id === s.cabin)?.label || '';
  return `${parts.join(', ')} · ${cabin}`;
}

// ---------------------------------------------------------------- Estado
const MIN_LEGS = 2;
const MAX_LEGS = 5; // igual que en la web
const emptyLeg = () => ({ origin: null, destination: null, date: null });

const DEFAULT_STATE = {
  trip: 'round', // round | oneway | multi
  origin: 'LIM',
  destination: null,
  depart: null,
  return: null,
  legs: [emptyLeg(), emptyLeg()],
  adults: 1,
  children: 0,
  infants: 0,
  cabin: 'economy',
};

function loadState() {
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(STORE_KEY)) || {};
  } catch {
    /* sin datos */
  }
  const state = { ...DEFAULT_STATE, ...saved };
  state.legs = Array.isArray(saved.legs) && saved.legs.length >= MIN_LEGS ? saved.legs : [emptyLeg(), emptyLeg()];
  const today = todayKey();
  if (state.depart && state.depart < today) {
    state.depart = null;
    state.return = null;
  }
  state.legs.forEach((l) => {
    if (l.date && l.date < today) l.date = null;
  });
  return state;
}

function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    /* sin datos */
  }
  return [
    { origin: 'LIM', destination: 'CUZ', text: 'Ida y vuelta · 2 adultos' },
    { origin: 'LIM', destination: 'CTG', text: 'Ida y vuelta · 1 adulto' },
    { origin: 'LIM', destination: 'PUJ', text: 'Solo ida · 2 adultos' },
  ];
}

// =================================================================== Página
export function init(view, params) {
  const state = loadState();

  // Viene de una tarjeta de oferta (#/vuelos?offer=EZE): ruta y fechas ya cargadas, como en la web
  const offer = getOffer(params?.get('offer')?.toUpperCase());
  if (offer) {
    Object.assign(state, { trip: 'round', origin: 'LIM', destination: offer.code, depart: offer.depart, return: offer.return });
    setTimeout(() => toast(`Oferta a ${offer.city} desde ${formatPrice(offer.price)}`), 350);
    // Se aplica una sola vez: al volver a esta pantalla no debe pisar lo que el usuario cambió
    history.replaceState(history.state, '', '#/vuelos');
  }
  // Viene del carrito, de una reserva vencida (#/vuelos?repetir=…): misma ruta, pasajeros y cabina,
  // pero las fechas quedan vacías para elegir unas nuevas (el calendario se abre solo)
  const again = params?.get('repetir') && decodeSearch(new URLSearchParams(params.get('repetir')));
  if (again) {
    Object.assign(state, {
      trip: again.trip,
      origin: again.legs[0].from,
      destination: again.legs[0].to,
      depart: null,
      return: null,
      adults: again.adults,
      children: again.children,
      infants: again.infants,
      cabin: again.cabin,
    });
    if (again.trip === 'multi') state.legs = again.legs.map((l) => ({ origin: l.from, destination: l.to, date: null }));
    history.replaceState(history.state, '', '#/vuelos');
    setTimeout(() => toast('Elige tus nuevas fechas'), 350);
  }
  // Viene del buscador del inicio (#/vuelos?buscar=destino): se abre directo la lista de destinos
  const openDest = params?.get('buscar') === 'destino' && !offer;
  if (openDest) history.replaceState(history.state, '', '#/vuelos');
  const form = view.querySelector('#flight-form');
  const $ = (sel) => view.querySelector(sel);
  const save = () => sessionStorage.setItem(STORE_KEY, JSON.stringify(state));

  // ---------------------------------------------------------------- Pintar valores
  function setValue(name, text, placeholder) {
    const el = view.querySelector(`[data-value="${name}"]`);
    el.textContent = text || placeholder;
    el.classList.toggle('is-empty', !text);
    if (text) view.querySelector(`[data-pick="${name}"]`)?.classList.remove('is-error');
  }

  function render() {
    const o = findAirport(state.origin);
    const d = findAirport(state.destination);
    setValue('origin', o && `${o.city} (${o.code})`, '¿Desde dónde viajas?');
    setValue('destination', d && `${d.city} (${d.code})`, '¿A dónde vas?');
    $('[data-sub="origin"]').textContent = o ? o.name : '';
    $('[data-sub="destination"]').textContent = d ? d.name : '';

    setValue('depart', state.depart && fmtDate(state.depart), 'Elegir');
    const returnBtn = $('[data-pick="return"]');
    if (state.trip === 'oneway') {
      setValue('return', '', 'Sin regreso');
      returnBtn.disabled = true;
    } else {
      returnBtn.disabled = false;
      setValue('return', state.return && fmtDate(state.return), 'Elegir');
    }
    setValue('passengers', passengersText(state), '');

    view.querySelectorAll('[data-trip]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.trip === state.trip)));
    form.dataset.trip = state.trip;
    renderLegs();
    save();
  }

  // ---------------------------------------------------------------- Multidestino: tramos
  function legField(i, kind, label, value, sub, iconHtml) {
    return `
      <button type="button" class="field" data-pick="${kind}" data-leg="${i}">
        <span class="field__icon">${iconHtml}</span>
        <span class="field__text">
          <span class="field__label">${label}</span>
          <span class="field__value${value ? '' : ' is-empty'}">${value || (kind === 'date' ? 'Elegir' : kind === 'origin' ? '¿Desde dónde?' : '¿A dónde?')}</span>
          ${sub ? `<span class="field__sub">${sub}</span>` : ''}
        </span>
      </button>`;
  }

  function renderLegs() {
    if (state.trip !== 'multi') {
      $('#legs').innerHTML = '';
      return;
    }
    const legs = state.legs;
    $('#legs').innerHTML =
      legs
        .map((leg, i) => {
          const o = findAirport(leg.origin);
          const d = findAirport(leg.destination);
          return `
          <div class="leg">
            <div class="leg__head">
              <span class="leg__num">Tramo ${i + 1}</span>
              ${i >= MIN_LEGS ? `<button type="button" class="leg__remove" data-remove-leg="${i}" aria-label="Quitar tramo ${i + 1}">${icon('close')}</button>` : ''}
            </div>
            <div class="leg__body">
              <div class="route">
                ${legField(i, 'origin', 'Origen', o && `${o.city} (${o.code})`, '', icon('plane', 'takeoff'))}
                ${legField(i, 'destination', 'Destino', d && `${d.city} (${d.code})`, '', icon('plane', 'landing'))}
              </div>
              ${legField(i, 'date', 'Fecha', leg.date && fmtDate(leg.date), '', icon('calendar'))}
            </div>
          </div>`;
        })
        .join('') +
      (legs.length < MAX_LEGS
        ? `<button type="button" class="add-leg" data-add-leg>${icon('plus')}Agregar tramo</button>`
        : `<p class="note">Puedes buscar hasta ${MAX_LEGS} tramos.</p>`);
  }

  $('#legs').addEventListener('click', (e) => {
    const remove = e.target.closest('[data-remove-leg]');
    if (remove) {
      state.legs.splice(Number(remove.dataset.removeLeg), 1);
      render();
      return;
    }
    if (e.target.closest('[data-add-leg]')) {
      const last = state.legs[state.legs.length - 1];
      // El nuevo tramo sale desde donde terminó el anterior
      state.legs.push({ origin: last.destination, destination: null, date: null });
      render();
      const i = state.legs.length - 1;
      setTimeout(() => {
        $(`.leg:nth-child(${i + 1})`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        pickAirport(state.legs[i].origin ? 'destination' : 'origin', i);
      }, 120);
    }
  });

  // ---------------------------------------------------------------- Tipo de viaje
  view.querySelectorAll('[data-trip]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const prev = state.trip;
      state.trip = btn.dataset.trip;
      if (state.trip === 'oneway') state.return = null;
      // Al pasar a multidestino, el primer tramo arranca con lo que ya se había elegido
      if (state.trip === 'multi' && prev !== 'multi') {
        const [first, second] = state.legs;
        first.origin ||= state.origin;
        first.destination ||= state.destination;
        first.date ||= state.depart;
        if (second) second.origin ||= first.destination;
      }
      render();
    }),
  );

  // ---------------------------------------------------------------- Invertir ruta
  $('#swap').addEventListener('click', (e) => {
    [state.origin, state.destination] = [state.destination, state.origin];
    e.currentTarget.classList.toggle('is-spinning');
    render();
  });

  // ---------------------------------------------------------------- Abrir selectores
  form.addEventListener('click', (e) => {
    const field = e.target.closest('[data-pick]');
    if (!field) return;
    const what = field.dataset.pick;
    const leg = field.dataset.leg !== undefined ? Number(field.dataset.leg) : null;
    if (what === 'origin' || what === 'destination') pickAirport(what, leg);
    else if (what === 'depart' || what === 'return') pickDates(what);
    else if (what === 'date') pickDates('depart', leg);
    else if (what === 'passengers') pickPassengers();
  });

  // =================================================================== Selector de aeropuertos
  // legIndex: número de tramo en multidestino; null para ida y vuelta / solo ida
  function pickAirport(which, legIndex = null) {
    const otherKey = which === 'origin' ? 'destination' : 'origin';
    const ref = legIndex === null ? state : state.legs[legIndex];

    // sub: texto bajo la ciudad (por defecto, el nombre del aeropuerto)
    const airportRow = (a, sub = a.name) => `
      <li><button type="button" class="airport${ref[which] === a.code ? ' is-selected' : ''}" data-code="${a.code}">
        <span class="airport__code">${a.code}</span>
        <span class="airport__text"><strong>${a.city}, ${a.country}</strong><span>${sub}</span></span>
        ${ref[which] === a.code ? icon('check', 'airport__check') : ''}
      </button></li>`;

    const title = which === 'origin' ? '¿Desde dónde viajas?' : '¿A dónde vas?';
    openSheet({
      title: legIndex === null ? title : `Tramo ${legIndex + 1} · ${which === 'origin' ? 'Origen' : 'Destino'}`,
      full: true,
      body: `
        <label class="search-field">${icon('search')}
          <input type="search" placeholder="Ciudad, país o código" autocomplete="off" enterkeyhint="search" />
          <button type="button" class="search-field__clear" data-clear aria-label="Borrar búsqueda">${icon('close')}</button>
        </label>
        <div data-list></div>`,
      onMount(el, sheet) {
        const list = el.querySelector('[data-list]');
        const input = el.querySelector('input');

        // Destino: primero lo personal. Cada ciudad sale una sola vez en toda la lista.
        //  · Viajes frecuentes: solo con cuenta (salen de sus viajes hechos)
        //  · Búsquedas recientes: también como invitado (se guardan en el teléfono)
        const personal = () => {
          if (which !== 'destination') return { recent: [], frequent: [] };
          const used = new Set([ref.origin]);
          const take = (items) =>
            items
              .filter(({ code }) => findAirport(code) && !used.has(code) && used.add(code))
              .slice(0, 3)
              .map(({ code, sub }) => ({ airport: findAirport(code), sub }));
          const frequent = isLoggedIn()
            ? take([...pastTrips].sort((a, b) => b.times - a.times).map((t) => ({ code: t.code, sub: `Viajaste ${t.times} veces · última en ${t.when.toLowerCase()}` })))
            : [];
          const recent = take(loadRecent().map((r) => ({ code: r.destination, sub: `Desde ${findAirport(r.origin)?.city || r.origin} · ${r.text}` })));
          return { recent, frequent };
        };
        const group = (title, rows) => (rows.length ? `<p class="airport-group">${title}</p><ul class="airport-list">${rows.join('')}</ul>` : '');

        const draw = () => {
          const q = normalize(input.value.trim());
          if (!q) {
            const { recent, frequent } = personal();
            const shown = new Set([...recent, ...frequent].map((p) => p.airport.code));
            const rest = airports.filter((a) => !shown.has(a.code));
            const row = (p) => airportRow(p.airport, p.sub);
            list.innerHTML =
              group('Búsquedas recientes', recent.map(row)) +
              group('Tus viajes frecuentes', frequent.map(row)) +
              group('Destinos populares', rest.filter((a) => a.popular).map((a) => airportRow(a))) +
              group('Todos los aeropuertos', rest.filter((a) => !a.popular).map((a) => airportRow(a)));
            return;
          }
          const found = airports.filter((a) => normalize(`${a.code} ${a.city} ${a.country} ${a.name}`).includes(q));
          list.innerHTML = found.length
            ? `<p class="airport-group">Resultados</p><ul class="airport-list">${found.map((a) => airportRow(a)).join('')}</ul>`
            : '<p class="empty">No encontramos ese destino.</p>';
        };

        input.addEventListener('input', draw);
        list.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-code]');
          if (!btn) return;
          const code = btn.dataset.code;
          // Si eligió el mismo aeropuerto que el otro campo, se intercambian
          if (ref[otherKey] === code) ref[otherKey] = ref[which];
          ref[which] = code;
          // Multidestino: el siguiente tramo sale desde este destino si aún no tiene origen
          const nextLeg = legIndex !== null ? state.legs[legIndex + 1] : null;
          if (which === 'destination' && nextLeg && !nextLeg.origin) nextLeg.origin = code;
          render();
          sheet.close();
          // Flujo guiado: sigue con el siguiente dato que falte
          setTimeout(() => {
            if (which === 'origin' && !ref.destination) pickAirport('destination', legIndex);
            else if (legIndex !== null) {
              if (!ref.date) pickDates('depart', legIndex);
            } else if (!state.depart) pickDates('depart');
          }, 380);
        });

        draw();
        setTimeout(() => input.focus({ preventScroll: true }), 420);
      },
    });
  }

  // =================================================================== Calendario
  // legIndex: en multidestino se elige una sola fecha, que no puede ser anterior a la del tramo previo
  function pickDates(focus, legIndex = null) {
    const isLeg = legIndex !== null;
    const oneway = isLeg || state.trip === 'oneway';
    let start = isLeg ? state.legs[legIndex].date : state.depart;
    let end = oneway ? null : state.return;
    let selecting = focus === 'return' && start ? 'end' : 'start';
    let pricing = selecting; // qué precios se ven: por día de ida o por día de regreso
    const prevDates = isLeg ? state.legs.slice(0, legIndex).map((l) => l.date).filter(Boolean) : [];
    const today = prevDates.length ? prevDates.sort().at(-1) : todayKey();
    if (start && start < today) start = null;

    // Precio por día: el más bajo por adulto, con el mismo motor de los resultados (por eso coinciden).
    // Ida y vuelta: al elegir la ida se calcula con la misma estadía (7 días si aún no hay regreso);
    // al elegir el regreso, con la ida ya elegida.
    const from = isLeg ? state.legs[legIndex].origin : state.origin;
    const to = isLeg ? state.legs[legIndex].destination : state.destination;
    const hasRoute = Boolean(from && to && from !== to);
    const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
    const stay = () => (start && end ? daysBetween(start, end) : 7);
    const cache = new Map();
    const priceOf = (day) => {
      const pair = oneway ? [day] : pricing === 'end' ? [start, day] : [day, addDays(day, stay())];
      if (day < today || (pair[1] && pair[1] < pair[0])) return null;
      const id = pair.join('_');
      if (!cache.has(id)) {
        const legs = [{ from, to, date: pair[0] }, ...(pair[1] ? [{ from: to, to: from, date: pair[1] }] : [])];
        const { adults, children, infants, cabin } = state;
        const p = cheapestPrice({ trip: oneway ? 'oneway' : 'round', legs, adults, children, infants, cabin });
        cache.set(id, Number.isFinite(p) ? p : null);
      }
      return cache.get(id);
    };

    // 12 meses a partir del actual, semana de lunes a domingo
    const now = new Date();
    let monthsHtml = '';
    for (let i = 0; i < 12; i++) {
      const first = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const offset = (first.getDay() + 6) % 7;
      let cells = '<span></span>'.repeat(offset);
      for (let d = 1; d <= days; d++) {
        const key = toKey(new Date(first.getFullYear(), first.getMonth(), d));
        const past = key < today;
        cells += `<button type="button" class="cal-day${key === todayKey() ? ' is-today' : ''}" data-day="${key}"
          ${past ? 'disabled' : ''} aria-label="${fmtDateLong(key)}"><span>${d}</span>${hasRoute ? '<small></small>' : ''}</button>`;
      }
      const title = first.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
      monthsHtml += `<div class="cal-month" data-month="${toKey(first).slice(0, 7)}">
        <h3 class="cal-month__title">${title}</h3><div class="cal-grid">${cells}</div></div>`;
    }

    openSheet({
      title: isLeg ? `Tramo ${legIndex + 1} · Fecha` : oneway ? 'Fecha de ida' : 'Fechas del viaje',
      full: true,
      body: `
        <div class="cal-summary"${oneway ? ' style="grid-template-columns:1fr"' : ''}>
          <div data-sum="start"><small>${isLeg ? 'Salida' : 'Ida'}</small><strong></strong></div>
          ${oneway ? '' : '<div data-sum="end"><small>Regreso</small><strong></strong></div>'}
        </div>
        <p class="cal-prices" data-legend></p>
        <div class="cal-weekdays"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
        ${monthsHtml}`,
      footer: '<button type="button" class="btn btn--block" data-done>Listo</button>',
      onMount(el, sheet) {
        const done = el.querySelector('[data-done]');
        const seen = new Set(); // meses que ya se vieron: solo de esos se calculan precios

        const paintMonth = (month) => {
          const cells = [...month.querySelectorAll('.cal-day:not(:disabled)')].map((b) => ({ b, p: priceOf(b.dataset.day) }));
          const low = Math.min(...cells.map((c) => c.p ?? Infinity));
          cells.forEach(({ b, p }) => {
            b.querySelector('small').textContent = p === null ? '' : formatPrice(p).replace(/^\D+/, '');
            b.classList.toggle('is-low', p !== null && p === low);
            b.setAttribute('aria-label', fmtDateLong(b.dataset.day) + (p === null ? '' : `, desde ${formatPrice(p)}`));
          });
        };
        const paintPrices = () => {
          const { symbol } = CURRENCIES[currency()];
          const text = oneway
            ? `Precio ${isLeg ? 'del tramo' : 'solo ida'}`
            : pricing === 'end'
              ? 'Según tu regreso'
              : `Ida y vuelta, viaje de ${plural(stay(), 'día', 'días')}`;
          el.querySelector('[data-legend]').innerHTML = hasRoute
            ? `<span>${text} · ${symbol} por adulto</span><span class="cal-prices__low">Más barato</span>`
            : '<span>Elige origen y destino para ver el precio de cada día</span>';
          if (hasRoute) seen.forEach(paintMonth);
        };

        const paint = () => {
          paintPrices();
          el.querySelectorAll('.cal-day').forEach((btn) => {
            const k = btn.dataset.day;
            btn.classList.toggle('is-start', k === start);
            btn.classList.toggle('has-end', k === start && Boolean(end));
            btn.classList.toggle('is-end', k === end);
            btn.classList.toggle('in-range', Boolean(start && end && k > start && k < end));
          });
          const sumStart = el.querySelector('[data-sum="start"]');
          sumStart.querySelector('strong').textContent = start ? fmtDate(start) : 'Elige una fecha';
          sumStart.querySelector('strong').classList.toggle('is-empty', !start);
          sumStart.classList.toggle('is-active', selecting === 'start');
          const sumEnd = el.querySelector('[data-sum="end"]');
          if (sumEnd) {
            sumEnd.querySelector('strong').textContent = end ? fmtDate(end) : 'Elige una fecha';
            sumEnd.querySelector('strong').classList.toggle('is-empty', !end);
            sumEnd.classList.toggle('is-active', selecting === 'end');
          }
          const ready = oneway ? Boolean(start) : Boolean(start && end);
          done.disabled = !ready;
          done.style.opacity = ready ? '' : '0.5';
        };

        el.addEventListener('click', (e) => {
          const day = e.target.closest('[data-day]');
          if (day && !day.disabled) {
            const k = day.dataset.day;
            if (oneway || selecting === 'start' || !start || k < start) {
              start = k;
              end = oneway ? null : end && end > k ? end : null;
              selecting = oneway ? 'start' : 'end';
              pricing = selecting;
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
            pricing = selecting;
            paint();
          }
          if (e.target.closest('[data-done]') && !done.disabled && isLeg) {
            state.legs[legIndex].date = start;
            // Los tramos siguientes no pueden quedar antes de esta fecha
            state.legs.slice(legIndex + 1).forEach((l) => {
              if (l.date && l.date < start) l.date = null;
            });
            render();
            sheet.close();
            return;
          }
          if (e.target.closest('[data-done]') && !done.disabled) {
            state.depart = start;
            state.return = oneway ? null : end;
            render();
            sheet.close();
            setTimeout(() => {
              if (!state.destination) pickAirport('destination');
            }, 380);
          }
        });

        paint();
        // Abre el calendario en el mes de la fecha elegida
        const target = el.querySelector(`[data-month="${(start || today).slice(0, 7)}"]`);
        const body = el.querySelector('.sheet__body');
        if (target && (start || isLeg)) body.scrollTop = target.offsetTop - body.offsetTop - 120;
        if (hasRoute) {
          body.classList.add('has-prices');
          const io = new IntersectionObserver((entries) => entries.forEach((en) => {
            if (!en.isIntersecting) return;
            io.unobserve(en.target);
            seen.add(en.target);
            paintMonth(en.target);
          }), { root: body, rootMargin: '300px 0px' });
          el.querySelectorAll('.cal-month').forEach((m) => io.observe(m));
        }
      },
    });
  }

  // =================================================================== Pasajeros y cabina
  function pickPassengers() {
    const draft = { adults: state.adults, children: state.children, infants: state.infants, cabin: state.cabin };
    const MAX = 9;

    const rows = [
      { key: 'adults', label: 'Adultos', hint: '12 años o más' },
      { key: 'children', label: 'Niños', hint: 'De 2 a 11 años' },
      { key: 'infants', label: 'Infantes', hint: 'Menores de 2 años, en brazos' },
    ];

    openSheet({
      title: 'Pasajeros y cabina',
      body: `
        <div class="counter-list">
          ${rows
            .map(
              (r) => `
            <div class="counter">
              <div class="counter__text"><strong>${r.label}</strong><span>${r.hint}</span></div>
              <div class="stepper" data-key="${r.key}">
                <button type="button" data-step="-1" aria-label="Quitar ${r.label.toLowerCase()}">${icon('minus')}</button>
                <output></output>
                <button type="button" data-step="1" aria-label="Agregar ${r.label.toLowerCase()}">${icon('plus')}</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>
        <p class="note">Máximo ${MAX} pasajeros por reserva. Cada infante viaja con un adulto.</p>
        <p class="form__section-title" style="margin-bottom:8px">Cabina</p>
        <div class="options">
          ${cabins
            .map(
              (c) => `
            <label class="option">
              <input type="radio" name="cabin" value="${c.id}" ${c.id === draft.cabin ? 'checked' : ''} />
              <span>${c.label}</span>${icon('check')}
            </label>`,
            )
            .join('')}
        </div>`,
      footer: '<button type="button" class="btn btn--block" data-done>Aplicar</button>',
      onMount(el, sheet) {
        const paint = () => {
          const seats = draft.adults + draft.children;
          el.querySelectorAll('.stepper').forEach((st) => {
            const key = st.dataset.key;
            const v = draft[key];
            st.querySelector('output').textContent = v;
            const min = key === 'adults' ? 1 : 0;
            const max = key === 'infants' ? draft.adults : v + (MAX - seats);
            st.querySelector('[data-step="-1"]').disabled = v <= min;
            st.querySelector('[data-step="1"]').disabled = v >= max;
          });
        };

        el.addEventListener('click', (e) => {
          const step = e.target.closest('[data-step]');
          if (step && !step.disabled) {
            const key = step.closest('.stepper').dataset.key;
            draft[key] += Number(step.dataset.step);
            if (draft.infants > draft.adults) draft.infants = draft.adults;
            paint();
          }
          if (e.target.closest('[data-done]')) {
            Object.assign(state, draft);
            render();
            sheet.close();
          }
        });
        el.addEventListener('change', (e) => {
          if (e.target.name === 'cabin') draft.cabin = e.target.value;
        });

        paint();
      },
    });
  }

  // =================================================================== Búsquedas recientes
  function renderRecent() {
    $('#recent').innerHTML = loadRecent()
      .map(
        (r, i) => `
        <button type="button" class="recent__item" data-recent="${i}">
          <strong>${r.origin} ${icon('plane')} ${r.destination}</strong>
          <span>${findAirport(r.destination)?.city || ''} · ${r.text}</span>
        </button>`,
      )
      .join('');
  }
  $('#recent').addEventListener('click', (e) => {
    const item = e.target.closest('[data-recent]');
    if (!item) return;
    const r = loadRecent()[Number(item.dataset.recent)];
    if (state.trip === 'multi') {
      state.legs[0].origin = r.origin;
      state.legs[0].destination = r.destination;
    } else {
      state.origin = r.origin;
      state.destination = r.destination;
    }
    render();
    toast(`Ruta ${r.origin} → ${r.destination} cargada`);
  });

  // =================================================================== Enviar
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const multi = state.trip === 'multi';
    // [selector del campo, ¿está completo?, mensaje]
    const checks = multi
      ? state.legs.flatMap((l, i) => [
          [`[data-leg="${i}"][data-pick="origin"]`, l.origin, `Tramo ${i + 1}: elige el origen`],
          [`[data-leg="${i}"][data-pick="destination"]`, l.destination, `Tramo ${i + 1}: elige el destino`],
          [`[data-leg="${i}"][data-pick="date"]`, l.date, `Tramo ${i + 1}: elige la fecha`],
        ])
      : [
          ['[data-pick="origin"]', state.origin, 'Elige la ciudad de origen'],
          ['[data-pick="destination"]', state.destination, 'Elige tu destino'],
          ['[data-pick="depart"]', state.depart, 'Elige la fecha de ida'],
          ['[data-pick="return"]', state.trip === 'oneway' || state.return, 'Elige la fecha de regreso'],
        ];
    const missing = checks.find(([, ok]) => !ok);
    if (missing) {
      const field = view.querySelector(`${multi ? '#legs' : '[data-mode="simple"]'} ${missing[0]}`);
      field.classList.remove('is-error');
      void field.offsetWidth;
      field.classList.add('is-error');
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(missing[2], { type: 'error' });
      return;
    }
    const route = multi
      ? [state.legs[0].origin, ...state.legs.map((l) => l.destination)]
      : [state.origin, state.destination];

    const btn = $('#submit');
    btn.classList.add('is-loading');
    setTimeout(() => {
      btn.classList.remove('is-loading');
      const origin = route[0];
      const destination = route.at(-1);
      const tripText = multi ? plural(state.legs.length, 'tramo', 'tramos') : state.trip === 'round' ? 'Ida y vuelta' : 'Solo ida';
      const recent = loadRecent().filter((r) => !(r.origin === origin && r.destination === destination));
      recent.unshift({
        origin,
        destination,
        text: `${tripText} · ${plural(state.adults + state.children + state.infants, 'pasajero', 'pasajeros')}`,
      });
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 5)));

      // A la página de resultados, con la búsqueda en la URL (se puede compartir o recargar)
      const legs = multi
        ? state.legs.map((l) => ({ from: l.origin, to: l.destination, date: l.date }))
        : [
            { from: state.origin, to: state.destination, date: state.depart },
            ...(state.trip === 'round' ? [{ from: state.destination, to: state.origin, date: state.return }] : []),
          ];
      location.hash = `#/resultados?${encodeSearch({ ...state, legs })}`;
    }, 700);
  });

  render();
  renderRecent();

  if (openDest) setTimeout(() => pickAirport('destination'), 250);
  if (again) setTimeout(() => (again.trip === 'multi' ? pickDates('depart', 0) : pickDates('depart')), 450);
}
