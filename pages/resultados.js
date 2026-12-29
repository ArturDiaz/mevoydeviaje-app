/**
 * Resultados de vuelos. Mismo flujo que mevoydeviaje.com, simplificado para el celular:
 *   resumen de la búsqueda (editar) → fechas cercanas → ordenar / filtrar → tarjetas
 *   → detalle del itinerario (escalas) → elegir tarifa → continuar.
 */
import { cabins, formatPrice, currency, CURRENCIES, setCurrency, previewCurrency } from '../js/data.js';
import { icon } from '../js/icons.js';
import { isLoggedIn } from '../js/session.js';
import { cartButton, bindCartBadge } from '../js/cart.js';
import { openLogin } from '../components/login.js';
import { openSheet, toast } from '../components/sheet.js';
import { alertFor, addAlert, removeAlert } from '../js/alerts.js';
import { APP_COUPONS } from '../js/loyalty.js';
import {
  addDays, cheapestPrice, decodeSearch, encodeSearch, faresFor, findAirport,
  fmtDuration, fmtTime, priceBreakdown, searchFlights, totalFor,
} from '../js/flights.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
// "mié 27 ene" → "Mié 27 ene" (solo la primera letra en mayúscula)
const fmtDate = (k) => {
  const s = fromKey(k).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const fmtShort = (k) => fromKey(k).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
const city = (code) => findAirport(code)?.city || code;

// Logo de la aerolínea (public/img/logos/<código>.png); si no hay imagen, queda el código
const logoUrl = (code) => new URL(`img/logos/${code}.png`, document.baseURI).href;
const airlineLogo = (f, large = false) => `
  <span class="airline-badge${large ? ' airline-badge--lg' : ''}">
    <img src="${logoUrl(f.airline)}" alt="" width="55" height="55"
      onerror="this.replaceWith(document.createTextNode('${f.airline}'))" />
  </span>`;

// Franjas de horario de salida (filtro)
const DAYPARTS = [
  { id: 'dawn', label: 'Madrugada', hint: '00:00 – 05:59', from: 0, to: 360 },
  { id: 'morning', label: 'Mañana', hint: '06:00 – 11:59', from: 360, to: 720 },
  { id: 'afternoon', label: 'Tarde', hint: '12:00 – 17:59', from: 720, to: 1080 },
  { id: 'night', label: 'Noche', hint: '18:00 – 23:59', from: 1080, to: 1440 },
];
const STOP_OPTIONS = [
  { id: 'any', label: 'Todas las escalas', test: () => true },
  { id: '0', label: 'Directo', test: (n) => n === 0 },
  { id: '1', label: 'Hasta 1 escala', test: (n) => n <= 1 },
];
const emptyFilters = () => ({ stops: 'any', carry: false, checked: false, airlines: [], dayparts: {} }); // dayparts: { índice de tramo: ['morning', …] }

export function init(view, params) {
  view.querySelector('[data-cart-slot]').outerHTML = cartButton('app-bar__cart');
  bindCartBadge(view);
  const search = decodeSearch(params);
  const $ = (s) => view.querySelector(s);
  if (!search) {
    location.replace('#/vuelos');
    return;
  }
  const multi = search.trip === 'multi';
  const pax = search.adults + search.children + search.infants;

  // ---------------------------------------------------------------- Resumen (editar búsqueda)
  const first = search.legs[0];
  const last = search.legs.at(-1);
  $('#route').textContent = multi
    ? [first.from, ...search.legs.map((l) => l.to)].map(city).join(' → ')
    : `${city(first.from)} → ${city(first.to)}`;
  const dates = search.trip === 'round' ? `${fmtShort(first.date)} – ${fmtShort(last.date)}` : multi ? `${fmtShort(first.date)} – ${fmtShort(last.date)}` : fmtShort(first.date);
  const cabin = cabins.find((c) => c.id === search.cabin);
  $('#meta').textContent = `${dates} · ${plural(pax, 'pasajero', 'pasajeros')}${search.cabin !== 'economy' ? ` · ${cabin?.label}` : ''}`;
  view.querySelector('.page').dataset.title = `Vuelos a ${city(multi ? last.to : first.to)}`;

  // Al editar, el buscador abre con esta misma búsqueda
  syncSearchForm(search);

  // ---------------------------------------------------------------- Datos
  const { results, carriers } = searchFlights(search);
  const minPrice = Math.min(...results.map((r) => r.price));
  const minDur = Math.min(...results.map((r) => r.duration));
  const cheapestId = [...results].sort((a, b) => a.price - b.price)[0]?.id;
  const fastestId = [...results].sort((a, b) => a.duration - b.duration || a.price - b.price)[0]?.id;
  // Recomendado: equilibrio entre precio y duración (como el orden por defecto de la web)
  const score = (f) => f.price / minPrice + (f.duration / minDur) * 0.6 + f.stops * 0.08;

  let sort = 'cheap'; // por defecto: del más barato al más caro
  // Orden: va dentro de Filtros (en la pantalla solo quedan fechas + "Filtros")
  const SORTS = [
    { id: 'cheap', label: 'Más barato', hint: 'Menor precio' },
    { id: 'best', label: 'Recomendado', hint: 'Precio y duración' },
    { id: 'fast', label: 'Más rápido', hint: 'Menor duración' },
  ];
  let filters = emptyFilters();

  const stopOk = (n) => STOP_OPTIONS.find((o) => o.id === filters.stops).test(n);
  // Horario de salida por tramo (ida, vuelta o cada tramo del multidestino)
  const dayOk = (i, dep) =>
    !filters.dayparts[i]?.length ||
    filters.dayparts[i].some((id) => {
      const d = DAYPARTS.find((x) => x.id === id);
      return dep >= d.from && dep < d.to;
    });
  // Horarios de un tramo que cumplen los filtros
  const visibleOptions = (f, i, except) =>
    f.options[i].filter((o) => (except === 'stops' || stopOk(o.stops)) && (except === `dayparts:${i}` || dayOk(i, o.dep)));
  // Un vuelo se muestra si cada tramo conserva al menos un horario
  const passes = (f, except) =>
    (except === 'bags' || ((!filters.carry || f.baggage.carry) && (!filters.checked || f.baggage.checked))) &&
    (except === 'airlines' || !filters.airlines.length || filters.airlines.includes(f.airline)) &&
    f.options.every((_, i) => visibleOptions(f, i, except).length > 0);

  // Horario elegido en cada tarjeta: { id: [horario del tramo 1, horario del tramo 2…] }
  const chosen = {};
  const chosenLeg = (f, i) => {
    const vis = visibleOptions(f, i);
    const c = chosen[f.id]?.[i];
    return vis.includes(c) ? c : vis[0];
  };
  const withChosen = (f) => ({ ...f, legs: f.options.map((_, i) => chosenLeg(f, i)) });

  const activeFilters = () =>
    (filters.stops !== 'any') + filters.carry + filters.checked + (filters.airlines.length > 0) +
    Object.values(filters.dayparts).filter((a) => a.length).length;

  // ---------------------------------------------------------------- Tarjeta
  const legLabel = (i) => (multi ? `Tramo ${i + 1}` : i === 0 ? 'Ida' : 'Vuelta');
  const stopsText = (l) =>
    l.stops === 0 ? 'Directo' : `${plural(l.stops, 'escala', 'escalas')} · ${l.via.join(', ')}`;

  // Más horarios con el mismo precio: fichas con la hora de salida para cambiar de horario
  const timeChips = (f, l, i) => {
    const vis = visibleOptions(f, i);
    if (vis.length < 2) return '';
    return `
      <div class="fleg__times" role="radiogroup" aria-label="Horarios de ${legLabel(i).toLowerCase()}">
        <span>${vis.length} horarios</span>
        ${vis
          .map((o) => {
            const on = o === l;
            return `<button type="button" class="time-chip${on ? ' is-on' : ''}" role="radio" aria-checked="${on}"
              data-time="${f.id}:${i}:${f.options[i].indexOf(o)}">${fmtTime(o.dep)}</button>`;
          })
          .join('')}
      </div>`;
  };

  const legRow = (l, i, f) => `
    <div class="fleg">
      <p class="fleg__label">${legLabel(i)} · ${fmtDate(l.date)}</p>
      <div class="fleg__row">
        <div class="fleg__time"><strong>${fmtTime(l.dep)}</strong><span>${l.from}</span></div>
        <div class="fleg__path">
          <span class="fleg__dur">${fmtDuration(l.duration)}</span>
          <span class="fleg__line">${l.via.map(() => '<i></i>').join('')}</span>
          <span class="fleg__stops${l.stops === 0 ? ' is-direct' : ''}">${stopsText(l)}</span>
        </div>
        <div class="fleg__time fleg__time--end">
          <strong>${fmtTime(l.arr)}${l.days ? `<sup>+${l.days}</sup>` : ''}</strong><span>${l.to}</span>
        </div>
      </div>
      ${timeChips(f, l, i)}
    </div>`;

  // Iconos de equipaje (se pueden tocar para ver qué incluye cada uno) y, si falta alguna
  // maleta, "Agregar equipaje": lleva directo a las tarifas, que ya muestran las maletas de cada una
  const bags = (f) => `
    <div class="fcard__bags">
      <button type="button" class="bags" data-bags="${f.id}" aria-label="Ver equipaje incluido">
        <span class="bag is-on">${icon('backpack')}</span>
        <span class="bag${f.baggage.carry ? ' is-on' : ''}">${icon('carryon')}</span>
        <span class="bag${f.baggage.checked ? ' is-on' : ''}">${icon('luggage')}</span>
      </button>
      ${f.baggage.carry && f.baggage.checked ? '' : `<button type="button" class="bags__add" data-fares="${f.id}">${icon('plus')}Agregar equipaje</button>`}
    </div>`;

  /** Qué equipaje incluye el precio mostrado y cómo agregar lo que falta. */
  const baggageList = (f) => {
    const std = faresFor(f).find((t) => t.id === 'traveler');
    const add = `Puedes agregarlo con la Tarifa Traveler (+ ${formatPrice(std.extra)} por persona).`;
    const items = [
      ['backpack', true, 'Incluye una mochila o cartera', 'Debe caber bajo el asiento delantero.'],
      f.baggage.carry
        ? ['carryon', true, 'Incluye equipaje de mano 10 kg', 'Va en el compartimento sobre tu asiento.']
        : ['carryon', false, 'No incluye equipaje de mano', add],
      f.baggage.checked
        ? ['luggage', true, 'Incluye maleta de bodega 23 kg', 'Se entrega en el counter del aeropuerto.']
        : ['luggage', false, 'No incluye maleta de bodega', add],
    ];
    return `
      <ul class="bag-list">
        ${items
          .map(
            ([ic, ok, title, hint]) => `
          <li class="${ok ? 'is-ok' : 'is-no'}">
            <span class="bag-list__icon">${icon(ic)}</span>
            <div><strong>${title}</strong><span>${hint}</span></div>
          </li>`,
          )
          .join('')}
      </ul>`;
  };

  const breakdown = priceBreakdown; // desglose del precio de la tarjeta (impuestos ya incluidos)

  function openPrice(f) {
    const { base, taxes } = breakdown(f.price);
    const row = (label, value, cls = '') => `<div class="pb__row ${cls}"><span>${label}</span><span>${value}</span></div>`;
    const paxRows = [
      [search.adults, 'Adulto', 'Adultos', 1],
      [search.children, 'Niño', 'Niños', 0.75],
      [search.infants, 'Infante', 'Infantes', 0.1],
    ]
      .filter(([n]) => n > 0)
      .map(([n, one, many, k]) => row(`${n} ${n === 1 ? one : many}`, formatPrice(Math.round(f.price * k * n))))
      .join('');
    openSheet({
      title: 'Detalle del precio',
      body: `
        <p class="bag-sheet__airline">${f.airlineName} · Tarifa Basic · precio por adulto</p>
        <div class="pb">
          ${row('Tarifa aérea', formatPrice(base))}
          ${row('Impuestos y tasas aeroportuarias', formatPrice(taxes))}
          ${row('Precio final por persona', formatPrice(f.price), 'pb__row--total')}
        </div>
        ${
          pax > 1
            ? `<p class="form__section-title">Para ${pax} pasajeros</p>
               <div class="pb">${paxRows}${row('Total', formatPrice(f.total), 'pb__row--total')}</div>`
            : ''
        }
        <p class="pb__note">El precio que ves en los resultados ya incluye impuestos y tasas. No hay cobros sorpresa al final.</p>`,
      footer: '<button type="button" class="btn btn--block" data-sheet-close>Entendido</button>',
    });
  }

  const card = (f, animate = true) => {
    const tags = [];
    if (f.id === cheapestId) tags.push('<span class="ftag ftag--green">Más barato</span>');
    if (f.id === fastestId) tags.push('<span class="ftag">Más rápido</span>');
    return `
      <article class="fcard${f.id === cheapestId ? ' fcard--cheap' : f.id === fastestId ? ' fcard--fast' : ''}${animate ? '' : ' no-anim'}" data-card="${f.id}">
        <button type="button" class="fcard__hit" data-id="${f.id}"
          aria-label="${f.airlineName}, ${formatPrice(f.price)} por persona. Ver detalle"></button>
        <header class="fcard__head">
          ${airlineLogo(f)}
          <span class="fcard__airline">${f.airlineName}</span>
          ${tags.join('')}
        </header>
        ${f.options.map((_, i) => chosenLeg(f, i)).map((l, i) => legRow(l, i, f)).join('')}
        <footer class="fcard__foot">
          ${bags(f)}
          <div class="fcard__price">
            <small>Final por persona</small>
            <!-- Precio + ⓘ juntos: zona grande para el dedo, abre el desglose -->
            <button type="button" class="price-info" data-price="${f.id}" aria-label="${formatPrice(f.price)} por persona. Ver desglose del precio">
              <strong>${formatPrice(f.price)}</strong>${icon('info')}
            </button>
            ${pax > 1 ? `<small>Total ${plural(pax, 'pasajero', 'pasajeros')}: <b>${formatPrice(f.total)}</b></small>` : ''}
          </div>
        </footer>
      </article>`;
  };

  // ---------------------------------------------------------------- Lista
  function renderList() {
    if (!$('#list')) return; // ya se salió de resultados antes de que terminara la "búsqueda"
    const list = results.filter((f) => passes(f));
    const order = {
      best: (a, b) => score(a) - score(b),
      cheap: (a, b) => a.price - b.price || a.duration - b.duration,
      fast: (a, b) => a.duration - b.duration || a.price - b.price,
    }[sort];
    list.sort(order);
    current = list;
    shown = Math.min(PAGE, list.length);
    $('#list').innerHTML = list.slice(0, shown).map(card).join('') + moreSentinel();
    watchMore();
    $('#empty').hidden = list.length > 0;
    $('#legal').hidden = list.length === 0;
    paintPerks();
    $('#count').textContent = list.length
      ? `${plural(list.length, 'vuelo', 'vuelos')}${activeFilters() ? ' con tus filtros' : ''} · desde ${formatPrice(Math.min(...list.map((f) => f.price)))} por persona`
      : '';
    const n = activeFilters() + (sort === 'cheap' ? 0 : 1);
    $('#filter-badge').hidden = !n;
    $('#filter-badge').textContent = n;
    $('#open-filters').classList.toggle('is-active', n > 0);
  }

  // ---------------------------------------------------------------- Alerta de precio + cupón app
  // "Avísame si baja": guarda esta búsqueda (ruta, fechas, adultos) con el precio más bajo de hoy.
  function paintPerks() {
    const el = $('#perks');
    if (!el || !results.length || search.trip === 'multi') return;
    const a = alertFor(search);
    const low = Math.min(...results.map((f) => f.price));
    const app = APP_COUPONS.find((c) => c.auto);
    el.hidden = false;
    el.innerHTML = `
      <button type="button" class="res-alert${a ? ' is-on' : ''}" data-alert aria-pressed="${Boolean(a)}">
        <span class="res-alert__icon">${icon('bell')}</span>
        <span class="res-alert__text">
          <strong>${a ? 'Alerta de precio activa' : 'Avísame si baja el precio'}</strong>
          <small>${a ? 'Te avisaremos si baja de ' + formatPrice(low) : 'Hoy desde ' + formatPrice(low) + ' por persona'}</small>
        </span>
        <span class="res-alert__cta">${a ? icon('check') + 'Activa' : 'Crear'}</span>
      </button>
      <p class="res-app"><span class="res-app__tag">APP</span><span>${app.title} con <b>${app.code}</b> · se aplica solo al pagar</span></p>`;
  }
  $('#perks').addEventListener('click', (e) => {
    if (!e.target.closest('[data-alert]')) return;
    const a = alertFor(search);
    if (a) {
      removeAlert(a.id);
      toast('Alerta eliminada');
    } else {
      addAlert(search, Math.min(...results.map((f) => f.price)));
      toast('Listo: te avisaremos si baja el precio');
    }
    paintPerks();
  });

  $('#legal-cur').textContent = CURRENCIES[currency()].long;

  // Esqueletos mientras "busca" (como en la web): imitan la tarjeta real
  // (aerolínea, ida y vuelta con horas y duración, maletas y precio)
  const skLeg = () => `
      <div class="sk-leg">
        <span class="sk sk--w30"></span>
        <div class="sk-leg__row"><span class="sk sk--time"></span><span class="sk sk--track"></span><span class="sk sk--time"></span></div>
        <div class="sk-leg__row sk-leg__row--sub"><span class="sk sk--code"></span><span class="sk sk--w25"></span><span class="sk sk--code"></span></div>
      </div>`;
  const skeletons = (n) => Array.from({ length: n }, () => `
    <div class="fcard fcard--skeleton" aria-hidden="true">
      <div class="sk-head"><span class="sk sk--logo"></span><span class="sk sk--w35"></span></div>
      ${skLeg()}${search.legs.length > 1 ? skLeg() : ''}
      <div class="sk-foot">
        <div class="sk-bags"><span class="sk sk--bag"></span><span class="sk sk--bag"></span><span class="sk sk--bag"></span></div>
        <div class="sk-price"><span class="sk sk--w60"></span><span class="sk sk--price"></span></div>
      </div>
    </div>`).join('');
  $('#list').innerHTML = skeletons(3);
  const loading = setTimeout(renderList, 1600);

  // ---------------------------------------------------------------- Más resultados al bajar
  // Se muestran de 5 en 5: al acercarse al final aparecen esqueletos y luego llegan los siguientes.
  const PAGE = 5;
  let current = [];
  let shown = 0;
  let loadingMore = false;
  const moreSentinel = () =>
    shown < current.length ? `<div class="res-more" id="more" aria-label="Cargando más vuelos">${skeletons(2)}</div>` : '';
  const scroller = view.closest('.view') || document.getElementById('view');
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting) || loadingMore) return;
      loadingMore = true;
      setTimeout(() => {
        loadingMore = false;
        const more = $('#more');
        if (!more) return; // se repintó la lista (filtros) o se salió de la página
        const next = current.slice(shown, shown + PAGE);
        shown += next.length;
        more.insertAdjacentHTML('beforebegin', next.map(card).join(''));
        if (shown >= current.length) more.remove();
        else watchMore(); // por si el sentinel sigue a la vista, vuelve a cargar
      }, 800);
    },
    { root: scroller, rootMargin: '0px 0px 120px 0px' },
  );
  // Botón "volver arriba": aparece tras bajar un poco y sube con desplazamiento suave
  const toTop = $('#to-top');
  const onScroll = () => {
    if (!toTop.isConnected) return scroller.removeEventListener('scroll', onScroll); // se salió de la página
    const show = scroller.scrollTop > 500;
    toTop.classList.toggle('is-visible', show);
    toTop.tabIndex = show ? 0 : -1;
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', () => scroller.scrollTo({ top: 0, behavior: 'smooth' }));

  function watchMore() {
    io.disconnect();
    const more = $('#more');
    if (more) io.observe(more);
  }

  // ---------------------------------------------------------------- Fechas cercanas
  function renderDates() {
    if (multi) return;
    const offsets = [-3, -2, -1, 0, 1, 2, 3];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = offsets
      .map((o) => {
        const legs = search.legs.map((l) => ({ ...l, date: addDays(l.date, o) }));
        if (fromKey(legs[0].date) < today) return null;
        const s = { ...search, legs };
        return { o, legs, s, price: o === 0 ? minPrice : cheapestPrice(s) };
      })
      .filter(Boolean);
    const low = Math.min(...days.map((d) => d.price));
    $('#dates').innerHTML = days
      .map(
        (d) => `
        <a class="res-date${d.o === 0 ? ' is-active' : ''}${d.price === low ? ' is-low' : ''}" role="tab"
           aria-selected="${d.o === 0}" href="#/resultados?${encodeSearch(d.s)}">
          <span>${fmtDate(d.legs[0].date)}</span>
          <strong>${d.price === low ? '<em class="res-date__low" aria-label="Precio más bajo"></em>' : ''}${formatPrice(d.price)}</strong>
        </a>`,
      )
      .join('');
    // Centra el día elegido
    requestAnimationFrame(() => {
      const active = $('.res-date.is-active');
      const strip = $('#dates');
      if (active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
      paintDateArrows();
    });
  }
  // Flechas de la fila de fechas: solo aparecen si hay más fechas hacia ese lado
  function paintDateArrows() {
    const strip = $('#dates');
    const wrap = $('#dates-wrap');
    const max = strip.scrollWidth - strip.clientWidth;
    const canPrev = strip.scrollLeft > 4;
    const canNext = strip.scrollLeft < max - 4;
    wrap.querySelector('[data-dates-step="-1"]').hidden = !canPrev;
    wrap.querySelector('[data-dates-step="1"]').hidden = !canNext;
    wrap.classList.toggle('can-prev', canPrev);
    wrap.classList.toggle('can-next', canNext);
  }
  if (multi) $('#dates-wrap').remove();
  else {
    renderDates();
    $('#dates').addEventListener('scroll', paintDateArrows, { passive: true });
    $('#dates-wrap').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dates-step]');
      if (!btn) return;
      const strip = $('#dates');
      const step = (strip.querySelector('.res-date')?.offsetWidth || 92) + 8;
      strip.scrollBy({ left: Number(btn.dataset.datesStep) * step * 2, behavior: 'smooth' });
    });
  }

  // ---------------------------------------------------------------- Filtros
  function openFilters() {
    let draft = structuredClone(filters);
    let draftSort = sort;
    const savedCur = currency(); // la moneda elegida se ve en vivo; si se cierra sin aplicar, vuelve
    let draftCur = savedCur;
    let applied = false;
    const minFor = (except, test) => {
      const saved = filters;
      filters = draft;
      const list = results.filter((f) => passes(f, except) && test(f));
      filters = saved;
      return list.length ? formatPrice(Math.min(...list.map((f) => f.price))) : null;
    };
    const opt = (type, name, value, label, checked, meta, logo = '') => `
      <label class="option${meta ? '' : ' is-disabled'}">
        <input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''} ${meta ? '' : 'disabled'} />
        ${logo}<span>${label}</span><small class="option__meta">${meta || 'Sin vuelos'}</small>${icon('check')}
      </label>`;

    const body = () => `
      <p class="form__section-title">Moneda</p>
      <div class="segmented fl-cur" role="radiogroup" aria-label="Moneda">
        ${['PEN', 'USD'].map((c) => `
          <label class="fl-cur__opt">
            <input type="radio" name="currency" value="${c}" ${draftCur === c ? 'checked' : ''} />
            <span>${CURRENCIES[c].name} <b>${CURRENCIES[c].symbol}</b></span>
          </label>`).join('')}
      </div>
      <p class="form__section-title">Ordenar por</p>
      <div class="options">
        ${SORTS.map((o) => opt('radio', 'sort', o.id, o.label, draftSort === o.id, o.hint)).join('')}
      </div>
      <p class="form__section-title">Escalas</p>
      <div class="options">
        ${STOP_OPTIONS.map((o) => opt('radio', 'stops', o.id, o.label, draft.stops === o.id, minFor('stops', (f) => f.options.every((list) => list.some((x) => o.test(x.stops)))))).join('')}
      </div>
      <p class="form__section-title">Equipaje incluido</p>
      <div class="options">
        ${opt('checkbox', 'carry', '1', 'Equipaje de mano <em class="option__sub">10 kg</em>', draft.carry, minFor('bags', (f) => f.baggage.carry && (!draft.checked || f.baggage.checked)), `<i class="option__icon">${icon('carryon')}</i>`)}
        ${opt('checkbox', 'checked', '1', 'Maleta de bodega <em class="option__sub">23 kg</em>', draft.checked, minFor('bags', (f) => f.baggage.checked && (!draft.carry || f.baggage.carry)), `<i class="option__icon">${icon('luggage')}</i>`)}
      </div>
      <p class="form__section-title">Aerolíneas</p>
      <div class="options">
        ${carriers.map((c) => opt('checkbox', 'airline', c.code, c.name, draft.airlines.includes(c.code), minFor('airlines', (f) => f.airline === c.code), airlineLogo({ airline: c.code }))).join('')}
      </div>
      <p class="form__section-title">Horario de salida</p>
      ${search.legs.map((leg, i) => `
        <div class="dp-leg">
          <p class="dp-leg__title"><strong>${legLabel(i)}</strong> · ${leg.from} → ${leg.to}</p>
          <div class="dp-grid">
            ${DAYPARTS.map((d) => {
              const min = minFor(`dayparts:${i}`, (f) => visibleOptions(f, i, `dayparts:${i}`).some((x) => x.dep >= d.from && x.dep < d.to));
              return `
              <label class="dp${min ? '' : ' is-disabled'}">
                <input type="checkbox" name="daypart" value="${i}:${d.id}" ${draft.dayparts[i]?.includes(d.id) ? 'checked' : ''} ${min ? '' : 'disabled'} />
                <strong>${d.label}</strong>
                <span>${d.hint}</span>
                <small>${min || 'Sin vuelos'}</small>
              </label>`;
            }).join('')}
          </div>
        </div>`).join('')}
`;

    const countDraft = () => {
      const saved = filters;
      filters = draft;
      const n = results.filter((f) => passes(f)).length;
      filters = saved;
      return n;
    };

    openSheet({
      title: 'Filtros',
      full: true,
      body: `<div class="filters" data-filters>${body()}</div>`,
      footer: `
        <div class="sheet-actions">
          <button type="button" class="btn btn--ghost" data-reset>Limpiar</button>
          <button type="button" class="btn" data-apply></button>
        </div>`,
      onMount(el, sheet) {
        const box = el.querySelector('[data-filters]');
        const apply = el.querySelector('[data-apply]');
        const paint = () => {
          const top = el.querySelector('.sheet__body').scrollTop;
          box.innerHTML = body();
          el.querySelector('.sheet__body').scrollTop = top;
          const n = countDraft();
          apply.textContent = n ? 'Aplicar' : 'Sin resultados';
          apply.disabled = !n;
        };
        box.addEventListener('change', (e) => {
          const t = e.target;
          if (t.name === 'currency') {
            draftCur = t.value;
            previewCurrency(draftCur);
          }
          if (t.name === 'sort') draftSort = t.value;
          if (t.name === 'stops') draft.stops = t.value;
          if (t.name === 'carry') draft.carry = t.checked;
          if (t.name === 'checked') draft.checked = t.checked;
          const toggle = (arr, v, on) => (on ? [...new Set([...arr, v])] : arr.filter((x) => x !== v));
          if (t.name === 'airline') draft.airlines = toggle(draft.airlines, t.value, t.checked);
          if (t.name === 'daypart') {
            const [i, id] = t.value.split(':');
            draft.dayparts[i] = toggle(draft.dayparts[i] || [], id, t.checked);
          }
          paint();
        });
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-reset]')) {
            draft = emptyFilters();
            draftSort = 'cheap';
            draftCur = savedCur;
            previewCurrency(savedCur);
            paint();
          }
          if (e.target.closest('[data-apply]') && !apply.disabled) {
            applied = true;
            if (draftCur !== savedCur) {
              setCurrency(draftCur, { reload: false });
              renderDates();
              $('#legal-cur').textContent = CURRENCIES[currency()].long;
            }
            filters = draft;
            sort = draftSort;
            clearTimeout(loading);
            renderList();
            sheet.close();
          }
        });
        paint();
      },
      onClose() {
        if (!applied) previewCurrency(savedCur); // se cerró sin aplicar: precios como estaban
      },
    });
  }
  $('#open-filters').addEventListener('click', openFilters);
  $('#clear-filters').addEventListener('click', () => {
    filters = emptyFilters();
    renderList();
  });

  // ---------------------------------------------------------------- Detalle + tarifa
  const timeline = (l, i, f) => `
    <section class="itin">
      <header class="itin__head">
        <span class="itin__label">${legLabel(i)}</span>
        <strong>${city(l.from)} → ${city(l.to)}</strong>
        <span>${fmtDate(l.date)} · ${l.stops === 0 ? 'Directo' : plural(l.stops, 'escala', 'escalas')} · ${fmtDuration(l.duration)}</span>
      </header>
      <ol class="itin__steps">
        ${l.segments
          .map((s, k) => {
            const a = findAirport(s.from);
            const b = findAirport(s.to);
            const lay = l.layovers[k];
            const day = (m) => (Math.floor(m / 1440) ? `<sup>+${Math.floor(m / 1440)}</sup>` : '');
            return `
            <li class="itin__stop">
              <strong>${fmtTime(s.dep)}${day(s.dep)}</strong>
              <div><b>${a.city} (${s.from})</b><span>${a.name}</span></div>
            </li>
            <li class="itin__flight">
              <span>${f.airlineName} · ${s.flight}</span>
              <span>${s.aircraft} · ${fmtDuration(s.duration)}</span>
            </li>
            <li class="itin__stop">
              <strong>${fmtTime(s.arr)}${day(s.arr)}</strong>
              <div><b>${b.city} (${s.to})</b><span>${b.name}</span></div>
            </li>
            ${lay ? `<li class="itin__layover">${icon('clock')}Escala en ${city(lay.at)} · ${fmtDuration(lay.minutes)}</li>` : ''}`;
          })
          .join('')}
      </ol>
    </section>`;

  /**
   * Detalle en dos pasos dentro de la misma hoja:
   *   1 · Itinerario (escalas, vuelos, aeropuertos) → botón "Continuar"
   *   2 · Tarifas (Basic / Light / Traveler / Smart) con el total → "Continuar"
   */
  // startStep 2: desde "Agregar equipaje" se abren solo las tarifas (sin ‹ al itinerario: cerrar vuelve a resultados)
  // focus 'bags': desde los iconos de maletas, el detalle baja solo hasta "Equipaje incluido"
  function openDetail(f, startStep = 1, focus = '') {
    const fares = faresFor(f);
    let fare = fares[0];
    let step = 1;
    // En el paso 1 se muestra el precio "desde" (tarifa básica); en el 2, el de la tarifa elegida
    const prices = () => {
      const per = f.price + (step === 1 ? 0 : fare.extra);
      return { per, total: totalFor(search, per) };
    };
    const paxText = plural(pax, 'pasajero', 'pasajeros');

    const itinerary = `
      <div class="detail-airline">
        ${airlineLogo(f, true)}
        <div><strong>${f.airlineName}</strong><span>${cabin?.label || 'Económica'} · ${paxText}</span></div>
      </div>
      ${f.legs.map((l, i) => timeline(l, i, f)).join('')}
      <p class="form__section-title" data-bags-section>Equipaje incluido</p>
      <div class="itin">${baggageList(f)}</div>`;

    const faresHtml = `
      <p class="detail-intro">Todas incluyen los mismos vuelos. Elige qué equipaje y flexibilidad necesitas.</p>
      <div class="fares" role="radiogroup" aria-label="Tarifa">
        ${fares
          .map(
            (t) => `
          <label class="fare">
            <input type="radio" name="fare" value="${t.id}" ${t.id === fare.id ? 'checked' : ''} />
            <span class="fare__head">
              <span class="fare__name">
                <strong>Tarifa ${t.name}</strong>
                ${t.popular ? '<em class="ftag">Más elegida</em>' : ''}
              </span>
              <span class="fare__extra">${t.extra ? `+ ${formatPrice(t.extra)}` : 'Incluida'}</span>
            </span>
            <ul>
              ${t.features.map(([s, txt, bag]) => `<li class="is-${s}${bag ? ' is-bag' : ''}">${icon(bag || (s === 'ok' ? 'check' : 'close'))}${txt}</li>`).join('')}
            </ul>
          </label>`,
          )
          .join('')}
      </div>
      <p class="note" style="margin-top:12px">${pax > 1 ? 'El precio de la tarifa es por persona. ' : ''}Niños pagan 75 % e infantes 10 % de la tarifa de adulto.</p>`;

    openSheet({
      title: 'Detalle del vuelo',
      full: true,
      body: `
        <div class="detail-step" data-panel="1">${itinerary}</div>
        <div class="detail-step" data-panel="2" hidden>${faresHtml}</div>`,
      footer: `
        <div class="detail-foot">
          <div class="detail-foot__price">
            <small data-label></small>
            <strong data-total></strong>
            <span data-per></span>
          </div>
          <button type="button" class="btn" data-next></button>
        </div>`,
      onMount(el, sheet) {
        const head = el.querySelector('.sheet__head');
        const title = el.querySelector('.sheet__title');
        const bodyEl = el.querySelector('.sheet__body');
        const next = el.querySelector('[data-next]');
        // Botón para volver al itinerario (solo en el paso 2)
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'sheet__back';
        back.setAttribute('aria-label', 'Volver al detalle del vuelo');
        back.innerHTML = icon('chevron-left');
        head.prepend(back);

        const paint = () => {
          const { per, total } = prices();
          el.querySelector('[data-label]').textContent =
            step === 1 ? `Desde · ${paxText}` : `Total · ${paxText} · Tarifa ${fare.name}`;
          el.querySelector('[data-total]').textContent = formatPrice(total);
          el.querySelector('[data-per]').textContent = `${formatPrice(per)} por persona`;
        };

        const go = (n) => {
          step = n;
          el.querySelectorAll('[data-panel]').forEach((p) => {
            p.hidden = Number(p.dataset.panel) !== n;
            p.classList.toggle('is-back', n === 1);
          });
          title.textContent = n === 1 ? 'Detalle del vuelo' : 'Elige tu tarifa';
          head.classList.toggle('has-back', n === 2 && startStep === 1);
          next.innerHTML = n === 1 ? `Continuar${icon('chevron')}` : 'Continuar';
          bodyEl.scrollTop = 0;
          paint();
        };

        el.addEventListener('change', (e) => {
          if (e.target.name !== 'fare') return;
          fare = fares.find((t) => t.id === e.target.value);
          paint();
        });
        back.addEventListener('click', () => go(1));
        next.addEventListener('click', () => {
          if (step === 1) return go(2);
          // Al checkout: la búsqueda + el vuelo, el horario elegido en cada tramo y la tarifa
          const opts = f.legs.map((l, i) => f.options[i].indexOf(l)).join('-');
          const goCheckout = () => {
            next.classList.add('is-loading');
            setTimeout(() => {
              location.hash = `#/checkout?${encodeSearch(search)}&f=${f.id}&o=${opts}&fare=${fare.id}`;
            }, 500);
          };
          // Invitado: antes de comprar se ofrece iniciar sesión (opcional: puede seguir sin cuenta)
          if (isLoggedIn()) return goCheckout();
          openLogin({
            reason: 'Inicia sesión para comprar más rápido, o continúa como invitado.',
            onDone: goCheckout,
          });
        });
        go(startStep);
        if (focus === 'bags') {
          // tras la animación de apertura, desliza hasta las maletas
          setTimeout(() => {
            const sec = el.querySelector('[data-bags-section]');
            bodyEl.scrollTo({ top: sec.offsetTop - bodyEl.offsetTop - 8, behavior: 'smooth' });
          }, 350);
        }
      },
    });
  }

  $('#list').addEventListener('click', (e) => {
    // Cambiar de horario: se repinta solo esa tarjeta (sin animación de entrada)
    const chip = e.target.closest('[data-time]');
    if (chip) {
      const [id, leg, idx] = chip.dataset.time.split(':');
      const f = results.find((r) => r.id === id);
      (chosen[id] ||= [])[Number(leg)] = f.options[Number(leg)][Number(idx)];
      chip.closest('.fcard').outerHTML = card(f, false);
      return;
    }
    const priceBtn = e.target.closest('[data-price]');
    if (priceBtn) {
      openPrice(results.find((r) => r.id === priceBtn.dataset.price));
      return;
    }
    const addBag = e.target.closest('[data-fares]');
    if (addBag) {
      openDetail(withChosen(results.find((r) => r.id === addBag.dataset.fares)), 2);
      return;
    }
    const bagBtn = e.target.closest('[data-bags]');
    if (bagBtn) {
      openDetail(withChosen(results.find((r) => r.id === bagBtn.dataset.bags)), 1, 'bags');
      return;
    }
    // Cualquier otro toque dentro de la tarjeta (también el espacio libre de la fila de horarios) abre el detalle
    const hit = e.target.closest('.fcard')?.querySelector('[data-id]');
    if (hit) openDetail(withChosen(results.find((r) => r.id === hit.dataset.id)));
  });
}

/** Deja el buscador de vuelos con esta búsqueda, para que "Editar" la muestre tal cual. */
function syncSearchForm(s) {
  const KEY = 'mvdv.busquedaVuelos';
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    /* sin datos */
  }
  const base = { ...saved, trip: s.trip, adults: s.adults, children: s.children, infants: s.infants, cabin: s.cabin };
  if (s.trip === 'multi') {
    base.legs = s.legs.map((l) => ({ origin: l.from, destination: l.to, date: l.date }));
  } else {
    Object.assign(base, { origin: s.legs[0].from, destination: s.legs[0].to, depart: s.legs[0].date, return: s.legs[1]?.date || null });
  }
  sessionStorage.setItem(KEY, JSON.stringify(base));
}
