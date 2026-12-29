/**
 * Checkout de vuelos y paquetes (simulado): pasajeros → contacto → medio de pago, en secciones colapsables,
 * y el resumen de la compra. Los medios de pago salen de PAY_METHODS (sumar uno = agregar un objeto):
 *   · Tarjeta de crédito o débito: número, titular, vencimiento, CVV y cuotas sin intereses.
 *   · Yape: celular y código de aprobación.
 *   · Efectivo o banca móvil: se genera un código de pago con 2 horas de plazo.
 * Al confirmar se muestra la reserva (o el código de pago) en la misma pantalla.
 * No se envía ni se cobra nada: es un prototipo.
 */
import { toUsd, cabins, formatPrice, user } from '../js/data.js';
import { icon } from '../js/icons.js';
import { reveal } from '../js/collapse.js';
import { packageBooking, packageHref, tourKey } from '../js/packages.js';
import { tourLength, tourSpan } from '../js/tours.js';
import { payLogo, payLogos } from '../components/paylogos.js';
import { saveToCart, removeFromCart } from '../js/cart.js';
import { seatNote } from '../components/seats.js';
import { openCallCenter } from '../components/callcenter.js';
import { paintBell } from '../js/alerts.js';
import { isLoggedIn } from '../js/session.js';
import { openLogin } from '../components/login.js';
import { openSheet, toast } from '../components/sheet.js';
import { pickDay, toKey } from '../components/pickers.js';
import { APP_COUPONS, findCoupon, redeemable, pointsFor, points, fmtPts, earnPoints, spendPoints } from '../js/loyalty.js';
import {
  decodeSearch, encodeSearch, fareOf, findAirport, fmtDuration, fmtTime,
  priceBreakdown, searchFlights, totalFor,
} from '../js/flights.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const fmtDate = (k) => {
  const s = fromKey(k).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const city = (code) => findAirport(code)?.city || code;
const logoUrl = (code) => new URL(`img/logos/${code}.png`, document.baseURI).href;
const airlineLogo = (code) => `
  <span class="airline-badge">
    <img src="${logoUrl(code)}" alt="" width="55" height="55" onerror="this.replaceWith(document.createTextNode('${code}'))" />
  </span>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const PAX_TYPES = [
  { key: 'adults', label: 'Adulto', hint: '12 años o más', min: 12, max: 120 },
  { key: 'children', label: 'Niño', hint: 'De 2 a 11 años', min: 2, max: 11 },
  { key: 'infants', label: 'Infante', hint: 'Menor de 2 años (viaja en brazos)', min: 0, max: 1 },
];
const DOCS = [
  { id: 'dni', label: 'DNI', test: /^\d{8}$/, msg: 'El DNI tiene 8 dígitos' },
  { id: 'passport', label: 'Pasaporte', test: /^[A-Z0-9]{6,12}$/i, msg: 'Revisa el número de pasaporte' },
  { id: 'ce', label: 'Carné de extranjería', test: /^[A-Z0-9]{8,12}$/i, msg: 'Revisa el número del carné' },
];
const COUNTRIES = ['Perú', 'Argentina', 'Bolivia', 'Brasil', 'Chile', 'Colombia', 'Ecuador', 'España', 'Estados Unidos', 'México', 'Venezuela', 'Otro país'];
const INSTALLMENTS = [1, 3, 6, 12];
const CASH_CHANNELS = [
  ['smartphone', 'Banca móvil'],
  ['globe', 'Banca por internet'],
  ['pin', 'Agentes y bodegas'],
  ['card', 'Billeteras digitales'],
];

export function init(view, params) {
  const $ = (s) => view.querySelector(s);
  // Paquete (paquete=…): trae la misma forma que un vuelo, más el destino, el hotel y la habitación
  const pkg = packageBooking(params);
  const search = pkg ? pkg.search : decodeSearch(params);
  const found = pkg ? pkg.found : search && searchFlights(search).results.find((r) => r.id === params.get('f'));
  if (!found) {
    location.replace(params.has('paquete') ? '#/explorar' : search ? `#/resultados?${encodeSearch(search)}` : '#/vuelos');
    return;
  }

  // ---------------------------------------------------------------- Lo que se compra
  const idx = (params.get('o') || '').split('-').map(Number);
  const legs = pkg ? pkg.legs : found.options.map((list, i) => list[idx[i]] || list[0]);
  const fare = pkg ? pkg.fare : fareOf(found, params.get('fare'));
  const perAdult = found.price + fare.extra;
  const toursTotal = pkg ? pkg.toursTotal : 0;
  const gross = totalFor(search, perAdult) + toursTotal;
  let total = gross; // baja con el cupón exclusivo de la app y con los puntos (ver recalc)
  const pax = search.adults + search.children + search.infants;
  const multi = search.trip === 'multi';
  const domestic = search.legs.every((l) => findAirport(l.from)?.country === 'Perú' && findAirport(l.to)?.country === 'Perú');
  const cabin = cabins.find((c) => c.id === search.cabin);
  const legLabel = (i) => (multi ? `Tramo ${i + 1}` : i === 0 ? 'Ida' : 'Vuelta');

  // A dónde se vuelve: la página del paquete o los resultados del vuelo
  const resultsHash = pkg ? `#/destino?id=${pkg.dest.id}` : `#/resultados?${encodeSearch(search)}`;
  const pkgName = pkg && `${pkg.dest.name} · ${pkg.dest.duration}`;
  const pkgIncludes = pkg && pkg.dest.includes.join(' + ');
  const logged = isLoggedIn(); // invitado: sin datos del perfil ni puntos
  // Carrito: la reserva queda guardada hasta que se pague (se ve en Mis viajes)
  const cartHref = location.hash;
  saveToCart(cartHref);
  // Paquete: la flecha vuelve un paso, a los tours (con lo que ya se agregó)
  const backHash = pkg
    ? packageHref(pkg.dest.id, { start: search.legs[0].date, ...search, room: pkg.room, tours: pkg.tours.map(tourKey) }, 'tours')
    : resultsHash;
  $('#co-back').href = backHash;
  $('#co-back').dataset.back = backHash;

  // Invitado: "Ingresar" (puntos) o la tarjeta del final abren el inicio de sesión.
  // En el formulario se recarga con los datos del perfil; en la confirmación solo se avisa.
  view.querySelector('.page').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-login]');
    if (!btn) return;
    const done = !$('#co-form') || $('#co-form').hidden;
    openLogin({
      reason: done ? 'Activa tu cuenta para ver este viaje en Mis viajes y sumar puntos.' : 'Inicia sesión para usar tus puntos y completar tus datos.',
      onDone: (ok) => {
        if (!ok) return;
        if (done) btn.remove();
        else location.reload();
      },
    });
  });

  // ---------------------------------------------------------------- Resumen
  // "2 adultos, 1 niño" y cuánto pesa cada uno en el precio (igual que totalFor)
  const paxText = PAX_TYPES.filter((t) => search[t.key] > 0)
    .map((t) => `${search[t.key]} ${(search[t.key] === 1 ? t.label : `${t.label}s`).toLowerCase()}`)
    .join(', ');
  const paxWeight = search.adults + search.children * 0.75 + search.infants * 0.1;
  const { taxes } = priceBreakdown(found.price);

  // Asiento: qué pasa con él, para que nadie se quede con la duda antes de pagar
  const seatRow = (paid) => {
    const n = seatNote(fare, found.airline, { paid });
    if (!n) return '';
    return `
          <li>
            <span class="co-sum__tag">Asiento</span>
            <div><strong>${n.title}</strong><span>${n.text}</span></div>
          </li>`;
  };
  const hotelRow = !pkg ? '' : `
          <li>
            <span class="co-sum__tag">Hotel</span>
            <div>
              <strong>${pkg.hotel.title}</strong>
              <span>${pkg.dest.nights} noches · ${pkg.room} · ${pkg.hotel.meals.split(':')[0]}</span>
              <span>Check-in a nombre de <b data-checkin-name></b></span>
            </div>
          </li>${pkg.tours.map((t) => `
          <li>
            <span class="co-sum__tag">Tour</span>
            <div>
              <strong>${t.name}</strong>
              <span>${fmtDate(t.date)} · ${tourSpan(t)} · ${tourLength(t)}</span>
            </div>
          </li>`).join('')}`;

  $('#co-summary').innerHTML = `
    <div class="co-sum">
      <header class="co-sum__head">
        ${airlineLogo(found.airline)}
        <div>
          <strong>${pkg ? pkgName : multi ? [search.legs[0].from, ...search.legs.map((l) => l.to)].map(city).join(' → ') : `${city(search.legs[0].from)} → ${city(search.legs[0].to)}`}</strong>
          <span>${pkg ? `Paquete · ${plural(pax, 'pasajero', 'pasajeros')}` : `${search.trip === 'round' ? 'Ida y vuelta' : multi ? 'Multidestino' : 'Solo ida'} · ${plural(pax, 'pasajero', 'pasajeros')} · Tarifa ${fare.name}`}</span>
        </div>
      </header>
      <ul class="co-sum__legs">
        ${legs
          .map(
            (l, i) => `
          <li>
            <span class="co-sum__tag">${legLabel(i)}</span>
            <div>
              <strong>${fmtTime(l.dep)} ${l.from} → ${fmtTime(l.arr)} ${l.to}</strong>
              <span>${fmtDate(l.date)} · ${l.stops === 0 ? 'Directo' : plural(l.stops, 'escala', 'escalas')} · ${fmtDuration(l.duration)}</span>
            </div>
          </li>`,
          )
          .join('')}
        ${pkg ? '' : seatRow(false)}${hotelRow}
      </ul>
      <!-- Cupón exclusivo de la app + canje de puntos (lo pinta recalc) -->
      <div class="co-perks" id="co-perks"></div>
    </div>
    <!-- Aparte: el precio, los puntos que gana y el tiempo de reserva -->
    <div class="co-sum">
      <!-- Precio desglosado, siempre a la vista: cada fila es del total de pasajeros y suma el Total (lo pinta recalc) -->
      <div class="co-sum__price">
      <h3 class="co-sum__price-title">Detalle del precio</h3>
      <div class="pb" id="co-sum-rows"></div>
      <div class="co-sum__total">
        <span>Total</span>
        <strong id="co-sum-total">${formatPrice(total)}</strong>
      </div>
      <!-- Cuotas: "x6 sin intereses S/ 169" bajo el total, solo con cuotas (lo pinta paintSumPay) -->
      <p class="co-sum__pay" id="co-sum-pay"></p>
      </div>
      <p class="co-earn" id="co-earn"></p>
      <p class="co-sum__note">${icon('shield')}Precio reservado por <b id="co-timer">12:00</b></p>
    </div>`;

  // Cuenta regresiva: 12 minutos para completar la reserva. Al terminar, se avisa y se vuelve
  // al resultado de búsqueda para ver precios y disponibilidad actualizados.
  // (?ttl=SEGUNDOS en la URL acorta el tiempo, solo para probar)
  const TTL = Number(params.get('ttl')) || 12 * 60;
  const until = Date.now() + TTL * 1000;
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const tick = () => {
    const clock = $('#co-clock');
    if (!clock) return clearInterval(timer); // se salió de la página
    const s = Math.max(0, Math.round((until - Date.now()) / 1000));
    clock.querySelector('b').textContent = mmss(s);
    clock.classList.toggle('is-warn', s <= 120);
    if ($('#co-timer')) $('#co-timer').textContent = mmss(s);
    if (s === 0) {
      clearInterval(timer);
      timeUp();
    }
  };
  const timer = setInterval(tick, 1000);
  setTimeout(tick);

  function timeUp() {
    const goResults = () => location.replace(resultsHash);
    openSheet({
      title: 'Se acabó el tiempo',
      body: `
        <div class="co-timeup">
          <span class="co-timeup__icon">${icon('clock')}</span>
          <p>Pasaron 12 minutos y los precios y asientos pueden haber cambiado. ${pkg ? 'Vuelve al paquete para elegir tus fechas con información al día.' : 'Vamos a actualizar los resultados de tu búsqueda para que elijas con información al día.'}</p>
        </div>`,
      footer: `<button type="button" class="btn btn--block btn--lg" data-refresh>${icon('rotate')}${pkg ? 'Volver al paquete' : 'Actualizar resultados'}</button>`,
      onMount: (el) => el.querySelector('[data-refresh]').addEventListener('click', goResults),
      onClose: () => {
        if (location.hash.startsWith('#/checkout')) goResults();
      },
    });
  }

  // ---------------------------------------------------------------- Campos
  const input = ({ name, label, value = '', type = 'text', attrs = '', placeholder = '', prefix = '' }) => `
    <div class="co-f" data-f="${name}">
      <label class="field field--input co-field">
        <span class="field__text">
          <span class="field__label">${label}</span>
          <span class="co-field__row">${prefix ? `<b class="co-prefix">${prefix}</b>` : ''}<input name="${name}" type="${type}" value="${esc(value)}" placeholder="${placeholder}" ${attrs} /></span>
        </span>
      </label>
      <small class="co-msg"></small>
    </div>`;
  const select = ({ name, label, options, value }) => `
    <div class="co-f" data-f="${name}">
      <label class="field field--input co-field co-field--select">
        <span class="field__text">
          <span class="field__label">${label}</span>
          <select name="${name}">${options.map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${t}</option>`).join('')}</select>
        </span>
        ${icon('chevron', 'co-field__chev')}
      </label>
      <small class="co-msg"></small>
    </div>`;
  // Fecha con calendario: se toca y abre el selector de día; el valor (DD/MM/AAAA) va en un input oculto
  const dateField = ({ name, label }) => `
    <div class="co-f" data-f="${name}">
      <button type="button" class="field field--input co-field co-date" data-date="${name}">
        <span class="field__text">
          <span class="field__label">${label}</span>
          <span class="co-date__val is-empty">Elegir</span>
        </span>
        ${icon('calendar', 'co-date__icon')}
      </button>
      <input type="hidden" name="${name}" />
      <small class="co-msg"></small>
    </div>`;
  const radios = ({ name, options, value }) => `
    <div class="co-f" data-f="${name}">
      <div class="co-seg" role="radiogroup">
        ${options.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${v === value ? 'checked' : ''} /><span>${t}</span></label>`).join('')}
      </div>
      <small class="co-msg"></small>
    </div>`;

  // Sección colapsable: cabecera con estado (pendiente / listo) y, al abrirla, sus campos + "Listo"
  const acc = ({ key, ic, title, body, done = 'Listo' }) => `
    <section class="co-card co-acc" data-acc="${key}">
      <button type="button" class="co-acc__head" aria-expanded="false" data-toggle>
        <span class="co-card__icon">${icon(ic)}</span>
        <span class="co-acc__text"><strong>${title}</strong><span data-sub></span></span>
        <span class="co-acc__state" data-state></span>
        ${icon('chevron', 'co-acc__chev')}
      </button>
      <div class="co-acc__body" hidden>
        ${body}
        ${done ? `<button type="button" class="btn btn--block co-acc__done" data-done>${icon('check')}${done}</button>` : ''}
      </div>
    </section>`;

  // ---------------------------------------------------------------- Pasajeros
  // Vencimiento del pasaporte: solo en viajes internacionales y si el documento es pasaporte
  const needsExpiry = (docId) => !domestic && docId === 'passport';
  const passengers = PAX_TYPES.flatMap((t) => Array.from({ length: search[t.key] }, (_, n) => ({ type: t, n: n + 1 })));
  $('#co-pax').innerHTML = passengers
    .map((p, i) => {
      const id = `p${i}`;
      const me = i === 0 && logged; // con sesión, el primer adulto se completa con el perfil
      return acc({
        key: id,
        ic: 'user',
        title: `${p.type.label} ${p.n}${me ? ' · Titular' : ''}`,
        done: i < passengers.length - 1 ? 'Listo, siguiente pasajero' : 'Listo',
        body: `
        <div class="co-grid">
          ${input({ name: `${id}-first`, label: 'Nombres', value: me ? user.firstName : '', attrs: 'autocomplete="given-name" autocapitalize="words" maxlength="40"' })}
          ${input({ name: `${id}-last`, label: 'Apellidos', value: me ? user.name.split(' ').slice(1).join(' ') : '', attrs: 'autocomplete="family-name" autocapitalize="words" maxlength="40"' })}
        </div>
        <div class="co-grid">
          ${dateField({ name: `${id}-birth`, label: 'Nacimiento' })}
          ${select({ name: `${id}-nat`, label: 'Nacionalidad', options: COUNTRIES.map((c) => [c, c]), value: 'Perú' })}
        </div>
        <div class="co-grid">
          ${select({ name: `${id}-doc`, label: 'Documento', options: DOCS.map((d) => [d.id, d.label]), value: domestic ? 'dni' : 'passport' })}
          ${input({ name: `${id}-docnum`, label: 'N.º de documento', attrs: 'autocapitalize="characters" maxlength="12"' })}
        </div>
        <!-- Viaje internacional con pasaporte: la aerolínea pide su fecha de vencimiento -->
        <div class="co-pexp" data-pexp="${i}" ${needsExpiry(domestic ? 'dni' : 'passport') ? '' : 'hidden'}>
          ${dateField({ name: `${id}-pexp`, label: 'Vencimiento del pasaporte' })}
          <p class="co-pexp__hint">${icon('info')}Debe estar vigente durante todo el viaje, hasta el ${fmtDate(search.legs.at(-1).date).toLowerCase()}.</p>
        </div>
        <p class="co-seg__label">Sexo (como figura en el documento)</p>
        ${radios({ name: `${id}-sex`, options: [['M', 'Masculino'], ['F', 'Femenino']], value: me ? 'M' : '' })}`,
      });
    })
    .join('');

  // ---------------------------------------------------------------- Contacto
  $('#co-contact').innerHTML = acc({
    key: 'contact',
    ic: 'mail',
    title: pkg ? 'Contacto y check-in' : 'Datos de contacto',
    body: `
    <p class="co-card__intro">${icon('info')}Aquí te enviamos la confirmación y los boletos.</p>
    ${input({ name: 'email', label: 'Correo electrónico', type: 'email', value: logged ? user.email : '', attrs: 'autocomplete="email" inputmode="email"' })}
    ${input({ name: 'phone', label: 'Celular', type: 'tel', prefix: '+51', placeholder: '987 654 321', attrs: 'autocomplete="tel-national" inputmode="tel" maxlength="11" data-mask="phone"' })}
    ${pkg ? `<!-- Paquete: quién hace el check-in en el hotel (cualquier adulto; por defecto, el primero) -->
    ${select({
      name: 'checkin',
      label: 'Titular del check-in en el hotel',
      options: passengers.flatMap((p, i) => (p.type.key === 'adults' ? [[String(i), `Adulto ${p.n}`]] : [])),
      value: '0',
    })}
    <p class="co-card__intro">${icon('bed')}La habitación queda a su nombre. Debe presentar su documento al llegar.</p>` : ''}
    <!-- Comprobante: boleta por defecto (a nombre del titular); factura solo si la pide -->
    <label class="co-inv">
      <span class="co-inv__text"><strong>¿Necesitas factura?</strong><span>Si no, emitimos boleta a nombre del titular</span></span>
      <span class="switch"><input type="checkbox" name="invoice" /><span></span></span>
    </label>
    <div class="co-inv__fields" data-invoice hidden>
      ${input({ name: 'ruc', label: 'RUC', placeholder: '11 dígitos', attrs: 'inputmode="numeric" maxlength="11" data-mask="ruc"' })}
      ${input({ name: 'bizname', label: 'Razón social', placeholder: 'Se completa con el RUC', attrs: 'autocomplete="organization" maxlength="80"' })}
      ${input({ name: 'bizaddr', label: 'Dirección fiscal', placeholder: 'Se completa con el RUC', attrs: 'autocomplete="street-address" maxlength="120"' })}
    </div>`,
  });

  // ---------------------------------------------------------------- Medio de pago
  // Cada medio de pago es una entrada de PAY_METHODS: para sumar uno nuevo (Plin, PayPal…)
  // basta con agregar un objeto aquí; la lista, el botón, la validación y la confirmación lo toman solos.
  //   paid: true  → se cobra al momento (reserva confirmada)
  //   paid: false → se genera un código y la reserva queda separada 2 horas
  // Cuota redondeada en la moneda que se ve (redondear en dólares inflaba el monto en soles)
  const per = (n) => formatPrice(toUsd(Math.ceil(Math.round(total / toUsd(1)) / n)));
  const digits = (name) => val(name).replace(/\D/g, '');
  const PAY_METHODS = [
    {
      id: 'card',
      icon: 'card',
      title: 'Tarjeta crédito o débito',
      logos: ['visa', 'mastercard', 'amex', 'diners'],
      paid: true,
      useLabel: 'Usar esta tarjeta',
      steps: ['Validando tus datos', 'Confirmando el pago con tu banco', 'Reservando tus asientos', 'Emitiendo tus boletos'],
      body: () => `
        ${input({ name: 'card', label: 'Número de tarjeta', placeholder: '0000 0000 0000 0000', attrs: 'inputmode="numeric" autocomplete="cc-number" maxlength="19" data-mask="card"' })}
        ${input({ name: 'holder', label: 'Nombre en la tarjeta', placeholder: 'Como aparece en la tarjeta', attrs: 'autocomplete="cc-name" autocapitalize="characters" maxlength="40"' })}
        <div class="co-grid co-grid--fixed">
          ${input({ name: 'exp', label: 'Vencimiento', placeholder: 'MM/AA', attrs: 'inputmode="numeric" autocomplete="cc-exp" maxlength="5" data-mask="exp"' })}
          ${input({ name: 'cvv', label: 'CVV', placeholder: '123', type: 'password', attrs: 'inputmode="numeric" autocomplete="cc-csc" maxlength="4"' })}
        </div>
        ${select({
          name: 'installments',
          label: 'Cuotas (solo tarjetas de crédito)',
          options: INSTALLMENTS.map((n) => [String(n), n === 1 ? `Sin cuotas · ${formatPrice(total)}` : `${n} cuotas sin intereses de ${per(n)}`]),
          value: '1',
        })}
        <p class="co-secure">${icon('shield')}Pago seguro: tus datos viajan cifrados y no los guardamos.</p>`,
      errors: () => {
        const e = [];
        if (digits('card').length < 15) e.push(['card', 'Revisa el número de la tarjeta']);
        if (val('holder').length < 4) e.push(['holder', 'Escribe el nombre del titular']);
        const [mm, yy] = val('exp').split('/').map(Number);
        const now = new Date();
        if (!mm || mm > 12 || !yy || 2000 + yy < now.getFullYear() || (2000 + yy === now.getFullYear() && mm < now.getMonth() + 1)) e.push(['exp', 'Fecha no válida']);
        if (!/^\d{3,4}$/.test(val('cvv'))) e.push(['cvv', '3 o 4 dígitos']);
        return e;
      },
      summary: () => `Tarjeta •••• ${digits('card').slice(-4)}${Number(val('installments')) > 1 ? ` · ${val('installments')} cuotas` : ''}`,
      paidLabel: () => {
        const n = Number(val('installments'));
        return n > 1 ? `Pagado · ${n} cuotas de ${per(n)}` : `Pagado con tarjeta •••• ${digits('card').slice(-4)}`;
      },
    },
    {
      id: 'yape',
      logo: 'yape', // su logo reemplaza al ícono
      title: 'Yape',
      sub: 'Celular y código de aprobación',
      paid: true,
      useLabel: 'Usar Yape',
      steps: ['Validando tus datos', 'Confirmando el pago con Yape', 'Reservando tus asientos', 'Emitiendo tus boletos'],
      body: () => `
        <p class="co-cash__text">Abre Yape, entra al menú y toca <b>Código de aprobación</b>. Ingrésalo aquí junto a tu celular.</p>
        ${input({ name: 'yape-phone', label: 'Celular de Yape', type: 'tel', prefix: '+51', placeholder: '987 654 321', attrs: 'inputmode="tel" maxlength="11" data-mask="phone"' })}
        ${input({ name: 'yape-code', label: 'Código de aprobación', placeholder: '6 dígitos', attrs: 'inputmode="numeric" maxlength="6" data-mask="otp"' })}
        <p class="co-secure">${icon('shield')}El código cambia cada pocos minutos; úsalo apenas lo veas.</p>`,
      errors: () => {
        const e = [];
        if (!/^9\d{8}$/.test(digits('yape-phone'))) e.push(['yape-phone', 'El celular tiene 9 dígitos y empieza con 9']);
        if (!/^\d{6}$/.test(val('yape-code'))) e.push(['yape-code', 'El código tiene 6 dígitos']);
        return e;
      },
      summary: () => `Yape · +51 ${val('yape-phone')}`,
      paidLabel: () => `Pagado con Yape · +51 ${val('yape-phone')}`,
    },
    {
      id: 'cash',
      icon: 'doc',
      title: 'Efectivo o banca móvil',
      sub: 'Código de pago · tienes 2 horas',
      logos: ['bcp', 'bbva', 'interbank'],
      paid: false,
      useLabel: 'Usar código de pago',
      steps: ['Validando tus datos', 'Separando tus asientos', 'Generando tu código de pago'],
      body: () => `
        <p class="co-cash__text">Al confirmar te damos un <b>código de pago</b>. Págalo desde:</p>
        <ul class="co-channels">
          ${CASH_CHANNELS.map(([ic, t]) => `<li>${icon(ic)}${t}</li>`).join('')}
        </ul>
        <p class="co-secure">${icon('clock')}Tu reserva se mantiene 2 horas. Si no pagas, se libera sin costo.</p>`,
      errors: () => [],
      summary: () => 'Efectivo o banca móvil · código de pago',
      paidLabel: () => 'Total a pagar',
    },
  ];

  $('#co-pay').innerHTML = acc({
    key: 'pay',
    ic: 'card',
    title: 'Medio de pago',
    done: '', // cada medio de pago trae su propio botón al final de su contenido
    body: `
    <div class="co-mlist" role="radiogroup" aria-label="Medio de pago">
      ${PAY_METHODS.map(
        (m, i) => `
        <div class="co-mopt" data-method="${m.id}">
          <label class="co-mopt__head">
            <input type="radio" name="method" value="${m.id}" ${i === 0 ? 'checked' : ''} />
            <span class="co-radio" aria-hidden="true"></span>
            ${m.logo ? payLogo(m.logo) : `<span class="co-method__icon">${icon(m.icon)}</span>`}
            <span class="co-mopt__text"><strong>${m.title}</strong>${m.sub ? `<small>${m.sub}</small>` : ''}${m.logos ? payLogos(m.logos) : ''}</span>
          </label>
          <div class="co-mopt__body" data-body="${m.id}" ${i === 0 ? '' : 'hidden'}>${m.body()}
            <button type="button" class="btn btn--block co-acc__done" data-done>${icon('check')}${m.useLabel}</button>
          </div>
        </div>`,
      ).join('')}
    </div>`,
  });

  // Desplazamiento "asentado": al cerrar un bloque que está ARRIBA del destino, todo lo de abajo sube
  // mientras dura la animación. scrollIntoView calcula la posición antes de ese cambio y termina
  // pasándose (te deja muy abajo). Aquí se descuenta de antemano la altura que va a desaparecer.
  const scroller = () => view.closest('.view') || document.getElementById('view');
  const scrollToSettled = (target, closing = []) => {
    const sc = scroller();
    if (!target || !sc) return;
    const above = closing
      .filter((b) => b && !b.hidden && b.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)
      .reduce((sum, b) => sum + b.offsetHeight, 0);
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 12;
    const top = sc.scrollTop + target.getBoundingClientRect().top - sc.getBoundingClientRect().top - above - margin;
    sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const method = () => view.querySelector('input[name="method"]:checked').value;
  const pm = () => PAY_METHODS.find((m) => m.id === method());
  const paintMethod = (scroll = false) => {
    const m = pm();
    const closing = [...view.querySelectorAll('.co-mopt.is-on [data-body]')];
    view.querySelectorAll('.co-mopt').forEach((o) => {
      const on = o.dataset.method === m.id;
      o.classList.toggle('is-on', on);
      reveal(o.querySelector('[data-body]'), on);
    });
    // Al elegir, la vista baja a la opción elegida con su contenido
    if (scroll) scrollToSettled(view.querySelector(`[data-method="${m.id}"]`), closing.filter((b) => !b.closest(`[data-method="${m.id}"]`)));
    $('#co-submit').innerHTML = m.paid ? `${icon('shield')}Pagar ahora` : `${icon('clock')}Generar código`;
  };
  $('#co-total-label').textContent = `Total${pax > 1 ? ` · ${plural(pax, 'pasajero', 'pasajeros')}` : ''}`;
  $('#co-total').textContent = formatPrice(total);
  paintMethod();

  // ---------------------------------------------------------------- Cupón app + puntos
  // APPVIAJA (exclusivo de la app) viene aplicado; se puede cambiar o quitar.
  // Los puntos se canjean con un interruptor: 100 pts = US$ 1, hasta el 50% de la compra.
  let coupon = APP_COUPONS.find((x) => x.auto);
  let usePts = false;
  let ptsUsed = 0;
  function recalc() {
    const off = coupon ? coupon.calc(gross) : 0;
    const red = redeemable(gross - off);
    ptsUsed = usePts ? red.pts : 0;
    total = gross - off - (usePts ? red.usd : 0);
    const bal = points().balance;
    $('#co-perks').innerHTML = `
      <div class="co-perk">
        <span class="co-perk__icon co-perk__icon--app">${icon('tag')}</span>
        <div class="co-perk__text">
          ${coupon
            ? `<strong>${coupon.code}</strong><small>${coupon.cap || coupon.title}</small>`
            : '<strong>¿Tienes un cupón?</strong><small>Mira los que puedes usar</small>'}
        </div>
        ${off ? `<b class="co-perk__off">− ${formatPrice(off)}</b>` : ''}
        <button type="button" class="co-perk__btn" data-coupon>${coupon ? 'Cambiar' : 'Agregar'}</button>
      </div>
      ${logged ? `<label class="co-perk${red.pts ? '' : ' is-disabled'}">
        <span class="co-perk__icon co-perk__icon--pts">${icon('star')}</span>
        <div class="co-perk__text">
          <strong>Usar puntos</strong>
          <small>${red.pts ? `${fmtPts(red.pts)} de tus ${fmtPts(bal)} pts` : `Tienes ${fmtPts(bal)} pts · desde 500`}</small>
        </div>
        ${usePts && red.usd ? `<b class="co-perk__off">− ${formatPrice(red.usd)}</b>` : ''}
        <span class="switch"><input type="checkbox" data-usepts ${usePts ? 'checked' : ''} ${red.pts ? '' : 'disabled'} /><span></span></span>
      </label>` : `
      <div class="co-perk">
        <span class="co-perk__icon co-perk__icon--pts">${icon('star')}</span>
        <div class="co-perk__text"><strong>Usa y suma puntos</strong><small>Inicia sesión para usar tus puntos</small></div>
        <button type="button" class="co-perk__btn" data-login>Ingresar</button>
      </div>`}`;
    $('#co-earn').innerHTML = logged
      ? `${icon('star')}<span>Ganarás <b>${fmtPts(pointsFor(total))} puntos</b> con esta compra</span>`
      : `${icon('star')}<span>Con una cuenta sumarías <b>${fmtPts(pointsFor(total))} puntos</b></span>`;
    // Desglose en la moneda que se ve. La tarifa sale por diferencia: así, aun con el redondeo a soles,
    // las filas suman exactamente el total.
    const shown = (usd) => Math.round(usd / toUsd(1));
    const money = (n) => formatPrice(toUsd(n));
    const ptsOff = usePts ? red.usd : 0;
    const subtotal = shown(total) + shown(off) + shown(ptsOff);
    const taxesAll = shown(taxes * paxWeight);
    const extraAll = shown(fare.extra * paxWeight);
    const toursAll = shown(toursTotal);
    const row = (label, value, mod = '') => `<div class="pb__row${mod}"><span>${label}</span><span>${value}</span></div>`;
    $('#co-sum-rows').innerHTML = [
      row(`${pkg ? pkgIncludes : 'Tarifa aérea'}<small>${paxText}</small>`, money(subtotal - taxesAll - extraAll - toursAll)),
      toursAll ? row(`${plural(pkg.tours.length, 'tour adicional', 'tours adicionales')}`, money(toursAll)) : '',
      extraAll ? row(`Tarifa ${fare.name}`, money(extraAll)) : '',
      row('Impuestos y tasas', money(taxesAll)),
      off || ptsOff ? row('Subtotal', money(subtotal), ' pb__row--sub') : '',
      off ? row(`Cupón ${coupon.code}`, `− ${money(shown(off))}`, ' pb__row--off') : '',
      ptsOff ? row(`${fmtPts(ptsUsed)} puntos`, `− ${money(shown(ptsOff))}`, ' pb__row--off') : '',
    ].join('');
    $('#co-sum-total').textContent = formatPrice(total);
    $('#co-total').textContent = formatPrice(total);
    paintMethod();
    paintSumPay();
    const inst = view.querySelector('select[name="installments"]');
    inst && [...inst.options].forEach((o) => {
      const n = Number(o.value);
      o.textContent = n === 1 ? `Sin cuotas · ${formatPrice(total)}` : `${n} cuotas sin intereses de ${per(n)}`;
    });
  }
  // Resumen: solo si paga en cuotas, una línea corta bajo el total ("x6 sin intereses S/ 169").
  // El medio de pago ya se ve en su sección; aquí no se repite.
  function paintSumPay() {
    const el = $('#co-sum-pay');
    if (!el) return;
    const n = pm().id === 'card' ? Number(view.querySelector('[name="installments"]')?.value) || 1 : 1;
    el.innerHTML = n > 1 ? `x${n} sin intereses <b>${per(n)}</b>` : '';
  }
  view.querySelector('.page').addEventListener('change', (e) => {
    if (e.target.matches('[name="installments"], [name="method"]')) paintSumPay();
  });
  recalc();

  $('#co-perks').addEventListener('change', (e) => {
    if (!e.target.matches('[data-usepts]')) return;
    usePts = e.target.checked;
    recalc();
  });
  $('#co-perks').addEventListener('click', (e) => {
    if (!e.target.closest('[data-coupon]')) return;
    openSheet({
      title: 'Cupones',
      body: `
        <div class="cp">
          <form class="cp-form" data-cpform novalidate>
            <label class="field field--input"><span class="field__text"><span class="field__label">Código del cupón</span>
              <input name="cpcode" placeholder="Ej. APPVIAJA" autocapitalize="characters" autocomplete="off" /></span></label>
            <button type="submit" class="btn">Aplicar</button>
          </form>
          <small class="co-msg" data-cpmsg></small>
          <p class="cp-title">Cupones disponibles</p>
          ${APP_COUPONS.map((x) => {
            const v = x.calc(gross);
            return `
            <div class="cp-item${coupon?.code === x.code ? ' is-on' : ''}">
              <span class="co-perk__icon co-perk__icon--app">${icon('tag')}</span>
              <div><strong>${x.code}</strong><span>${x.title}</span><small>${x.sub}${v ? ` · ahorras ${formatPrice(v)}` : ""}</small></div>
              ${coupon?.code === x.code
                ? '<button type="button" class="btn btn--sm btn--ghost" data-cpoff>Quitar</button>'
                : v ? `<button type="button" class="btn btn--sm" data-cpuse="${x.code}">Usar</button>` : '<em class="cp-na">No aplica</em>'}
            </div>`;
          }).join('')}
          <p class="cp-note">${icon('info')}Un cupón por compra. Se puede usar junto con tus puntos.</p>
        </div>`,
      onMount(el, api) {
        const apply = (code) => {
          const x = findCoupon(code);
          const msg = el.querySelector('[data-cpmsg]');
          if (!x) return (msg.textContent = 'Ese cupón no existe o ya venció');
          if (!x.calc(gross)) return (msg.textContent = 'Este cupón no aplica a esta compra');
          coupon = x;
          recalc();
          api.close();
          toast(`Cupón ${x.code} aplicado`);
        };
        el.querySelector('[data-cpform]').addEventListener('submit', (ev) => {
          ev.preventDefault();
          apply(el.querySelector('[name="cpcode"]').value);
        });
        el.addEventListener('click', (ev) => {
          const u = ev.target.closest('[data-cpuse]');
          if (u) apply(u.dataset.cpuse);
          if (ev.target.closest('[data-cpoff]')) {
            coupon = null;
            recalc();
            api.close();
            toast('Cupón quitado');
          }
        });
      },
    });
  });

  // ---------------------------------------------------------------- Máscaras al escribir
  const masks = {
    date: (v) => v.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3'),
    exp: (v) => v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2'),
    card: (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '),
    phone: (v) => v.replace(/\D/g, '').slice(0, 9).replace(/^(\d{3})(\d)/, '$1 $2').replace(/^(\d{3}) (\d{3})(\d)/, '$1 $2 $3'),
    otp: (v) => v.replace(/\D/g, '').slice(0, 6),
    ruc: (v) => v.replace(/\D/g, '').slice(0, 11),
  };
  const form = $('#co-form');
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.mask) t.value = masks[t.dataset.mask](t.value);
    if (t.name === 'cvv') t.value = t.value.replace(/\D/g, '');
    clearError(t.name);
    if (t.name === 'card') paintBrand(t.value);
    if (t.name === 'ruc') lookupRuc(t.value);
    refreshPaxDone();
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'method') paintMethod(true);
    if (e.target.name === 'invoice') {
      reveal(view.querySelector('[data-invoice]'), e.target.checked);
      if (e.target.checked) form.elements.ruc.focus();
    }
    const docOf = /^p(\d+)-doc$/.exec(e.target.name);
    if (docOf) reveal(view.querySelector(`[data-pexp="${docOf[1]}"]`), needsExpiry(e.target.value));
    clearError(e.target.name);
    if (e.target.id === 'co-terms') e.target.closest('.co-f').classList.remove('is-error');
    refreshPaxDone();
  });

  // Marca de la tarjeta según el primer dígito
  const paintBrand = (v) => {
    const d = v.replace(/\D/g, '');
    const brand = /^4/.test(d) ? 'visa' : /^5[1-5]|^2[2-7]/.test(d) ? 'mastercard' : /^3[47]/.test(d) ? 'amex' : /^3[068]/.test(d) ? 'diners' : '';
    const row = view.querySelector('[data-f="card"] .co-field__row');
    row.querySelector('.pay-logo')?.remove();
    if (brand) row.insertAdjacentHTML('beforeend', payLogo(brand));
  };

  // ---------------------------------------------------------------- Validación
  const val = (name) => (form.elements[name]?.value || '').trim();
  const setError = (name, msg) => {
    const box = view.querySelector(`[data-f="${name}"]`);
    if (!box) return;
    box.classList.add('is-error');
    box.querySelector('.co-msg').textContent = msg;
  };
  function clearError(name) {
    const box = name && view.querySelector(`[data-f="${name}"]`);
    if (!box) return;
    box.classList.remove('is-error');
    box.querySelector('.co-msg').textContent = '';
  }
  const parseDate = (s) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null;
  };
  const ageAt = (birth, at) => {
    let a = at.getFullYear() - birth.getFullYear();
    if (at < new Date(at.getFullYear(), birth.getMonth(), birth.getDate())) a--;
    return a;
  };
  const travelDate = fromKey(search.legs[0].date);
  const returnDate = fromKey(search.legs.at(-1).date);

  // ---------------------------------------------------------------- Fechas con calendario
  const shiftYears = (d, n, days = 0) => new Date(d.getFullYear() + n, d.getMonth(), d.getDate() + days);
  const earlier = (a, b) => (a < b ? a : b);
  // Rango permitido de cada fecha: nacimiento según el tipo de pasajero (edad al viajar),
  // vencimiento del pasaporte desde hoy en adelante
  function dateRange(name) {
    const [, i, kind] = /^p(\d+)-(birth|pexp)$/.exec(name);
    const today = new Date();
    if (kind === 'pexp') return { title: 'Vencimiento del pasaporte', min: toKey(today), max: toKey(shiftYears(today, 15)), view: toKey(returnDate) };
    const t = passengers[Number(i)].type;
    const max = earlier(shiftYears(travelDate, -t.min), today);
    const min = shiftYears(travelDate, -(t.max + 1), 1);
    return {
      title: `Nacimiento · ${t.label} ${passengers[Number(i)].n}`,
      min: toKey(min),
      max: toKey(max),
      view: toKey(t.key === 'adults' ? shiftYears(travelDate, -30) : max),
    };
  }
  view.querySelector('.page').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn) return;
    const name = btn.dataset.date;
    const hidden = form.elements[name];
    const cur = parseDate(hidden.value);
    const key = await pickDay({ ...dateRange(name), value: cur ? toKey(cur) : null });
    if (!key) return;
    const [yy, mm, dd] = key.split('-');
    hidden.value = `${dd}/${mm}/${yy}`;
    const out = btn.querySelector('.co-date__val');
    out.textContent = hidden.value; // 12/05/1985: entra completo en media columna
    out.classList.remove('is-empty');
    hidden.dispatchEvent(new Event('input', { bubbles: true }));
  });

  function checkPax(i, mark) {
    const p = passengers[i];
    const id = `p${i}`;
    const errors = [];
    const err = (name, msg) => errors.push([name, msg]);
    const name = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,}$/;
    if (!name.test(val(`${id}-first`))) err(`${id}-first`, 'Escribe los nombres');
    if (!name.test(val(`${id}-last`))) err(`${id}-last`, 'Escribe los apellidos');
    if (!form.elements[`${id}-sex`].value) err(`${id}-sex`, 'Elige una opción');
    const birth = parseDate(val(`${id}-birth`));
    if (!birth || birth > new Date()) err(`${id}-birth`, 'Elige tu fecha de nacimiento');
    else {
      const age = ageAt(birth, travelDate);
      if (age < p.type.min || age > p.type.max) err(`${id}-birth`, `Para ${p.type.label.toLowerCase()}: ${p.type.hint.toLowerCase()}`);
    }
    const doc = DOCS.find((d) => d.id === val(`${id}-doc`));
    if (!doc.test.test(val(`${id}-docnum`))) err(`${id}-docnum`, doc.msg);
    if (!domestic && doc.id === 'dni' && val(`${id}-nat`) !== 'Perú') err(`${id}-doc`, 'Para viajar fuera del país usa pasaporte');
    if (needsExpiry(doc.id)) {
      const exp = parseDate(val(`${id}-pexp`));
      if (!exp) err(`${id}-pexp`, 'Elige la fecha de vencimiento');
      else if (exp < returnDate) err(`${id}-pexp`, 'Tu pasaporte vence antes de terminar el viaje');
    }
    if (mark) errors.forEach(([n, m]) => setError(n, m));
    return errors.length === 0;
  }
  // ---------------------------------------------------------------- Secciones colapsables
  // RUC: 11 dígitos; 10 = persona con negocio, 15/17 = otros, 20 = empresa
  const rucOk = () => /^(10|15|17|20)\d{9}$/.test(val('ruc'));
  const wantsInvoice = () => form.elements.invoice?.checked;
  const invoiceOk = () => !wantsInvoice() || (rucOk() && val('bizname').length > 2 && val('bizaddr').length > 5);
  const contactOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')) && /^9\d{8}$/.test(val('phone').replace(/\D/g, '')) && invoiceOk();
  const payOk = () => pm().errors().length === 0;
  // Nombre del titular del check-in: el del pasajero elegido (o "Adulto 1" mientras no lo escriba)
  const paxName = (i) => `${val(`p${i}-first`)} ${val(`p${i}-last`)}`.trim();
  const checkinName = () => paxName(val('checkin')) || `Adulto ${passengers[Number(val('checkin'))].n}`;
  function paintCheckin() {
    if (!pkg) return;
    [...form.elements.checkin.options].forEach((o) => {
      const p = passengers[Number(o.value)];
      o.textContent = paxName(o.value) || `Adulto ${p.n}`;
    });
    $('#co-summary [data-checkin-name]').textContent = checkinName();
  }
  const sections = () => [
    ...passengers.map((p, i) => ({
      key: `p${i}`,
      ok: checkPax(i, false),
      sub: () => {
        const n = `${val(`p${i}-first`)} ${val(`p${i}-last`)}`.trim();
        return n || p.type.hint;
      },
    })),
    { key: 'contact', ok: contactOk(), sub: () => (contactOk() ? (pkg ? `Check-in: ${checkinName()} · ${val('email')}` : `${val('email')} · ${wantsInvoice() ? `Factura RUC ${val('ruc')}` : 'Boleta'}`) : pkg ? 'Correo, celular y titular del check-in' : 'Correo, celular y comprobante') },
    {
      key: 'pay',
      ok: payOk(),
      sub: () => (payOk() ? pm().summary() : PAY_METHODS.map((m) => m.title.split(' ')[0]).join(', ')),
    },
  ];
  const accEl = (key) => view.querySelector(`[data-acc="${key}"]`);
  function setOpen(key, open) {
    const el = accEl(key);
    if (!el) return;
    el.classList.toggle('is-open', open);
    reveal(el.querySelector('.co-acc__body'), open);
    el.querySelector('[data-toggle]').setAttribute('aria-expanded', String(open));
  }
  function refreshPaxDone() {
    paintCheckin();
    const list = sections();
    list.forEach((s) => {
      const el = accEl(s.key);
      el.classList.toggle('is-done', s.ok);
      el.querySelector('[data-sub]').textContent = s.sub();
      el.querySelector('[data-state]').innerHTML = s.ok ? icon('check') : 'Pendiente';
    });
    const done = list.filter((s) => s.ok).length;
    $('#co-prog').textContent = done === list.length ? '¡Todo listo! Revisa y paga' : `${done} de ${list.length} secciones completas`;
    $('#co-prog-bar').style.width = `${(done / list.length) * 100}%`;
  }
  view.querySelectorAll('.co-acc').forEach((el) => {
    const key = el.dataset.acc;
    el.querySelector('[data-toggle]').addEventListener('click', () => setOpen(key, !el.classList.contains('is-open')));
    // "Listo": valida la sección; si está bien, la cierra y abre la siguiente pendiente
    // (el botón puede estar dentro de la sección, p. ej. uno por medio de pago)
    el.addEventListener('click', (ev) => {
      if (!ev.target.closest('[data-done]')) return;
      const i = passengers.findIndex((_, n) => `p${n}` === key);
      let ok;
      if (i >= 0) ok = checkPax(i, true);
      else if (key === 'contact') {
        ok = contactOk();
        if (!ok) validateContact();
      } else {
        ok = payOk();
        if (!ok) validatePay();
      }
      if (!ok) {
        el.querySelector('.co-f.is-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const body = el.querySelector('.co-acc__body');
      const next = sections().find((s) => !s.ok);
      const target = next ? accEl(next.key) : $('#co-summary');
      // se mide ANTES de cerrar: la sección que se cierra está arriba del destino
      const closing = [body];
      setOpen(key, false);
      if (next) setOpen(next.key, true);
      scrollToSettled(target, closing);
    });
  });
  // Consulta del RUC (simulada): con 11 dígitos válidos completa razón social y dirección
  let rucTimer;
  function lookupRuc(v) {
    clearTimeout(rucTimer);
    const msg = form.elements.ruc.closest('.co-f').querySelector('.co-msg');
    if (!/^(10|15|17|20)\d{9}$/.test(v)) {
      if (msg) msg.textContent = '';
      return;
    }
    if (msg) msg.innerHTML = '<span class="co-inv__looking">Consultando SUNAT…</span>';
    rucTimer = setTimeout(() => {
      const company = v.startsWith('20');
      form.elements.bizname.value = company ? 'EMPRESA DEMO S.A.C.' : user.name.toUpperCase();
      form.elements.bizaddr.value = company ? 'Av. Javier Prado Este 123, San Isidro, Lima' : 'Jr. Las Begonias 456, Miraflores, Lima';
      ['bizname', 'bizaddr'].forEach(clearError);
      if (msg) msg.innerHTML = '<span class="co-inv__ok">RUC activo y habido</span>';
      refreshPaxDone();
    }, 800);
  }

  function validateContact() {
    let ok = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) (setError('email', 'Revisa el correo'), (ok = false));
    if (!/^9\d{8}$/.test(val('phone').replace(/\D/g, ''))) (setError('phone', 'El celular tiene 9 dígitos y empieza con 9'), (ok = false));
    if (wantsInvoice()) {
      if (!rucOk()) (setError('ruc', 'El RUC tiene 11 dígitos y empieza con 10, 15, 17 o 20'), (ok = false));
      if (val('bizname').length <= 2) (setError('bizname', 'Escribe la razón social'), (ok = false));
      if (val('bizaddr').length <= 5) (setError('bizaddr', 'Escribe la dirección fiscal'), (ok = false));
    }
    return ok;
  }
  function validatePay() {
    const errors = pm().errors();
    errors.forEach(([n, m]) => setError(n, m));
    return errors.length === 0;
  }

  function validate() {
    let ok = passengers.map((_, i) => checkPax(i, true)).every(Boolean);
    ok = validateContact() && ok;
    ok = validatePay() && ok;
    // Abre las secciones que tienen errores para que se vean
    view.querySelectorAll('.co-acc').forEach((el) => {
      if (el.querySelector('.co-f.is-error')) setOpen(el.dataset.acc, true);
    });
    if (!$('#co-terms').checked) {
      const box = $('#co-terms').closest('.co-f');
      box.classList.add('is-error');
      box.querySelector('.co-msg').textContent = 'Debes aceptar para continuar';
      ok = false;
    }
    return ok;
  }

  refreshPaxDone();
  // Al entrar todo queda colapsado: se ve de un vistazo qué hay que llenar.
  // Al tocar "Listo" en una sección se abre sola la siguiente pendiente.

  // ---------------------------------------------------------------- Confirmar
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) {
      const first = view.querySelector('.co-f.is-error');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('Revisa los datos marcados en rojo', { type: 'error' });
      return;
    }
    const btn = $('#co-submit');
    btn.classList.add('is-loading');
    btn.textContent = pm().paid ? 'Procesando pago…' : 'Generando código…';
    clearInterval(timer); // ya no corre el tiempo mientras se procesa
    processing(pm()).then(showDone);
  });

  // Pantalla completa de carga mientras se procesa el pago: cubre toda la app (no se puede tocar nada)
  // y va marcando cada paso; al terminar se muestra la confirmación.
  function processing(m) {
    const STEP_MS = 750;
    const screen = document.getElementById('screen');
    const layer = document.createElement('div');
    layer.className = 'co-processing';
    layer.setAttribute('role', 'alertdialog');
    layer.setAttribute('aria-live', 'polite');
    layer.innerHTML = `
      <div class="co-processing__box">
        <span class="co-processing__spin" aria-hidden="true"><i></i>${icon(m.paid ? 'shield' : 'doc')}</span>
        <h2>${m.paid ? 'Procesando tu pago' : 'Generando tu código'}</h2>
        <p>${formatPrice(total)} · ${m.title}</p>
        <ol class="co-processing__steps">
          ${m.steps.map((s) => `<li><span class="co-processing__dot">${icon('check')}</span>${s}</li>`).join('')}
        </ol>
        <small>No cierres ni actualices la app</small>
      </div>`;
    screen.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('is-open'));
    const items = [...layer.querySelectorAll('li')];
    return new Promise((resolve) => {
      items.forEach((li, i) => {
        setTimeout(() => {
          items[i - 1]?.classList.replace('is-active', 'is-done');
          li.classList.add('is-active');
        }, i * STEP_MS);
      });
      setTimeout(() => {
        items.at(-1).classList.replace('is-active', 'is-done');
        setTimeout(() => {
          layer.classList.remove('is-open');
          setTimeout(() => layer.remove(), 300);
          resolve();
        }, 450);
      }, items.length * STEP_MS);
    });
  }

  const code = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  function showDone() {
    clearInterval(timer);
    removeFromCart(cartHref); // compra terminada: sale del carrito
    const card = pm().paid; // pagado al momento (tarjeta, Yape…) o con código
    const earned = pointsFor(total);
    const routeName = pkg ? `Paquete ${pkg.dest.name}` : `${city(search.legs[0].from)} → ${city(search.legs[0].to)}`;
    if (card && logged) {
      if (ptsUsed) spendPoints(`Pago con puntos · ${routeName}`, ptsUsed);
      earnPoints(`Compra · ${routeName}`, earned);
    }
    const names = passengers.map((_, i) => `${val(`p${i}-first`)} ${val(`p${i}-last`)}`);
    const pnr = code('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
    const cip = code('0123456789', 8);
    const due = new Date(Date.now() + 2 * 3600 * 1000).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

    $('#co-form').hidden = true;
    // Compra terminada: fuera el avance y el contador (solo queda la curva marina de la cabecera)
    view.querySelector('.co-hero')?.classList.add('is-done');
    $('#co-title').textContent = card ? 'Reserva confirmada' : 'Código de pago';
    // Sin flecha atrás: la compra ya terminó (las salidas son 'Ver mis viajes' y 'Volver al inicio').
    // El atrás del sistema (Android) lleva al inicio, no de vuelta al formulario.
    $('#co-back').hidden = true;
    // Con la compra hecha: campanita (avisos del viaje) y call center (ayuda con la reserva recién hecha)
    $('#co-title').insertAdjacentHTML(
      'afterend',
      `<div class="app-bar__actions">
        <a class="icon-btn app-bar__cart" href="#/alertas" aria-label="Notificaciones" data-bell>${icon('bell')}<span class="badge-dot" hidden></span></a>
        <button type="button" class="icon-btn app-bar__cart" aria-label="Call center 24/7" data-cc>${icon('headset')}</button>
      </div>`,
    );
    paintBell(view);
    view.querySelector('[data-cc]').addEventListener('click', openCallCenter);
    $('#co-back').dataset.back = '#/inicio';
    view.querySelector('.page').dataset.title = card ? 'Reserva confirmada' : 'Código de pago';

    $('#co-done').innerHTML = `
      <div class="co-done__hero ${card ? 'is-ok' : 'is-pending'}">
        <span class="co-done__icon">${icon(card ? 'check' : 'clock')}</span>
        <h2>${card ? '¡Listo, tu viaje está reservado!' : 'Paga con este código'}</h2>
        <p>${card
          ? `Enviamos los boletos a <b>${esc(val('email'))}</b> y a tu WhatsApp.`
          : `Tu reserva está separada hasta las <b>${due}</b> de hoy. Pasado ese tiempo se libera sin costo.`}</p>
      </div>

      <div class="co-card co-code">
        <span>${card ? 'Código de reserva' : 'Código de pago'}</span>
        <strong>${card ? pnr : cip.replace(/(\d{4})(\d{4})/, '$1 $2')}</strong>
        <button type="button" class="btn btn--sm btn--light" data-copy="${card ? pnr : cip}">${icon('doc')}Copiar</button>
      </div>

      ${logged ? `<a class="co-card co-earned" href="#/puntos">
        <span class="co-earned__icon">${icon('star')}</span>
        <div>
          <strong>${card ? `¡Sumaste ${fmtPts(earned)} puntos!` : `Sumarás ${fmtPts(earned)} puntos al pagar`}</strong>
          <span>${card ? `Ahora tienes ${fmtPts(points().balance)} pts` : 'Se suman a tu cuenta cuando se confirme el pago'}</span>
        </div>
        ${icon('chevron')}
      </a>` : `<button type="button" class="co-card co-earned" data-login>
        <span class="co-earned__icon">${icon('star')}</span>
        <div>
          <strong>Crea tu cuenta y suma puntos</strong>
          <span>En tu próxima compra ganarás puntos y verás tus viajes en la app</span>
        </div>
        ${icon('chevron')}
      </button>`}

      ${card ? '' : `
      <div class="co-card">
        <p class="co-card__title">Cómo pagar</p>
        <ol class="co-steps">
          <li>Entra a la app o web de tu banco, o acércate a un agente o bodega.</li>
          <li>Elige <b>Pago de servicios</b> y busca <b>Mevoydeviaje</b>.</li>
          <li>Ingresa el código y paga <b>${formatPrice(total)}</b>. Te llegará la confirmación al instante.</li>
        </ol>
      </div>`}

      <div class="co-card">
        <p class="co-card__title">Tu viaje</p>
        <div class="co-sum__head">
          ${airlineLogo(found.airline)}
          <div><strong>${pkg ? pkgName : found.airlineName}</strong><span>${pkg ? pkgIncludes : `Tarifa ${fare.name} · ${cabin?.label || 'Económica'}`}</span></div>
        </div>
        <ul class="co-sum__legs">
          ${legs.map((l, i) => `
            <li>
              <span class="co-sum__tag">${legLabel(i)}</span>
              <div><strong>${fmtTime(l.dep)} ${l.from} → ${fmtTime(l.arr)} ${l.to}</strong><span>${fmtDate(l.date)} · ${l.segments.map((s) => s.flight).join(', ')}</span></div>
            </li>`).join('')}
          ${pkg ? '' : seatRow(card)}${hotelRow}
        </ul>
        <p class="co-card__title">Pasajeros</p>
        <ul class="co-names">${names.map((nm) => `<li>${icon('user')}${esc(nm)}</li>`).join('')}</ul>
        <p class="co-done__invoice">${icon('doc')}${wantsInvoice() ? `Factura a ${esc(val('bizname'))} · RUC ${val('ruc')}` : 'Boleta a nombre del titular'} · se envía a ${esc(val('email'))}</p>
        <div class="co-sum__total">
          <span>${pm().paidLabel()}</span>
          <strong>${formatPrice(total)}</strong>
        </div>
      </div>

      <div class="co-done__actions">
        <a class="btn btn--block btn--lg" href="#/viajes">${icon('suitcase')}Ver mis viajes</a>
        <a class="btn btn--block btn--ghost" href="#/inicio">Volver al inicio</a>
      </div>`;
    if (pkg) $('#co-done [data-checkin-name]').textContent = checkinName();
    $('#co-done').hidden = false;
    $('#co-done').addEventListener('click', (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
      toast('Código copiado');
    });
    (view.closest('.view') || document.getElementById('view')).scrollTo({ top: 0 });
  }
}
