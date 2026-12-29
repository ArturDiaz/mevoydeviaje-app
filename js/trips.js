/**
 * Viajes del usuario (simulados). Un viaje = destino + tramos de vuelo + itinerario en destino.
 * Cada tramo (ida / vuelta) tiene uno o más vuelos (segments); si hay más de uno, hay escala.
 * Horas en minutos desde la medianoche del día del tramo (1440+ = día siguiente).
 */
import { getDestination } from './data.js';
import { findAirport } from './flights.js';

// Fechas relativas a hoy: el viaje a Arequipa siempre sale mañana, para mostrar el check-in abierto
const keyFromDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return keyFromDate(d);
};

const seg = (from, to, flight, dep, arr, aircraft = 'Airbus A320') => ({ from, to, flight, dep, arr, aircraft });

// Viajes ya hechos: destino (foto y colores salen de js/data.js), aeropuerto, último viaje, días
// y cuántas veces viajó ahí (Mis viajes → Pasados, y "Tus viajes frecuentes" del buscador)
export const pastTrips = [
  { id: 'cartagena', code: 'CTG', when: 'Jul 2026', days: 5, times: 3 },
  { id: 'buenos-aires', code: 'EZE', when: 'Mar 2026', days: 4, times: 2 },
  { id: 'madrid', code: 'MAD', when: 'Oct 2025', days: 7, times: 2 },
];

export const upcomingTrips = [
  {
    code: 'MVD-52118',
    dest: 'arequipa',
    title: 'Arequipa',
    image: 'img/vuelos/arequipa_350x350.webp',
    pax: 1,
    airline: 'LA',
    airlineName: 'LATAM',
    pnr: 'MRT5KD',
    seats: '9C',
    passengers: [{ name: 'Arturo Diaz', carry: true, checked: 0, bought: 0 }],
    legs: [
      { date: inDays(1), segments: [seg('LIM', 'AQP', 'LA 2101', 360, 450)] },
      { date: inDays(4), segments: [seg('AQP', 'LIM', 'LA 2112', 1140, 1230)] },
    ],
    plan: [
      { icon: 'bed', title: 'Hotel en la Plaza de Armas', when: 'Check-in 14:00 · 3 noches' },
      { icon: 'pin', title: 'Tour Cañón del Colca', when: 'Salida 03:00 · día completo' },
    ],
  },
  {
    code: 'MVD-48291',
    dest: 'cusco',
    title: 'Cusco · Machu Picchu',
    pax: 2,
    airline: 'LA',
    airlineName: 'LATAM',
    pnr: 'QXK7PL',
    seats: null, // sin asignar: se elige en la web de la aerolínea o con un asesor,
    // Equipaje por pasajero (vale para ida y vuelta): mano = 10 kg, maletas de 23 kg incluidas y compradas aparte
    passengers: [
      { name: 'Arturo Diaz', carry: true, checked: 0, bought: 1 },
      { name: 'María Torres', carry: true, checked: 0, bought: 0 },
    ],
    legs: [
      { date: '2027-02-12', segments: [seg('LIM', 'CUZ', 'LA 2021', 495, 580)] },
      { date: '2027-02-15', segments: [seg('CUZ', 'LIM', 'LA 2030', 1090, 1175)] },
    ],
    plan: [
      { icon: 'bed', title: 'Hotel en el centro histórico', when: 'Check-in 14:00 · 3 noches' },
      { icon: 'pin', title: 'Tour Valle Sagrado', when: 'Vie 13 feb · 07:00' },
      { icon: 'pin', title: 'Machu Picchu', when: 'Sáb 14 feb · 05:30' },
    ],
  },
  {
    code: 'MVD-50417',
    dest: 'punta-cana',
    title: 'Punta Cana',
    pax: 2,
    airline: 'CM',
    airlineName: 'Copa Airlines',
    pnr: 'BHT4RZ',
    seats: null,
    passengers: [
      { name: 'Arturo Diaz', carry: true, checked: 0, bought: 1 },
      { name: 'María Torres', carry: true, checked: 0, bought: 1 },
    ],
    legs: [
      { date: '2027-03-20', segments: [seg('LIM', 'PTY', 'CM 492', 80, 300, 'Boeing 737-800'), seg('PTY', 'PUJ', 'CM 255', 400, 600, 'Boeing 737 MAX 9')] },
      { date: '2027-03-27', segments: [seg('PUJ', 'PTY', 'CM 256', 660, 760, 'Boeing 737 MAX 9'), seg('PTY', 'LIM', 'CM 491', 900, 1110, 'Boeing 737-800')] },
    ],
    plan: [
      { icon: 'bed', title: 'Resort todo incluido en Bávaro', when: 'Check-in 15:00 · 7 noches' },
      { icon: 'pin', title: 'Excursión a Isla Saona', when: 'Mar 23 mar · 07:30' },
    ],
  },
  {
    code: 'MVD-51730',
    dest: 'madrid',
    title: 'Madrid',
    pax: 1,
    airline: 'AV',
    airlineName: 'Avianca',
    pnr: 'ZN8W2C',
    seats: '31K',
    passengers: [{ name: 'Arturo Diaz', carry: true, checked: 1, bought: 1 }],
    legs: [
      { date: '2027-04-10', segments: [seg('LIM', 'BOG', 'AV 50', 1410, 1625, 'Airbus A320'), seg('BOG', 'MAD', 'AV 26', 1755, 2740, 'Boeing 787-8')] },
      { date: '2027-04-20', segments: [seg('MAD', 'BOG', 'AV 27', 785, 1305, 'Boeing 787-8'), seg('BOG', 'LIM', 'AV 51', 1420, 1615, 'Airbus A320')] },
    ],
    plan: [
      { icon: 'bed', title: 'Hotel en Gran Vía', when: 'Check-in 15:00 · 9 noches' },
      { icon: 'pin', title: 'Tour por Toledo', when: 'Mié 14 abr · 08:00' },
    ],
  },
];

// Reservas hechas por web o por teléfono: no salen en Mis viajes hasta que el usuario las busca y agrega
const otherBookings = [
  {
    code: 'MVD-52904',
    dest: 'tarapoto',
    title: 'Tarapoto',
    image: 'img/vuelos/tarapoto_350x350.webp',
    pax: 1,
    airline: 'LA',
    airlineName: 'LATAM',
    pnr: 'HW3PZA',
    seats: '17F',
    passengers: [{ name: 'Arturo Diaz', carry: true, checked: 1, bought: 0 }],
    legs: [
      { date: '2027-05-07', segments: [seg('LIM', 'TPP', 'LA 2370', 590, 670)] },
      { date: '2027-05-11', segments: [seg('TPP', 'LIM', 'LA 2371', 760, 840)] },
    ],
    plan: [
      { icon: 'bed', title: 'Lodge en Lamas', when: 'Check-in 13:00 · 4 noches' },
      { icon: 'pin', title: 'Catarata de Ahuashiyacu', when: 'Sáb 8 may · 09:00' },
    ],
  },
];
const ADDED_KEY = 'mvdv.addedTrips';
const added = () => JSON.parse(localStorage.getItem(ADDED_KEY) || '[]');
otherBookings.filter((t) => added().includes(t.code)).forEach((t) => upcomingTrips.push(t));
upcomingTrips.sort((a, b) => a.legs[0].date.localeCompare(b.legs[0].date));

export const isListed = (code) => upcomingTrips.some((t) => t.code === code);
export function addTrip(t) {
  if (isListed(t.code)) return;
  upcomingTrips.push(t);
  upcomingTrips.sort((a, b) => a.legs[0].date.localeCompare(b.legs[0].date));
  localStorage.setItem(ADDED_KEY, JSON.stringify([...added(), t.code]));
}

/** Buscador: código MVD (con o sin "MVD-") o código de la aerolínea + apellido de algún pasajero */
export function findBooking(code, lastName) {
  const c = code.trim().toUpperCase().replace(/\s/g, '');
  const ln = lastName.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!c || !ln) return null;
  return (
    [...upcomingTrips, ...otherBookings].find(
      (t) =>
        (t.code === c || t.code === `MVD-${c}` || t.pnr === c) &&
        t.passengers.some((p) => p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' ').slice(1).join(' ').includes(ln)),
    ) || null
  );
}

// Web de cada aerolínea para el check-in (no se abre: en el mockup solo se muestra el aviso)
export const AIRLINE_WEB = {
  LA: 'latam.com', CM: 'copaair.com', AV: 'avianca.com', H2: 'skyairline.com', JA: 'jetsmart.com',
  AA: 'aa.com', IB: 'iberia.com', PU: 'plusultra.com', DM: 'arajet.com',
};

/** Check-in online: abre 48 h antes del primer vuelo y cierra 1 h antes */
export function checkin(t) {
  const l = t.legs[0];
  const [y, m, d] = l.date.split('-').map(Number);
  const dep = new Date(y, m - 1, d, 0, l.segments[0].dep);
  const opens = new Date(dep - 48 * 3600000);
  const closes = new Date(dep - 3600000);
  const now = new Date();
  return { opens, dep, open: now >= opens && now < closes, closed: now >= closes };
}

// Precio de una maleta de 23 kg comprada aparte, por tramo
export const BAG_PRICE = 45;

export const getTrip = (code) => upcomingTrips.find((t) => t.code === code) || otherBookings.find((t) => t.code === code);

// ---------------------------------------------------------------- Ayudas de presentación
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const parse = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const city = (code) => findAirport(code)?.city || code;
export const destOf = (t) => getDestination(t.dest) || { image: t.image };
export const shortDate = (key) => {
  const d = parse(key);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const tripDates = (t) => {
  const a = parse(t.legs[0].date);
  const b = parse(t.legs.at(-1).date);
  const same = a.getMonth() === b.getMonth();
  return `${a.getDate()}${same ? '' : ` ${MONTHS[a.getMonth()]}`} – ${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
};
export const daysUntil = (t) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((parse(t.legs[0].date) - now) / 86400000);
};
export const countdown = (t) => {
  const n = daysUntil(t);
  return n <= 0 ? 'Hoy' : n === 1 ? 'Mañana' : `En ${n} días`;
};
export const legStops = (l) => l.segments.length - 1;
// Duración de un vuelo: `dur` si el destino tiene otra hora local; si no, llegada menos salida
export const segDuration = (s) => s.dur ?? s.arr - s.dep;
export const layovers = (l) =>
  l.segments.slice(1).map((s, i) => ({ at: s.from, minutes: s.dep - l.segments[i].arr }));
export const legDuration = (l) =>
  l.segments.reduce((n, s) => n + segDuration(s), 0) + layovers(l).reduce((n, x) => n + x.minutes, 0);
export const stopsText = (l) => {
  const n = legStops(l);
  return n === 0 ? 'Directo' : `${n} escala${n > 1 ? 's' : ''} · ${l.segments.slice(1).map((s) => s.from).join(', ')}`;
};
