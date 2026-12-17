/**
 * Checkout de vuelos (simulado): resumen de la compra → pasajeros → contacto → medio de pago.
 *   · Tarjeta de crédito o débito: número, titular, vencimiento, CVV y cuotas sin intereses.
 *   · Pago en efectivo o banca móvil: se genera un código de pago con 2 horas de plazo.
 * Al confirmar se muestra la reserva (o el código de pago) en la misma pantalla.
 * No se envía ni se cobra nada: es un prototipo.
 */
import { cabins, formatPrice, user } from '../js/data.js';
import { icon } from '../js/icons.js';
import { toast } from '../components/sheet.js';
import {
  decodeSearch, encodeSearch, faresFor, findAirport, fmtDuration, fmtTime,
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
  const search = decodeSearch(params);
  const found = search && searchFlights(search).results.find((r) => r.id === params.get('f'));
  if (!found) {
    location.replace(search ? `#/resultados?${encodeSearch(search)}` : '#/vuelos');
    return;
  }

  // ---------------------------------------------------------------- Lo que se compra
  const idx = (params.get('o') || '').split('-').map(Number);
  const legs = found.options.map((list, i) => list[idx[i]] || list[0]);
  const fare = faresFor(found).find((t) => t.id === params.get('fare')) || faresFor(found)[0];
  const perAdult = found.price + fare.extra;
  const total = totalFor(search, perAdult);
  const pax = search.adults + search.children + search.infants;
  const multi = search.trip === 'multi';
  const domestic = search.legs.every((l) => findAirport(l.from)?.country === 'Perú' && findAirport(l.to)?.country === 'Perú');
  const cabin = cabins.find((c) => c.id === search.cabin);
  const legLabel = (i) => (multi ? `Tramo ${i + 1}` : i === 0 ? 'Ida' : 'Vuelta');

  const resultsHash = `#/resultados?${encodeSearch(search)}`;
  $('#co-back').href = resultsHash;
  $('#co-back').dataset.back = resultsHash;

  // ---------------------------------------------------------------- Resumen
  const paxRows = PAX_TYPES.map((t) => [search[t.key], t, { adults: 1, children: 0.75, infants: 0.1 }[t.key]])
    .filter(([n]) => n > 0)
    .map(([n, t, k]) => `<div class="pb__row"><span>${n} ${n === 1 ? t.label : `${t.label}s`}</span><span>${formatPrice(Math.round(perAdult * k * n))}</span></div>`)
    .join('');
  const { base, taxes, fee } = priceBreakdown(found.price);

  $('#co-summary').innerHTML = `
    <div class="co-sum">
      <header class="co-sum__head">
        ${airlineLogo(found.airline)}
        <div>
          <strong>${multi ? [search.legs[0].from, ...search.legs.map((l) => l.to)].map(city).join(' → ') : `${city(search.legs[0].from)} → ${city(search.legs[0].to)}`}</strong>
          <span>${search.trip === 'round' ? 'Ida y vuelta' : multi ? 'Multidestino' : 'Solo ida'} · ${plural(pax, 'pasajero', 'pasajeros')} · Tarifa ${fare.name}</span>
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
      </ul>
      <button type="button" class="co-sum__toggle" id="co-sum-toggle" aria-expanded="false">
        Ver detalle del precio${icon('chevron')}
      </button>
      <div class="co-sum__detail" id="co-sum-detail" hidden>
        <p class="co-sum__sub">Por adulto</p>
        <div class="pb">
          <div class="pb__row"><span>Tarifa aérea</span><span>${formatPrice(base)}</span></div>
          <div class="pb__row"><span>Impuestos y tasas</span><span>${formatPrice(taxes)}</span></div>
          <div class="pb__row"><span>Cargo por servicio</span><span>${formatPrice(fee)}</span></div>
          ${fare.extra ? `<div class="pb__row"><span>Tarifa ${fare.name}</span><span>+ ${formatPrice(fare.extra)}</span></div>` : ''}
          <div class="pb__row pb__row--total"><span>Por adulto</span><span>${formatPrice(perAdult)}</span></div>
        </div>
        ${pax > 1 ? `<p class="co-sum__sub">Pasajeros</p><div class="pb">${paxRows}</div>` : ''}
      </div>
      <div class="co-sum__total">
        <span>Total${pax > 1 ? ` · ${plural(pax, 'pasajero', 'pasajeros')}` : ''}</span>
        <strong>${formatPrice(total)}</strong>
      </div>
      <p class="co-sum__note">${icon('shield')}Precio reservado por <b id="co-timer">15:00</b></p>
    </div>`;

  $('#co-sum-toggle').addEventListener('click', (e) => {
    const open = $('#co-sum-detail').hidden;
    $('#co-sum-detail').hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // Cuenta regresiva del precio reservado (solo visual)
  const until = Date.now() + 15 * 60 * 1000;
  const timer = setInterval(() => {
    const el = $('#co-timer');
    if (!el) return clearInterval(timer); // se salió de la página
    const s = Math.max(0, Math.round((until - Date.now()) / 1000));
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);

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
        <button type="button" class="btn btn--block co-acc__done" data-done>${done}</button>
      </div>
    </section>`;

  // ---------------------------------------------------------------- Pasajeros
  const passengers = PAX_TYPES.flatMap((t) => Array.from({ length: search[t.key] }, (_, n) => ({ type: t, n: n + 1 })));
  $('#co-pax').innerHTML = passengers
    .map((p, i) => {
      const id = `p${i}`;
      const me = i === 0; // el primer adulto se completa con el perfil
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
        ${radios({ name: `${id}-sex`, options: [['M', 'Masculino'], ['F', 'Femenino']], value: me ? 'M' : '' })}
        <div class="co-grid">
          ${input({ name: `${id}-birth`, label: 'Nacimiento', placeholder: 'DD/MM/AAAA', attrs: 'inputmode="numeric" maxlength="10" data-mask="date"' })}
          ${select({ name: `${id}-nat`, label: 'Nacionalidad', options: COUNTRIES.map((c) => [c, c]), value: 'Perú' })}
        </div>
        <div class="co-grid">
          ${select({ name: `${id}-doc`, label: 'Documento', options: DOCS.map((d) => [d.id, d.label]), value: domestic ? 'dni' : 'passport' })}
          ${input({ name: `${id}-docnum`, label: 'N.º de documento', attrs: 'autocapitalize="characters" maxlength="12"' })}
        </div>`,
      });
    })
    .join('');

  // ---------------------------------------------------------------- Contacto
  $('#co-contact').innerHTML = acc({
    key: 'contact',
    ic: 'mail',
    title: 'Datos de contacto',
    body: `
    <p class="co-card__intro">${icon('info')}Aquí te enviamos la confirmación y los boletos.</p>
    ${input({ name: 'email', label: 'Correo electrónico', type: 'email', value: user.email, attrs: 'autocomplete="email" inputmode="email"' })}
    ${input({ name: 'phone', label: 'Celular', type: 'tel', prefix: '+51', placeholder: '987 654 321', attrs: 'autocomplete="tel-national" inputmode="tel" maxlength="11" data-mask="phone"' })}`,
  });

  // ---------------------------------------------------------------- Medio de pago
  const per = (n) => formatPrice(Math.ceil(total / n));
  $('#co-pay').innerHTML = acc({
    key: 'pay',
    ic: 'card',
    title: 'Medio de pago',
    body: `
    <div class="co-stack">
    <label class="co-method">
      <input type="radio" name="method" value="card" checked />
      <span class="co-method__head">
        <span class="co-method__icon">${icon('card')}</span>
        <span><strong>Tarjeta de crédito o débito</strong><small>Visa, Mastercard, American Express, Diners</small></span>
        <span class="co-radio" aria-hidden="true"></span>
      </span>
    </label>
    <div class="co-method__body" data-body="card">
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
      <p class="co-secure">${icon('shield')}Pago seguro: tus datos viajan cifrados y no los guardamos.</p>
    </div>

    <label class="co-method">
      <input type="radio" name="method" value="cash" />
      <span class="co-method__head">
        <span class="co-method__icon">${icon('smartphone')}</span>
        <span><strong>Pago en efectivo o banca móvil</strong><small>Con un código de pago · tienes 2 horas</small></span>
        <span class="co-radio" aria-hidden="true"></span>
      </span>
    </label>
    <div class="co-method__body" data-body="cash" hidden>
      <p class="co-cash__text">Al confirmar te damos un <b>código de pago</b>. Págalo desde:</p>
      <ul class="co-channels">
        ${CASH_CHANNELS.map(([ic, t]) => `<li>${icon(ic)}${t}</li>`).join('')}
      </ul>
      <p class="co-secure">${icon('clock')}Tu reserva se mantiene 2 horas. Si no pagas, se libera sin costo.</p>
    </div>
    </div>`,
  });

  const method = () => view.querySelector('input[name="method"]:checked').value;
  const paintMethod = () => {
    view.querySelectorAll('[data-body]').forEach((b) => (b.hidden = b.dataset.body !== method()));
    $('#co-submit').innerHTML = method() === 'card' ? `${icon('shield')}Pagar ${formatPrice(total)}` : `${icon('clock')}Generar código`;
  };
  $('#co-total-label').textContent = `Total${pax > 1 ? ` · ${plural(pax, 'pasajero', 'pasajeros')}` : ''}`;
  $('#co-total').textContent = formatPrice(total);
  paintMethod();

  // ---------------------------------------------------------------- Máscaras al escribir
  const masks = {
    date: (v) => v.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3'),
    exp: (v) => v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2'),
    card: (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '),
    phone: (v) => v.replace(/\D/g, '').slice(0, 9).replace(/^(\d{3})(\d)/, '$1 $2').replace(/^(\d{3}) (\d{3})(\d)/, '$1 $2 $3'),
  };
  const form = $('#co-form');
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.mask) t.value = masks[t.dataset.mask](t.value);
    if (t.name === 'cvv') t.value = t.value.replace(/\D/g, '');
    clearError(t.name);
    if (t.name === 'card') paintBrand(t.value);
    refreshPaxDone();
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'method') paintMethod();
    clearError(e.target.name);
    if (e.target.id === 'co-terms') e.target.closest('.co-f').classList.remove('is-error');
    refreshPaxDone();
  });

  // Marca de la tarjeta según el primer dígito
  const paintBrand = (v) => {
    const d = v.replace(/\D/g, '');
    const brand = /^4/.test(d) ? 'VISA' : /^5[1-5]|^2[2-7]/.test(d) ? 'MASTERCARD' : /^3[47]/.test(d) ? 'AMEX' : /^3[068]/.test(d) ? 'DINERS' : '';
    const row = view.querySelector('[data-f="card"] .co-field__row');
    row.querySelector('.co-brand')?.remove();
    if (brand) row.insertAdjacentHTML('beforeend', `<b class="co-brand">${brand}</b>`);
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
    if (!birth || birth > new Date()) err(`${id}-birth`, 'Usa el formato DD/MM/AAAA');
    else {
      const age = ageAt(birth, travelDate);
      if (age < p.type.min || age > p.type.max) err(`${id}-birth`, `Para ${p.type.label.toLowerCase()}: ${p.type.hint.toLowerCase()}`);
    }
    const doc = DOCS.find((d) => d.id === val(`${id}-doc`));
    if (!doc.test.test(val(`${id}-docnum`))) err(`${id}-docnum`, doc.msg);
    if (!domestic && doc.id === 'dni' && val(`${id}-nat`) !== 'Perú') err(`${id}-doc`, 'Para viajar fuera del país usa pasaporte');
    if (mark) errors.forEach(([n, m]) => setError(n, m));
    return errors.length === 0;
  }
  // ---------------------------------------------------------------- Secciones colapsables
  const contactOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')) && /^9\d{8}$/.test(val('phone').replace(/\D/g, ''));
  const payOk = () => {
    if (method() !== 'card') return true;
    const [mm, yy] = val('exp').split('/').map(Number);
    return val('card').replace(/\D/g, '').length >= 15 && val('holder').length >= 4 && mm >= 1 && mm <= 12 && yy >= 0 && /^\d{3,4}$/.test(val('cvv'));
  };
  const sections = () => [
    ...passengers.map((p, i) => ({
      key: `p${i}`,
      ok: checkPax(i, false),
      sub: () => {
        const n = `${val(`p${i}-first`)} ${val(`p${i}-last`)}`.trim();
        return n || p.type.hint;
      },
    })),
    { key: 'contact', ok: contactOk(), sub: () => (contactOk() ? `${val('email')} · +51 ${val('phone')}` : 'Correo y celular') },
    {
      key: 'pay',
      ok: payOk(),
      sub: () =>
        method() === 'cash'
          ? 'Efectivo o banca móvil · código de pago'
          : payOk()
            ? `Tarjeta •••• ${val('card').replace(/\D/g, '').slice(-4)}${Number(val('installments')) > 1 ? ` · ${val('installments')} cuotas` : ''}`
            : 'Tarjeta o efectivo',
    },
  ];
  const accEl = (key) => view.querySelector(`[data-acc="${key}"]`);
  function setOpen(key, open) {
    const el = accEl(key);
    if (!el) return;
    el.classList.toggle('is-open', open);
    el.querySelector('.co-acc__body').hidden = !open;
    el.querySelector('[data-toggle]').setAttribute('aria-expanded', String(open));
  }
  function refreshPaxDone() {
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
    el.querySelector('[data-done]').addEventListener('click', () => {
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
      setOpen(key, false);
      const next = sections().find((s) => !s.ok);
      if (next) setOpen(next.key, true);
      (next ? accEl(next.key) : $('#co-summary')).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  function validateContact() {
    let ok = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) (setError('email', 'Revisa el correo'), (ok = false));
    if (!/^9\d{8}$/.test(val('phone').replace(/\D/g, ''))) (setError('phone', 'El celular tiene 9 dígitos y empieza con 9'), (ok = false));
    return ok;
  }
  function validatePay() {
    let ok = true;
    if (method() === 'card') {
      if (val('card').replace(/\D/g, '').length < 15) (setError('card', 'Revisa el número de la tarjeta'), (ok = false));
      if (val('holder').length < 4) (setError('holder', 'Escribe el nombre del titular'), (ok = false));
      const [mm, yy] = val('exp').split('/').map(Number);
      const now = new Date();
      const expired = !mm || mm > 12 || !yy || 2000 + yy < now.getFullYear() || (2000 + yy === now.getFullYear() && mm < now.getMonth() + 1);
      if (expired) (setError('exp', 'Fecha no válida'), (ok = false));
      if (!/^\d{3,4}$/.test(val('cvv'))) (setError('cvv', '3 o 4 dígitos'), (ok = false));
    }
    return ok;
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
  // Al entrar se abre solo la primera sección pendiente; el resto queda colapsado
  const firstPending = sections().find((s) => !s.ok);
  if (firstPending) setOpen(firstPending.key, true);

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
    btn.textContent = method() === 'card' ? 'Procesando pago…' : 'Generando código…';
    setTimeout(() => showDone(), 1600);
  });

  const code = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  function showDone() {
    clearInterval(timer);
    const card = method() === 'card';
    const names = passengers.map((_, i) => `${val(`p${i}-first`)} ${val(`p${i}-last`)}`);
    const pnr = code('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
    const cip = code('0123456789', 8);
    const due = new Date(Date.now() + 2 * 3600 * 1000).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    const n = Number(val('installments'));
    const last4 = val('card').replace(/\D/g, '').slice(-4);

    $('#co-form').hidden = true;
    $('#co-title').textContent = card ? 'Reserva confirmada' : 'Código de pago';
    $('#co-back').href = '#/inicio';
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
          <div><strong>${found.airlineName}</strong><span>Tarifa ${fare.name} · ${cabin?.label || 'Económica'}</span></div>
        </div>
        <ul class="co-sum__legs">
          ${legs.map((l, i) => `
            <li>
              <span class="co-sum__tag">${legLabel(i)}</span>
              <div><strong>${fmtTime(l.dep)} ${l.from} → ${fmtTime(l.arr)} ${l.to}</strong><span>${fmtDate(l.date)} · ${l.segments.map((s) => s.flight).join(', ')}</span></div>
            </li>`).join('')}
        </ul>
        <p class="co-card__title">Pasajeros</p>
        <ul class="co-names">${names.map((nm) => `<li>${icon('user')}${esc(nm)}</li>`).join('')}</ul>
        <div class="co-sum__total">
          <span>${card ? (n > 1 ? `Pagado · ${n} cuotas de ${per(n)}` : `Pagado con tarjeta •••• ${last4}`) : 'Total a pagar'}</span>
          <strong>${formatPrice(total)}</strong>
        </div>
      </div>

      <div class="co-done__actions">
        <a class="btn btn--block btn--lg" href="#/viajes">${icon('suitcase')}Ver mis viajes</a>
        <a class="btn btn--block btn--ghost" href="#/inicio">Volver al inicio</a>
      </div>`;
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
