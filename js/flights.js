/**
 * flights.js — Motor de vuelos simulado (no hay backend).
 *
 * Arma resultados creíbles para cualquier búsqueda: aerolíneas que de verdad vuelan esa
 * ruta, escalas en sus hubs (Lima, Bogotá, Panamá, Miami…), duraciones según la distancia
 * y precios según distancia, aerolínea, anticipación y temporada.
 *
 * Es determinista: la misma búsqueda devuelve los mismos vuelos durante todo el día.
 * Si la búsqueda es la de una oferta de Inicio, el vuelo más barato coincide con su precio.
 *
 *   const search = decodeSearch(params);           // desde la URL de #/resultados
 *   const { results } = searchFlights(search);
 */
import { airports } from './data.js';
import { AIRLINES, getOffer } from './offers.js';

// ---------------------------------------------------------------- Geografía
// [latitud, longitud] — para calcular distancias y duraciones
const COORDS = {
  LIM: [-12.02, -77.11], CUZ: [-13.54, -71.94], AQP: [-16.34, -71.58], PIU: [-5.21, -80.62],
  TRU: [-8.08, -79.11], IQT: [-3.78, -73.31], TPP: [-6.51, -76.37], CTG: [10.44, -75.51],
  BOG: [4.7, -74.15], PUJ: [18.57, -68.36], CUN: [21.04, -86.87], MEX: [19.44, -99.07],
  EZE: [-34.82, -58.54], SCL: [-33.39, -70.79], PTY: [9.07, -79.38], MIA: [25.8, -80.29],
  JFK: [40.64, -73.78], MAD: [40.47, -3.56], SDQ: [18.43, -69.67],
};
const HUB_NAMES = { SDQ: { city: 'Santo Domingo', name: 'Aeropuerto Internacional Las Américas', country: 'Rep. Dominicana' }, FTE: { city: 'El Calafate', name: 'Aeropuerto Comandante Armando Tola', country: 'Argentina' } };

export const findAirport = (code) => airports.find((a) => a.code === code) || (HUB_NAMES[code] && { code, ...HUB_NAMES[code] });

const REGION = {
  'Perú': 'PE', Colombia: 'SA', Argentina: 'SA', Chile: 'SA',
  'Panamá': 'CA', 'México': 'CA', 'Rep. Dominicana': 'CA', 'Estados Unidos': 'NA', 'España': 'EU',
};
const region = (code) => REGION[findAirport(code)?.country] || 'SA';

function distance(a, b) {
  const [la1, lo1] = COORDS[a] || COORDS.LIM;
  const [la2, lo2] = COORDS[b] || COORDS.LIM;
  const r = Math.PI / 180;
  const h = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// ---------------------------------------------------------------- Aerolíneas
// hub: donde hace escala · factor: qué tan cara es · bag: equipaje incluido en la tarifa básica
// flies(from, to): si opera esa ruta
const sa = (r) => r === 'PE' || r === 'SA';
const CARRIERS = {
  LA: { hub: 'LIM', factor: 1, bag: { carry: true, checked: 'intl' }, flies: () => true },
  H2: { hub: 'LIM', factor: 0.84, bag: {}, flies: (a, b) => sa(region(a)) && sa(region(b)) },
  JA: { hub: 'LIM', factor: 0.8, bag: {}, flies: (a, b) => sa(region(a)) && sa(region(b)) },
  AV: { hub: 'BOG', factor: 0.97, bag: { carry: true, checked: true }, flies: (a, b) => !(region(a) === 'PE' && region(b) === 'PE') },
  CM: { hub: 'PTY', factor: 1, bag: { carry: true, checked: true }, flies: (a, b) => region(a) !== 'EU' && region(b) !== 'EU' && !(region(a) === 'PE' && region(b) === 'PE') },
  AA: { hub: 'MIA', factor: 1.14, bag: { carry: true, checked: true }, flies: (a, b) => [a, b].some((c) => ['NA', 'CA'].includes(region(c))) },
  DM: { hub: 'SDQ', factor: 0.86, bag: {}, flies: (a, b) => [a, b].some((c) => ['NA', 'CA'].includes(region(c))) && ![a, b].some((c) => region(c) === 'EU') },
  IB: { hub: 'MAD', factor: 1.08, bag: { carry: true, checked: true }, flies: (a, b) => [a, b].includes('MAD') && [a, b].includes('LIM') },
  PU: { hub: 'MAD', factor: 0.9, bag: { carry: true, checked: true }, flies: (a, b) => [a, b].includes('MAD') && [a, b].includes('LIM') },
};

// ---------------------------------------------------------------- Azar reproducible
const hash = (str) => [...str].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const round5 = (n) => Math.round(n / 5) * 5;

// ---------------------------------------------------------------- Fechas y horas
const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key, n) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
export const fmtTime = (min) => `${pad(Math.floor((min % 1440) / 60))}:${pad(min % 60)}`;
export const fmtDuration = (min) => `${Math.floor(min / 60)}h ${pad(min % 60)}m`;

const SLOTS = [45, 330, 370, 460, 555, 690, 800, 905, 1065, 1170, 1270, 1435]; // minutos desde medianoche

// ---------------------------------------------------------------- Búsqueda en la URL
/** search → "trip=round&legs=LIM-MIA-2026-12-22_MIA-LIM-2026-12-29&adt=2&chd=0&inf=0&cabin=economy" */
export function encodeSearch(s) {
  const legs = s.legs.map((l) => `${l.from}-${l.to}-${l.date}`).join('_');
  return new URLSearchParams({ trip: s.trip, legs, adt: s.adults, chd: s.children, inf: s.infants, cabin: s.cabin }).toString();
}
export function decodeSearch(params) {
  const legs = (params.get('legs') || '')
    .split('_')
    .map((p) => {
      const [from, to, ...date] = p.split('-');
      return { from, to, date: date.join('-') };
    })
    .filter((l) => findAirport(l.from) && findAirport(l.to) && /^\d{4}-\d{2}-\d{2}$/.test(l.date));
  if (!legs.length) return null;
  const n = (k, def) => Math.max(0, Number(params.get(k) ?? def) || 0);
  return {
    trip: params.get('trip') || (legs.length === 2 ? 'round' : legs.length === 1 ? 'oneway' : 'multi'),
    legs,
    adults: Math.max(1, n('adt', 1)),
    children: n('chd', 0),
    infants: n('inf', 0),
    cabin: params.get('cabin') || 'economy',
  };
}

// ---------------------------------------------------------------- Armado de un tramo
function routeVia(carrier, from, to) {
  const { hub } = CARRIERS[carrier];
  const stops = [];
  // Desde/hacia una ciudad del Perú que no es Lima, se conecta siempre en Lima
  if (region(from) === 'PE' && from !== 'LIM' && to !== 'LIM') stops.push('LIM');
  if (hub !== from && hub !== to && !stops.includes(hub)) stops.push(hub);
  if (region(to) === 'PE' && to !== 'LIM' && from !== 'LIM' && hub !== 'LIM' && !stops.includes('LIM')) stops.push('LIM');
  return [from, ...stops, to];
}

function buildLeg(rand, carrier, leg, depMin) {
  const points = routeVia(carrier, leg.from, leg.to);
  const segments = [];
  const layovers = [];
  let t = depMin;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const km = distance(a, b);
    const dur = round5((km / 790) * 60 + 35);
    const aircraft = km < 1600 ? 'Airbus A320' : km < 5200 ? pick(rand, ['Boeing 737-800', 'Airbus A321neo']) : 'Boeing 787-9';
    segments.push({ from: a, to: b, dep: t, arr: t + dur, duration: dur, flight: `${carrier} ${100 + Math.floor(rand() * 8900)}`, aircraft, km });
    t += dur;
    if (i < points.length - 2) {
      const wait = round5(55 + rand() * 150);
      layovers.push({ at: b, minutes: wait });
      t += wait;
    }
  }
  return {
    ...leg,
    dep: depMin,
    arr: t,
    days: Math.floor(t / 1440),
    duration: t - depMin,
    stops: points.length - 2,
    via: points.slice(1, -1),
    segments,
    layovers,
  };
}

function baggageFor(carrier, legs) {
  const b = CARRIERS[carrier].bag;
  const intl = legs.some((l) => region(l.from) !== 'PE' || region(l.to) !== 'PE');
  return { personal: true, carry: Boolean(b.carry), checked: b.checked === 'intl' ? intl : Boolean(b.checked) };
}

// ---------------------------------------------------------------- Precios
const CABIN_FACTOR = { economy: 1, premium: 1.7, business: 3.1 };

function legPrice(rand, carrier, leg) {
  const km = distance(leg.from, leg.to);
  let p = (32 + km * 0.05) * CARRIERS[carrier].factor;
  if (leg.stops === 0) p *= 1.12;
  if (leg.stops >= 2) p *= 0.92;
  const daysOut = Math.round((fromKey(leg.date) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (daysOut < 14) p *= 1.22;
  const md = leg.date.slice(5);
  if (md >= '12-15' || md <= '01-05' || (md >= '07-15' && md <= '08-05')) p *= 1.14; // temporada alta
  if ([5, 0].includes(fromKey(leg.date).getDay())) p *= 1.06; // viernes y domingo
  return p * (0.9 + rand() * 0.3);
}

// ---------------------------------------------------------------- Búsqueda
export function searchFlights(search) {
  const key = `${encodeSearch(search)}|${toKey(new Date())}`;
  const rand = rng(hash(key));
  const domestic = search.legs.every((l) => region(l.from) === 'PE' && region(l.to) === 'PE');

  const carriers = Object.keys(CARRIERS).filter((c) =>
    search.legs.every((l) => CARRIERS[c].flies(l.from, l.to)) && (!domestic || ['LA', 'H2', 'JA'].includes(c)),
  );

  // Cada resultado es una aerolínea con un precio y VARIOS horarios por tramo (como "más horarios"
  // en la web): en vez de repetir la misma tarjeta por cada horario, se agrupan.
  const results = [];
  carriers.forEach((carrier) => {
    // Varias tarjetas por aerolínea (distintos horarios y precios): la lista se carga por partes al bajar
    const groups = domestic || carrier === 'LA' || carrier === 'AV' ? 4 : 3;
    const used = search.legs.map(() => new Set()); // horarios ya usados por tramo
    for (let g = 0; g < groups; g++) {
      const options = search.legs.map((l, i) => {
        const n = 1 + Math.floor(rand() * (domestic ? 4 : 3)); // 1 a 4 horarios
        const list = [];
        for (let k = 0; k < n && used[i].size < SLOTS.length; k++) {
          let slot = pick(rand, SLOTS);
          while (used[i].has(slot)) slot = pick(rand, SLOTS);
          used[i].add(slot);
          list.push(buildLeg(rand, carrier, l, slot));
        }
        return list.sort((a, b) => a.dep - b.dep);
      });
      if (options.some((list) => !list.length)) continue; // ya no quedan horarios libres en algún tramo
      const perAdult = options.reduce((sum, list) => sum + legPrice(rand, carrier, list[0]), 0) * (CABIN_FACTOR[search.cabin] || 1);
      const legs = options.map((list) => list[0]);
      results.push({
        id: `${carrier}${g}`,
        airline: carrier,
        airlineName: AIRLINES[carrier],
        options, // [tramo][horario]
        legs, // horario elegido por defecto (el primero de cada tramo)
        baggage: baggageFor(carrier, legs),
        price: Math.round(perAdult),
        // El más corto de cada tramo (para ordenar por "Más rápido")
        duration: options.reduce((s, list) => s + Math.min(...list.map((o) => o.duration)), 0),
        stops: Math.max(...options.map((list) => Math.min(...list.map((o) => o.stops)))),
      });
    }
  });

  matchOffer(search, results);
  results.forEach((r) => (r.total = totalFor(search, r.price)));
  return { results, carriers: carriers.map((c) => ({ code: c, name: AIRLINES[c] })) };
}

/**
 * Desglose de un precio final (ya incluye impuestos). Simulado: impuestos y tasas ≈ 24 % (mín. US$ 18);
 * el resto es la tarifa aérea. Sin "cargo por servicio": el precio que se ve es tarifa + impuestos.
 */
export function priceBreakdown(price) {
  const taxes = Math.max(18, Math.round(price * 0.24));
  return { base: price - taxes, taxes };
}

/** Precio total para todos los pasajeros (niños 75 %, infantes 10 %). */
export const totalFor = (s, perAdult) =>
  Math.round(perAdult * s.adults + perAdult * 0.75 * s.children + perAdult * 0.1 * s.infants);

/** Si es la búsqueda de una oferta de Inicio, la oferta es el vuelo más barato (mismo precio). */
function matchOffer(search, results) {
  if (search.trip !== 'round' || search.cabin !== 'economy') return;
  const [ida, vuelta] = search.legs;
  const offer = getOffer(ida.to);
  if (!offer || ida.from !== 'LIM' || vuelta.to !== 'LIM' || ida.date !== offer.depart || vuelta.date !== offer.return) return;
  const own = results.filter((r) => r.airline === offer.airline).sort((a, b) => a.price - b.price)[0];
  if (!own) return;
  const scale = offer.price / Math.min(...results.map((r) => r.price));
  results.forEach((r) => (r.price = Math.max(offer.price + 4, Math.round(r.price * scale))));
  own.price = offer.price;
}

/** Precio por adulto más bajo de una búsqueda (para la tira de fechas cercanas). */
export const cheapestPrice = (search) => Math.min(...searchFlights(search).results.map((r) => r.price));

// ---------------------------------------------------------------- Tarifas
/**
 * Tarifas que se pueden elegir en el detalle (diferencia por persona sobre Basic).
 * Mismos nombres que en mevoydeviaje.com: Basic, Light, Traveler y Smart. Lo que incluye cada una es de ejemplo.
 */
export function faresFor(flight) {
  const p = flight.price;
  const { carry, checked } = flight.baggage;
  const bags = (hand, hold) => [
    ['ok', 'Mochila o cartera', 'backpack'],
    [hand ? 'ok' : 'no', 'Equipaje de mano 10 kg', 'carryon'],
    [hold ? 'ok' : 'no', 'Maleta de bodega 23 kg', 'luggage'],
  ];
  // El asiento no se elige en la app: se dice cuándo, para que nadie lo busque en el checkout
  const seat = ['ok', 'Eliges tu asiento después de pagar'];
  return [
    { id: 'basic', name: 'Basic', extra: 0, features: [...bags(carry, checked), ['no', 'Asiento asignado en el check-in']] },
    { id: 'light', name: 'Light', seat: true, extra: Math.max(12, Math.round(p * 0.08)), features: [...bags(true, checked), seat] },
    {
      id: 'traveler', name: 'Traveler', seat: true, extra: Math.max(25, Math.round(p * 0.17)), popular: true,
      features: [...bags(true, true), seat, ['ok', 'Un cambio sin penalidad']],
    },
    {
      id: 'smart', name: 'Smart', seat: true, extra: Math.max(60, Math.round(p * 0.4)),
      features: [...bags(true, true), seat, ['ok', 'Cambios sin costo'], ['ok', 'Reembolso si cancelas'], ['ok', 'Embarque prioritario']],
    },
  ];
}

/** La tarifa de un enlace (los guardados antes usaban standard y flex); si no hay, Basic */
export function fareOf(flight, id) {
  const fares = faresFor(flight);
  const now = { standard: 'traveler', flex: 'smart' }[id] || id;
  return fares.find((t) => t.id === now) || fares[0];
}
