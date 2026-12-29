/**
 * packages.js — Detalle de cada paquete (vuelo y hotel), por id de js/data.js → destinations.
 *
 * Vuelo: horas locales en minutos desde la medianoche del día de salida (1440+ = día siguiente);
 *        `dur` es lo que dura el vuelo de verdad (cuenta la diferencia horaria).
 * Hotel: `photos` son las fotos reales. Copia los archivos en public/img/hoteles/ y lístalos así:
 *        photos: [['img/hoteles/cusco-habitacion.jpg', 'Habitación'], …]
 *        Mientras esté vacío se muestran ilustraciones de ejemplo (components/hotel-photos.js);
 *        `view` elige la última: 'patio', 'playa' o 'ciudad'.
 * travel: rango para viajar que pone el administrador, p. ej. travel: { from: '2027-01-10', to: '2027-04-10' }
 *        (ida y regreso deben caer dentro). Sin ese dato se simula: desde hoy hasta 3 meses.
 * Fechas: por ahora los paquetes salen solo en fechas exactas (salidas confirmadas). El administrador las pone así:
 *        departures: ['2027-01-12', '2027-01-26', …]
 *        Sin esa lista se simula una salida cada 14 días desde `firstDeparture`, dentro del rango para viajar.
 */
import { getDestination, toUsd } from './data.js';
import { addDays, toKey } from './flights.js';
import { legDuration, legStops } from './trips.js';
import { getTours, tourTimes } from './tours.js';

const seg = (from, to, flight, dep, arr, dur, aircraft = 'Airbus A320') => ({ from, to, flight, dep, arr, dur, aircraft });

export const PACKAGES = {
  cusco: {
    firstDeparture: '2027-01-15',
    flight: {
      airline: 'LA', airlineName: 'LATAM', checked: false,
      legs: [
        { segments: [seg('LIM', 'CUZ', 'LA 2021', 495, 580, 85)] },
        { segments: [seg('CUZ', 'LIM', 'LA 2030', 1090, 1175, 85)] },
      ],
    },
    hotel: {
      title: 'Hotel en el centro histórico', stars: 3, area: 'A 5 minutos a pie de la Plaza de Armas',
      meals: 'Desayuno buffet', checkin: '14:00', checkout: '10:00', view: 'patio', photos: [],
      services: ['Wi-Fi gratis', 'Calefacción', 'Mate de coca de bienvenida', 'Guardado de equipaje'],
    },
  },
  cartagena: {
    firstDeparture: '2027-01-12',
    flight: {
      airline: 'AV', airlineName: 'Avianca', checked: true,
      legs: [
        { segments: [seg('LIM', 'BOG', 'AV 24', 360, 555, 195), seg('BOG', 'CTG', 'AV 9536', 640, 730, 90)] },
        { segments: [seg('CTG', 'BOG', 'AV 9541', 900, 990, 90), seg('BOG', 'LIM', 'AV 51', 1080, 1275, 195)] },
      ],
    },
    hotel: {
      title: 'Hotel boutique en la ciudad amurallada', stars: 4, area: 'Centro histórico, a 10 minutos de la playa',
      meals: 'Desayuno incluido', checkin: '15:00', checkout: '12:00', view: 'patio', photos: [],
      services: ['Wi-Fi gratis', 'Aire acondicionado', 'Piscina', 'Recepción 24 horas'],
    },
  },
  'punta-cana': {
    firstDeparture: '2027-01-16',
    flight: {
      airline: 'CM', airlineName: 'Copa Airlines', checked: true,
      legs: [
        { segments: [seg('LIM', 'PTY', 'CM 492', 80, 300, 220, 'Boeing 737-800'), seg('PTY', 'PUJ', 'CM 255', 400, 600, 140, 'Boeing 737 MAX 9')] },
        { segments: [seg('PUJ', 'PTY', 'CM 256', 660, 760, 160, 'Boeing 737 MAX 9'), seg('PTY', 'LIM', 'CM 491', 900, 1110, 210, 'Boeing 737-800')] },
      ],
    },
    hotel: {
      title: 'Resort en Playa Bávaro', stars: 5, area: 'Frente al mar, con playa privada',
      meals: 'Todo incluido: comidas y bebidas', checkin: '15:00', checkout: '12:00', view: 'playa', photos: [],
      services: ['Wi-Fi gratis', 'Piscinas', 'Shows cada noche', 'Club de niños'],
    },
  },
  'buenos-aires': {
    firstDeparture: '2027-01-14',
    flight: {
      airline: 'LA', airlineName: 'LATAM', checked: false,
      legs: [
        { segments: [seg('LIM', 'EZE', 'LA 2429', 480, 865, 265, 'Airbus A321')] },
        { segments: [seg('EZE', 'LIM', 'LA 2428', 930, 1110, 300, 'Airbus A321')] },
      ],
    },
    hotel: {
      title: 'Hotel en Palermo', stars: 4, area: 'Cerca de restaurantes, parques y el subte',
      meals: 'Desayuno buffet', checkin: '15:00', checkout: '11:00', view: 'ciudad', photos: [],
      services: ['Wi-Fi gratis', 'Aire acondicionado', 'Gimnasio', 'Recepción 24 horas'],
    },
  },
  patagonia: {
    firstDeparture: '2027-01-20',
    flight: {
      airline: 'JA', airlineName: 'JetSMART', checked: true,
      legs: [
        { segments: [seg('LIM', 'EZE', 'JA 7802', 60, 445, 265), seg('EZE', 'FTE', 'JA 3850', 600, 800, 200)] },
        { segments: [seg('FTE', 'EZE', 'JA 3851', 860, 1045, 185), seg('EZE', 'LIM', 'JA 7803', 1200, 1380, 300)] },
      ],
    },
    hotel: {
      title: 'Hostería en El Calafate', stars: 4, area: 'A pocas cuadras de la avenida principal',
      meals: 'Desayuno incluido', checkin: '14:00', checkout: '10:00', view: 'patio', photos: [],
      services: ['Wi-Fi gratis', 'Calefacción', 'Vista a la montaña', 'Guardado de equipaje'],
    },
  },
  madrid: {
    firstDeparture: '2027-01-18',
    flight: {
      airline: 'PU', airlineName: 'Plus Ultra', checked: true,
      legs: [
        { segments: [seg('LIM', 'MAD', 'PU 302', 1200, 2250, 690, 'Airbus A330-200')] },
        { segments: [seg('MAD', 'LIM', 'PU 301', 900, 1275, 735, 'Airbus A330-200')] },
      ],
    },
    hotel: {
      title: 'Hotel en Gran Vía', stars: 4, area: 'En el centro, a pasos del metro',
      meals: 'Desayuno buffet', checkin: '15:00', checkout: '12:00', view: 'ciudad', photos: [],
      services: ['Wi-Fi gratis', 'Aire acondicionado', 'Terraza', 'Recepción 24 horas'],
    },
  },
};

export const getPackage = (id) => PACKAGES[id] || PACKAGES.cusco;

/** Rango de fechas en que se puede viajar con el paquete: { from, to }. Nunca empieza antes de hoy. */
export function travelWindow(id) {
  const now = new Date();
  const today = toKey(now);
  const set = getPackage(id).travel;
  if (set) return { from: set.from > today ? set.from : today, to: set.to };
  return { from: today, to: toKey(new Date(now.getFullYear(), now.getMonth() + 3, now.getDate())) };
}

/** Salidas confirmadas del paquete: [{ start, end }]. Solo futuras y dentro del rango para viajar. */
export function packageDepartures(id) {
  const p = getPackage(id);
  const { nights } = getDestination(id);
  const { from, to } = travelWindow(id);
  const dates = p.departures ? [...p.departures].sort() : [];
  if (!p.departures) for (let d = p.firstDeparture; d <= to; d = addDays(d, 14)) dates.push(d);
  return dates.map((start) => ({ start, end: addDays(start, nights) })).filter((d) => d.start > from && d.end <= to);
}

export const ROOM_TYPES = ['Matrimonial', 'Dos camas', 'Triple', 'Familiar'];
export const GROUP = { min: 2, max: 12 }; // personas por reserva ("Grupo 2 – 12" en la página del paquete)

/** Enlace de un paquete con lo elegido: al paso de tours (page 'tours') o al checkout */
export const packageHref = (id, o, page = 'checkout') =>
  `#/${page}?${new URLSearchParams({
    paquete: id, ida: o.start, adt: o.adults, chd: o.children, inf: o.infants, hab: o.room,
    ...(o.tours?.length ? { tours: o.tours.join(',') } : {}),
  })}`;

/** Precio (US$) de una lista de tours para las personas que pagan (los bebés no) */
export const tourPrice = (tours, payers) => tours.reduce((n, t) => n + toUsd(Math.round(t.price / toUsd(1))) * payers, 0);

const toMin = (hhmm) => hhmm.split(':').reduce((h, m) => Number(h) * 60 + Number(m), 0);
const BEFORE = 180; // minutos que se dejan libres antes del vuelo de regreso…
const AFTER = 120; // …después de llegar…
const GAP = 30; // …y entre un tour y otro

/**
 * ¿Se puede hacer este tour ese día del viaje, saliendo a las `tour.time`? Devuelve null si se puede o el motivo si no:
 * se cruza con los vuelos o con otro tour ya agregado (`others`).
 */
export function tourIssue(id, tour, day, others = []) {
  const { flight } = getPackage(id);
  const { nights } = getDestination(id);
  const from = day * 1440 + toMin(tour.time);
  const to = from + tour.hours * 60;
  if (from < flight.legs[0].segments.at(-1).arr + AFTER) return 'A esa hora todavía estás llegando a tu destino.';
  if (to > nights * 1440 + flight.legs[1].segments[0].dep - BEFORE) return 'Se cruza con tu vuelo de regreso.';
  const clash = others.find((o) => {
    const start = o.day * 1440 + toMin(o.time);
    return from < start + o.hours * 60 + GAP && start < to + GAP;
  });
  return clash ? `Se cruza con ${clash.name} (${clash.time},\u00a0${clash.hours}\u00a0h).` : null;
}

/** Salidas que se pueden tomar ese día */
export const tourSlots = (id, tour, day, others) => tourTimes(tour).filter((time) => !tourIssue(id, { ...tour, time }, day, others));

/** La salida para un día: la que se prefiere si se puede; si no, la primera libre */
export const pickTime = (id, tour, day, others, prefer = tour.time) => {
  const slots = tourSlots(id, tour, day, others);
  return slots.includes(prefer) ? prefer : slots[0];
};

/** Días del viaje en que se puede hacer un tour, con el sugerido primero */
export const tourDays = (id, tour, others) =>
  [tour.day, ...Array.from({ length: getDestination(id).nights + 1 }, (_, i) => i).filter((i) => i !== tour.day)].filter((i) => tourSlots(id, tour, i, others).length);

/** Un tour elegido, como va en el enlace: "id.día.hora" (día 0 = llegada; hora 1630 = 16:30) */
export const tourKey = (t) => `${t.id}.${t.day}.${t.time.replace(':', '')}`;

/**
 * Reserva de un paquete a partir de su enlace, con la misma forma que usa el checkout de vuelos
 * (search, found, fare, legs), para que checkout y carrito funcionen igual con los dos.
 */
export function packageBooking(params) {
  const d = getDestination(params.get('paquete'));
  const start = params.get('ida') || '';
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const n = (k, def) => Math.max(0, Number(params.get(k) ?? def) || 0);
  const { flight, hotel } = getPackage(d.id);
  const dates = [start, addDays(start, d.nights)];
  const legs = flight.legs.map((l, i) => {
    const a = l.segments[0];
    const b = l.segments.at(-1);
    return { from: a.from, to: b.to, date: dates[i], dep: a.dep, arr: b.arr, stops: legStops(l), duration: legDuration(l), segments: l.segments };
  });
  const adults = Math.max(1, n('adt', 2));
  const children = n('chd', 0);
  const allTours = getTours(d.id);
  // Cada tour en su día y hora elegidos; si no se puede, en lo primero que esté libre
  const tours = (params.get('tours') || '')
    .split(',')
    .reduce((list, key) => {
      const [tid, day, hhmm] = key.split('.');
      const t = allTours.find((x) => x.id === tid);
      if (!t || list.some((x) => x.id === tid)) return list;
      const free = tourDays(d.id, t, list);
      if (!free.length) return list;
      const pick = free.includes(Number(day)) && day !== undefined ? Number(day) : free[0];
      const time = pickTime(d.id, t, pick, list, hhmm ? `${hhmm.slice(0, 2)}:${hhmm.slice(2)}` : t.time);
      return [...list, { ...t, day: pick, time, date: addDays(start, pick) }];
    }, [])
    .sort((x, y) => x.day - y.day || x.time.localeCompare(y.time));
  return {
    allTours,
    tours,
    toursTotal: tourPrice(tours, adults + children),
    dest: d,
    hotel,
    room: params.get('hab') || ROOM_TYPES[0],
    search: {
      trip: 'round', cabin: 'economy',
      legs: legs.map(({ from, to, date }) => ({ from, to, date })),
      adults, children, infants: n('inf', 0),
    },
    legs,
    found: { airline: flight.airline, airlineName: flight.airlineName, price: d.price },
    fare: { id: 'package', name: 'Paquete', extra: 0 },
  };
}
