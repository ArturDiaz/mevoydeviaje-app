/**
 * offers.js — Ofertas de vuelos, copiadas de las tarjetas de mevoydeviaje.com
 * ("Vuelos baratos a destinos internacionales" y "Lo mejor en vuelos baratos nacionales").
 *
 * No hay backend: igual que en la web, las fechas son relativas a hoy y el precio varía
 * un poco cada día (±3 %) para que se vean "vivas". Las imágenes están en public/img/vuelos.
 *
 * Al tocar una tarjeta se abre el buscador con la oferta ya cargada (#/vuelos?offer=CODE),
 * que es como está vinculada en la web (AirSearch.html?offer=CODE).
 */

// daysOut: días desde hoy hasta la ida · stay: noches hasta la vuelta
export const OFFERS = [
  { type: 'internacional', code: 'EZE', city: 'Buenos Aires', country: 'Argentina', airline: 'JA', basePrice: 307, daysOut: 29, stay: 8, img: 'img/vuelos/buenos_aires_350x350.webp' },
  { type: 'internacional', code: 'MIA', city: 'Miami', country: 'Estados Unidos', airline: 'CM', basePrice: 419, daysOut: 41, stay: 10, img: 'img/vuelos/miami_350x350.webp' },
  { type: 'internacional', code: 'JFK', city: 'Nueva York', country: 'Estados Unidos', airline: 'DM', basePrice: 525, daysOut: 63, stay: 8, img: 'img/vuelos/nueva_york_350x350.webp' },
  { type: 'internacional', code: 'MAD', city: 'Madrid', country: 'España', airline: 'PU', basePrice: 742, daysOut: 26, stay: 8, img: 'img/vuelos/madrid_turista_350x350.webp' },
  { type: 'nacional', code: 'AQP', city: 'Arequipa', country: 'Perú', airline: 'JA', basePrice: 89, daysOut: 19, stay: 2, img: 'img/vuelos/arequipa_350x350.webp' },
  { type: 'nacional', code: 'PIU', city: 'Piura', country: 'Perú', airline: 'JA', basePrice: 91, daysOut: 52, stay: 48, img: 'img/vuelos/piura_350x350.webp' },
  { type: 'nacional', code: 'TPP', city: 'Tarapoto', country: 'Perú', airline: 'LA', basePrice: 113, daysOut: 12, stay: 15, img: 'img/vuelos/tarapoto_350x350.webp' },
  { type: 'nacional', code: 'CUZ', city: 'Cusco', country: 'Perú', airline: 'H2', basePrice: 112, daysOut: 4, stay: 28, img: 'img/vuelos/cusco_350x350.webp' },
];

export const AIRLINES = {
  LA: 'LATAM Airlines',
  H2: 'Sky Airline',
  JA: 'JetSMART',
  AV: 'Avianca',
  CM: 'Copa Airlines',
  AA: 'American Airlines',
  IB: 'Iberia',
  PU: 'Plus Ultra',
  DM: 'Arajet',
};

const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Hash simple y estable: mismo texto → mismo número (precio estable durante el día)
const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Oferta con precio del día y fechas de referencia (claves AAAA-MM-DD). */
export function getOffer(code) {
  const base = OFFERS.find((o) => o.code === code);
  if (!base) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const departure = new Date(today);
  departure.setDate(today.getDate() + base.daysOut);
  const ret = new Date(departure);
  ret.setDate(departure.getDate() + base.stay);
  const price = Math.round(base.basePrice * (1 + ((hash(toKey(today) + code) % 7) - 3) / 100));
  return { ...base, airlineName: AIRLINES[base.airline], price, depart: toKey(departure), return: toKey(ret) };
}

export const offersByType = (type) => OFFERS.filter((o) => o.type === type).map((o) => getOffer(o.code));
