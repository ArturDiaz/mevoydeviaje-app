/**
 * Asistente con IA (simulada) para dudas sobre los viajes comprados.
 * Botón flotante en Mis viajes y en el detalle del viaje → chat a pantalla completa.
 *
 * No hay un modelo real: se reconoce la intención por palabras clave y se responde con los datos
 * del viaje (vuelos, escalas, asientos, plan en destino). La respuesta "se escribe" palabra por palabra.
 * Lo que la IA no debe resolver sola (cambios, cancelaciones, pagos) lo deriva a un asesor por WhatsApp.
 *
 *   aiButton()                      → HTML del botón (dentro de .float-actions)
 *   bindAssistant(view, { trip })   → con trip el chat ya sabe de qué viaje se habla;
 *                                     sin trip (lista) pregunta cuál cuando hace falta
 */
import { user, destinations, categories, formatPrice, toUsd } from '../js/data.js';
import { icon } from '../js/icons.js';
import { fmtTime, fmtDuration, findAirport } from '../js/flights.js';
import { openSheet, toast } from './sheet.js';
import { upcomingTrips, city, countdown, shortDate, tripDates, layovers, legStops, BAG_PRICE, checkin, AIRLINE_WEB } from '../js/trips.js';

const HINT_KEY = 'mvdv.aiHint';

export const aiButton = (hint = 'Pregúntame sobre tu viaje') => `
  <button type="button" class="ai-fab" data-ai aria-label="Preguntar al asistente con IA">
    ${icon('sparkle')}
    <span class="ai-fab__hint" aria-hidden="true">${hint}</span>
  </button>`;

export function bindAssistant(view, { trip, mode } = {}) {
  const btn = view.querySelector('[data-ai]');
  if (!btn) return;
  // Pista de texto solo la primera vez en la sesión
  if (!sessionStorage.getItem(HINT_KEY)) {
    sessionStorage.setItem(HINT_KEY, '1');
    setTimeout(() => btn.classList.add('is-hint'), 700);
    setTimeout(() => btn.classList.remove('is-hint'), 4700);
  }
  btn.addEventListener('click', () => openAssistant(trip, null, { mode }));
}

// ---------------------------------------------------------------- "Cerebro"
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const INTENTS = [
  ['human', /asesor|humano|persona|whatsapp|llamar|hablar con/],
  ['cancel', /cancel|reembols|devol/],
  ['change', /cambi|reprogram|mover|posterg|adelant/],
  ['addbag', /(agregar|comprar|sumar|anadir).*(maleta|equipaje)|maleta extra/],
  ['bags', /equipaje|maleta|valija|kg|kilo|mochila|bulto|llevar/],
  ['checkin', /check.?in|embarque|abordar|boarding/],
  ['layover', /escala|conexion|transbordo|cambio de avion/],
  ['seats', /asiento/],
  ['docs', /pasaporte|visa|document|dni|requisito/],
  ['plan', /hotel|tour|excursion|actividad|que hago|plan|destino/],
  ['weather', /clima|tiempo hace|temperatura|frio|calor|lluvia/],
  ['when', /cuanto falta|cuando viajo|cuantos dias/],
  ['flights', /hora|sale|salida|llega|llegada|vuelo|aeropuerto/],
  ['trips', /mis viajes|proximo viaje|que viajes|tengo/],
  ['thanks', /gracias|genial|perfecto|listo/],
  ['hello', /^(hola|buenas|buen dia|hey|que tal)/],
];
// Intenciones que necesitan saber de qué viaje se habla
const NEEDS_TRIP = new Set(['addbag', 'bags', 'checkin', 'layover', 'seats', 'docs', 'plan', 'weather', 'when', 'flights', 'change', 'cancel']);

const findTripIn = (q) =>
  upcomingTrips.find((t) => norm(`${t.title} ${t.dest}`).split(/[\s·-]+/).some((w) => w.length > 3 && q.includes(w)));

const isDomestic = (t) => t.legs.every((l) => l.segments.every((s) => findAirport(s.from)?.country === 'Perú' && findAirport(s.to)?.country === 'Perú'));

const keyMinus = (key, days) => {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d - days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const legLine = (l, i) => {
  const a = l.segments[0];
  const b = l.segments.at(-1);
  const plus = Math.floor(b.arr / 1440) ? ' (día siguiente)' : '';
  const stops = legStops(l) ? `con escala en ${l.segments.slice(1).map((s) => city(s.from)).join(', ')}` : 'directo';
  return `<b>${i === 0 ? 'Ida' : 'Vuelta'} · ${shortDate(l.date)}</b>: sales de ${city(a.from)} a las ${fmtTime(a.dep)} y llegas a ${city(b.to)} a las ${fmtTime(b.arr)}${plus}, ${stops}.`;
};

const WEATHER = {
  cusco: 'En febrero es temporada de lluvias en Cusco: días de 18 °C y noches de 5 °C. Lleva casaca impermeable y capas.',
  'punta-cana': 'En marzo Punta Cana está en temporada seca: unos 29 °C y mar tranquilo. Bloqueador, ropa ligera y sandalias.',
  madrid: 'En abril Madrid es primaveral: entre 9 °C y 19 °C, con alguna lluvia. Lleva una chaqueta ligera.',
};

/** Devuelve { html, chips?, escalate? } */
function answer(intent, t) {
  const first = t?.legs[0];
  switch (intent) {
    case 'hello':
      return { html: `¡Hola ${user.firstName}! ¿Qué quieres saber${t ? ` de tu viaje a <b>${t.title}</b>` : ' de tus viajes'}?` };
    case 'thanks':
      return { html: '¡Con gusto! Si te surge otra duda, aquí estoy. ¡Buen viaje! ✈️' };
    case 'trips':
      return {
        html: `Tienes <b>${upcomingTrips.length} viajes</b> próximos:<br>${upcomingTrips
          .map((x) => `• <b>${x.title}</b>: ${tripDates(x)} (${countdown(x).toLowerCase()})`)
          .join('<br>')}<br>Tu próximo viaje es <b>${upcomingTrips[0].title}</b>.`,
      };
    case 'when':
      return { html: `Tu viaje a <b>${t.title}</b> sale el ${shortDate(first.date)}: ${countdown(t).toLowerCase()}. 🧳` };
    case 'flights':
      return { html: `Estos son tus vuelos con ${t.airlineName}:<br>${t.legs.map(legLine).join('<br>')}<br>Te recomiendo llegar al aeropuerto ${isDomestic(t) ? '2 horas' : '3 horas'} antes.` };
    case 'layover': {
      const lays = t.legs.flatMap((l, i) => layovers(l).map((x) => ({ ...x, i })));
      if (!lays.length) return { html: `¡Buenas noticias! Tus vuelos a <b>${t.title}</b> son <b>directos</b>, sin escalas.` };
      return {
        html: `Tienes estas escalas:<br>${lays
          .map((x) => `• <b>${x.i === 0 ? 'Ida' : 'Vuelta'}</b>: en ${city(x.at)}, ${fmtDuration(x.minutes)} de espera`)
          .join('<br>')}<br>Cambias de avión, pero <b>no recoges tu maleta</b>: va directo hasta tu destino. Sigue los letreros de "Conexiones" y no sales del aeropuerto.`,
      };
    }
    case 'bags': {
      // Lo que tiene cada pasajero según la reserva (lo mismo que la sección Equipaje del detalle)
      const per = t.passengers.map((p) => {
        const big = p.checked + p.bought;
        const parts = ['artículo personal', p.carry ? 'mano de 10 kg' : null, big ? `${big} maleta${big > 1 ? 's' : ''} de 23 kg${p.bought ? ` (${p.bought} comprada${p.bought > 1 ? 's' : ''})` : ''}` : null].filter(Boolean);
        return `• <b>${p.name}</b>: ${parts.join(', ')}`;
      });
      const missing = t.passengers.filter((p) => !p.checked && !p.bought);
      return {
        html: `En tu viaje a <b>${t.title}</b> con ${t.airlineName}, ida y vuelta:<br>${per.join('<br>')}${missing.length ? `<br>${missing.map((p) => p.name.split(' ')[0]).join(' y ')} no tiene maleta de 23 kg: puedes agregarla por ${formatPrice(BAG_PRICE)} por tramo.` : ''}<br>Lo ves también en el detalle del viaje, sección <b>Equipaje</b>.`,
        chips: missing.length ? ['Quiero agregar una maleta'] : undefined,
      };
    }
    case 'addbag':
      return {
        html: `Puedes agregar una <b>maleta de 23 kg</b> a <b>${t.code}</b> por ${formatPrice(BAG_PRICE)} por tramo (${formatPrice(BAG_PRICE * t.legs.length)} ida y vuelta, por pasajero). Sale más barato que pagarla en el aeropuerto. Como implica un pago, un asesor la agrega por ti.`,
        escalate: true,
      };
    case 'checkin': {
      const s = first.segments[0];
      const web = AIRLINE_WEB[t.airline];
      if (checkin(t).open)
        return {
          html: `¡Tu check-in <b>ya está abierto</b>! Se hace en <b>${web}</b> con el código de ${t.airlineName} <b>${t.pnr}</b> y tu apellido (no con ${t.code}). En el detalle del viaje toca <b>Hacer check-in</b> y te llevo a la web.`,
        };
      return {
        html: `El check-in online abre <b>48 horas antes</b> en ${web}: para tu vuelo del ${shortDate(first.date)} a las ${fmtTime(s.dep)}, desde el <b>${shortDate(keyMinus(first.date, 2))} a las ${fmtTime(s.dep)}</b>. Necesitarás el código de ${t.airlineName} <b>${t.pnr}</b>. Te aviso con una notificación cuando esté disponible.`,
      };
    }
    case 'seats':
      if (!t.seats)
        return {
          html: `Tu asiento para <b>${t.title}</b> aún no está asignado. Puedes elegirlo en <b>${AIRLINE_WEB[t.airline]}</b> con el código <b>${t.pnr}</b>, o un asesor lo gestiona por ti.`,
          escalate: true,
        };
      return { html: `Tus asientos son <b>${t.seats}</b> en todos los vuelos de este viaje. Si quieres cambiarlos, puedes hacerlo en el check-in.` };
    case 'docs':
      return isDomestic(t)
        ? { html: `Es un vuelo nacional: solo necesitas tu <b>DNI vigente</b> (o pasaporte / carné de extranjería). Los menores viajan con DNI y, si no van con ambos padres, con autorización notarial.` }
        : {
            html: `Para ${t.title} necesitas tu <b>pasaporte vigente</b>, idealmente con 6 meses de validez desde el regreso.${legStops(first) ? ` En la escala en ${city(first.segments[1].from)} no sales del aeropuerto.` : ''} Los requisitos de visa dependen de tu nacionalidad: un asesor te los confirma.`,
            chips: ['Hablar con un asesor'],
          };
    case 'plan':
      return { html: `En ${t.title} tienes:<br>${t.plan.map((p) => `• <b>${p.title}</b>: ${p.when}`).join('<br>')}` };
    case 'weather':
      return { html: WEATHER[t.dest] || 'Revisa el pronóstico unos días antes del viaje.' };
    case 'change':
      return {
        html: `Puedes cambiar la fecha de tu viaje a <b>${t.title}</b>. Con tu tarifa, el cambio cuesta desde <b>${formatPrice(75)} por pasajero</b> más la diferencia de tarifa, si la hay. Como implica un pago, lo gestiona un asesor.`,
        escalate: true,
      };
    case 'cancel':
      return {
        html: `Las cancelaciones y reembolsos de <b>${t.code}</b> dependen de las condiciones de la tarifa. Un asesor revisa tu caso y te da las opciones.`,
        escalate: true,
      };
    case 'human':
      return { html: 'Claro, te conecto con un asesor de viajes. Ya le paso el resumen de esta conversación.', escalate: true };
    default:
      return {
        html: 'Mmm, no estoy seguro de haber entendido 🤔. Puedo ayudarte con <b>horarios, escalas, equipaje, check-in, documentos</b> o tu plan en destino. También puedo pasarte con un asesor.',
        chips: ['¿Qué equipaje llevo?', 'Hablar con un asesor'],
      };
  }
}

// ---------------------------------------------------------------- Ofertas (paquetes de js/data.js)
const pkgLine = (d) =>
  `• <a href="#/destino?id=${d.id}"><b>${d.name}</b></a> · ${d.duration} desde <b>${formatPrice(d.price)}</b>${d.oldPrice ? ` <s>${formatPrice(d.oldPrice)}</s>` : ''}`;
const byPrice = () => [...destinations].sort((a, b) => a.price - b.price);

/** Respuestas sobre ofertas; null si la pregunta no es de ofertas */
function offerAnswer(q) {
  const d = destinations.find((x) => norm(`${x.name} ${x.country}`).split(/\s+/).some((w) => w.length > 3 && q.includes(w)));
  const amount = Number((q.match(/\d[\d.,]{2,}/) || [''])[0].replace(/[.,]/g, ''));
  const cat = categories.find((c) => c !== 'Todos' && q.includes(norm(c)));

  if (/promo|cuota|banco|descuento|tarjeta|cupon|codigo/.test(q))
    return {
      html: `Estas son las promociones vigentes:<br>• <b>Hasta 12 cuotas sin intereses</b> con tarjetas BCP<br>• <b>10% de descuento</b> con Interbank (código IBK10)<br>• <b>${formatPrice(50)} de descuento</b> con Diners en compras desde ${formatPrice(800)}<br>• <b>Doble de millas</b> con BBVA<br><a href="#/info?doc=promos">Ver todas las promociones</a>`,
    };
  if (amount >= 50 && /dolar|usd|\$|sol|presupuesto|tengo|hasta|menos|alcanza|gastar/.test(q)) {
    const budget = Math.round(toUsd(amount)); // lo escrito está en la moneda del usuario
    const fits = byPrice().filter((x) => x.price <= budget);
    return fits.length
      ? { html: `Con <b>${formatPrice(amount)}</b> por persona te alcanza para:<br>${fits.map(pkgLine).join('<br>')}<br>Los precios son por persona e incluyen vuelo y hotel.` }
      : { html: `Con ${formatPrice(amount)} aún no hay paquetes, pero el más económico es:<br>${pkgLine(byPrice()[0])}<br>También puedes buscar <a href="#/vuelos">solo el vuelo</a>.` };
  }
  if (d)
    return {
      html: `<b>${d.name}, ${d.country}</b> · ${d.summary}.<br>Paquete ${d.duration} desde <b>${formatPrice(d.price)}</b> por persona${d.oldPrice ? ` (antes ${formatPrice(d.oldPrice)}, ahorras ${formatPrice(d.oldPrice - d.price)})` : ''}.<br>Incluye: ${d.includes.join(', ').toLowerCase()}.${d.badge ? ` 🔥 <b>${d.badge}</b>.` : ''}<br><a href="#/destino?id=${d.id}">Ver el paquete</a>`,
      chips: ['¿Hay cuotas sin intereses?', 'Ver otras ofertas'],
    };
  if (cat) {
    const list = byPrice().filter((x) => x.tag === cat);
    return { html: `Ofertas de <b>${cat.toLowerCase()}</b>:<br>${list.map(pkgLine).join('<br>')}` };
  }
  if (/barat|economic|menor precio|mas bajo|mejor oferta|otras ofertas|recomienda|sugier/.test(q))
    return { html: `Las ofertas más convenientes ahora:<br>${byPrice().slice(0, 3).map(pkgLine).join('<br>')}<br>Toca una para ver qué incluye.` };
  if (/solo vuelo|solo el vuelo|pasaje|vuelos? barat/.test(q))
    return { html: 'Para comprar <b>solo el vuelo</b>, usa el <a href="#/vuelos">buscador de vuelos</a>: comparas aerolíneas, horarios y tarifas.' };
  if (/incluye|que trae|paquete/.test(q))
    return { html: 'Nuestros paquetes incluyen <b>vuelo ida y vuelta</b>, <b>hotel</b>, traslados y seguro de viaje. Los tours los agregas aparte al reservar, con el día y la hora que prefieras.' };
  return null;
}

// ---------------------------------------------------------------- Chat
export function openAssistant(trip, firstQuestion, { mode } = {}) {
  const offersMode = mode === 'offers';
  let ctx = trip || null;
  let pending = null; // pregunta en espera de que elija el viaje
  let busy = false;

  const starters = offersMode
    ? ['¿Cuál es la oferta más barata?', 'Ofertas de playa', `Tengo ${formatPrice(600)}, ¿qué me alcanza?`, '¿Hay cuotas sin intereses?']
    : trip
    ? ['¿A qué hora sale mi vuelo?', legStops(trip.legs[0]) ? '¿Cómo es la escala?' : '¿Qué equipaje llevo?', '¿Cuándo hago check-in?', '¿Qué documentos necesito?', 'Quiero cambiar la fecha']
    : ['¿Cuál es mi próximo viaje?', '¿Qué equipaje llevo?', '¿Cuándo hago check-in?', 'Hablar con un asesor'];

  openSheet({
    title: 'Asistente de viaje',
    full: true,
    body: `
      <div class="ai-chat" data-chat>
        <div class="ai-intro">
          <span class="ai-avatar ai-avatar--lg">${icon('sparkle')}</span>
          <strong>Hola ${user.firstName}, soy tu asistente con IA</strong>
          <span>${offersMode ? 'Te ayudo a encontrar la oferta ideal: por precio, tipo de viaje o presupuesto.' : `Respondo al instante sobre ${trip ? `tu viaje a ${trip.title}` : 'tus viajes'}.`} Para cambios o pagos te paso con un asesor.</span>
        </div>
      </div>`,
    footer: `
      <div class="ai-chips" data-chips></div>
      <form class="ai-input" data-form>
        <input type="text" name="q" placeholder="Escribe tu pregunta…" autocomplete="off" aria-label="Tu pregunta" />
        <button type="submit" class="ai-send" aria-label="Enviar">${icon('send')}</button>
      </form>
      <p class="ai-note">${icon('sparkle')}Respuestas generadas por IA. Pueden contener errores.</p>`,
    onMount(el, api) {
      const chat = el.querySelector('[data-chat]');
      const chipsEl = el.querySelector('[data-chips]');
      const form = el.querySelector('[data-form]');
      const input = form.elements.q;
      const scroll = () => (api.body.scrollTop = api.body.scrollHeight);
      const setChips = (list, kind = 'q') => {
        chipsEl.innerHTML = list.map((c) => `<button type="button" class="chip" data-${kind}="${c.code || c}">${c.label || c}</button>`).join('');
      };

      const userMsg = (text) => {
        chat.insertAdjacentHTML('beforeend', `<div class="ai-msg ai-msg--me">${text.replace(/</g, '&lt;')}</div>`);
        scroll();
      };

      // Respuesta del bot: primero "pensando", luego el texto aparece palabra por palabra
      const botMsg = (res) =>
        new Promise((resolve) => {
          chat.insertAdjacentHTML(
            'beforeend',
            `<div class="ai-row"><span class="ai-avatar">${icon('sparkle')}</span>
               <div class="ai-msg"><span class="ai-thinking"><span></span><span></span><span></span></span></div></div>`,
          );
          const bubble = chat.lastElementChild.querySelector('.ai-msg');
          scroll();
          setTimeout(() => {
            const tokens = res.html.match(/<[^>]+>|\s+|[^\s<]+/g);
            let i = 0;
            const step = () => {
              i = Math.min(tokens.length, i + 2);
              bubble.innerHTML = tokens.slice(0, i).join('');
              scroll();
              if (i < tokens.length) return setTimeout(step, 28);
              if (res.escalate) {
                bubble.insertAdjacentHTML(
                  'afterend',
                  `<button type="button" class="btn btn--whatsapp ai-escalate" data-human>${icon('whatsapp')}Hablar con un asesor</button>`,
                );
                scroll();
              }
              resolve();
            };
            step();
          }, 650);
        });

      const ask = async (text, { silent = false } = {}) => {
        if (busy || !text.trim()) return;
        busy = true;
        if (!silent) userMsg(text);
        setChips([]);
        const q = norm(text);
        const intent = (INTENTS.find(([, re]) => re.test(q)) || ['fallback'])[0];

        // Preguntas de ofertas: primero en la pestaña Ofertas; en otras pantallas, solo si no es sobre un viaje
        const offer = offersMode || intent === 'fallback' ? offerAnswer(q) : null;
        if (offer) {
          await botMsg(offer);
          setChips(offer.chips || starters.filter((s) => norm(s) !== q).slice(0, 3));
          busy = false;
          return;
        }
        const mentioned = findTripIn(q);
        if (mentioned) ctx = mentioned;

        if (NEEDS_TRIP.has(intent) && !ctx) {
          // En la lista hay varios viajes: pregunta cuál antes de responder
          pending = text;
          await botMsg({ html: '¿Sobre cuál de tus viajes?' });
          setChips(upcomingTrips.map((t) => ({ code: t.code, label: t.title })), 'trip');
          busy = false;
          return;
        }
        const res = answer(intent, ctx);
        await botMsg(res);
        setChips(res.chips || starters.filter((s) => norm(s) !== q).slice(0, 3));
        busy = false;
      };

      setChips(starters);
      if (firstQuestion) setTimeout(() => ask(firstQuestion), 450);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value;
        input.value = '';
        ask(text);
      });
      el.addEventListener('click', (e) => {
        const q = e.target.closest('[data-q]');
        const t = e.target.closest('[data-trip]');
        if (q) ask(q.dataset.q);
        if (t) {
          ctx = upcomingTrips.find((x) => x.code === t.dataset.trip);
          userMsg(ctx.title);
          const again = pending;
          pending = null;
          ask(again, { silent: true });
        }
        if (e.target.closest('[data-human]')) toast('En la app real se abre WhatsApp con un asesor y el resumen del chat');
      });
    },
  });
}
