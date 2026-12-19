// =====================================================================
// alerts.js — Alertas de precio y notificaciones (demo) de la campanita.
// Se guardan en localStorage; ?alertas=reset en la URL vuelve al estado inicial.
// =====================================================================
const A_KEY = 'mvdv.alertas';
const N_KEY = 'mvdv.notifs';

// Alertas de ejemplo: el historial son los precios más bajos de los últimos días
const SEED_ALERTS = [
  { id: 'a1', from: 'LIM', to: 'CUZ', trip: 'round', d1: '2027-02-12', d2: '2027-02-15', adults: 1, on: true, history: [129, 126, 131, 118, 112, 104, 98] },
  { id: 'a2', from: 'LIM', to: 'MIA', trip: 'round', d1: '2027-03-05', d2: '2027-03-14', adults: 2, on: true, history: [541, 548, 539, 552, 560, 556, 571] },
  { id: 'a3', from: 'LIM', to: 'CTG', trip: 'round', d1: '2027-04-08', d2: '2027-04-15', adults: 2, on: false, history: [389, 385, 392, 380, 377, 377, 374] },
];

const SEED_NOTIFS = [
  { id: 'n1', type: 'price', title: 'Bajó el precio a Cusco', body: 'Lima → Cusco ahora desde {$98} (−24% desde que creaste la alerta).', when: 'Hace 2 h', href: '#/alertas?tab=alertas', unread: true },
  { id: 'n2', type: 'checkin', title: 'Check-in abierto: Arequipa', body: 'Tu vuelo LA 2101 sale mañana. Haz tu check-in en latam.com.', when: 'Hace 5 h', href: '#/viaje?code=MVD-52118', unread: true },
  { id: 'n3', type: 'coupon', title: 'Cupón exclusivo de la app', body: 'Con APPVIAJA tienes 5% extra en vuelos y paquetes. Se aplica solo al pagar.', when: 'Ayer', href: '#/info?doc=promos', unread: true },
  { id: 'n4', type: 'points', title: 'Sumaste 540 puntos', body: 'Por tu compra a Arequipa. Comprando en la app ganas el doble.', when: '28 nov', href: '#/puntos', unread: false },
  { id: 'n5', type: 'price', title: 'Subió el precio a Miami', body: 'Lima → Miami ahora desde {$571} (+6%). Te avisamos si vuelve a bajar.', when: '25 nov', href: '#/alertas?tab=alertas', unread: false },
];

function load(key, seed) {
  if (new URLSearchParams(location.search).get('alertas') === 'reset') {
    localStorage.removeItem(A_KEY);
    localStorage.removeItem(N_KEY);
  }
  try {
    return JSON.parse(localStorage.getItem(key)) || structuredClone(seed);
  } catch {
    return structuredClone(seed);
  }
}

export const alerts = () => load(A_KEY, SEED_ALERTS);
export const saveAlerts = (list) => localStorage.setItem(A_KEY, JSON.stringify(list));
export const notifs = () => load(N_KEY, SEED_NOTIFS);
export const saveNotifs = (list) => localStorage.setItem(N_KEY, JSON.stringify(list));
export const unreadCount = () => notifs().filter((n) => n.unread).length;

/** La misma búsqueda (ruta, fechas y adultos) ya tiene alerta */
const sameSearch = (a, s) =>
  a.from === s.legs[0].from && a.to === s.legs[0].to && a.d1 === s.legs[0].date && (a.d2 || '') === (s.legs[1]?.date || '') && a.adults === s.adults;

export const alertFor = (search) => alerts().find((a) => sameSearch(a, search));

export function addAlert(search, price) {
  const list = alerts();
  const a = {
    id: `a${Date.now()}`,
    from: search.legs[0].from,
    to: search.legs[0].to,
    trip: search.trip === 'round' ? 'round' : 'oneway',
    d1: search.legs[0].date,
    d2: search.trip === 'round' ? search.legs[1]?.date : '',
    adults: search.adults,
    on: true,
    history: [price],
  };
  list.unshift(a);
  saveAlerts(list);
  return a;
}
export function removeAlert(id) {
  saveAlerts(alerts().filter((a) => a.id !== id));
}

/** Búsqueda (para #/resultados) que corresponde a una alerta */
export function alertSearchHash(a) {
  const legs = [`${a.from}-${a.to}-${a.d1}`, ...(a.d2 ? [`${a.to}-${a.from}-${a.d2}`] : [])].join('_');
  return `#/resultados?${new URLSearchParams({ trip: a.d2 ? 'round' : 'oneway', legs, adt: a.adults, chd: 0, inf: 0, cabin: 'economy' })}`;
}

/** Pinta la campanita del inicio: punto rojo si hay notificaciones sin leer */
export function paintBell(root = document) {
  root.querySelectorAll('[data-bell] .badge-dot').forEach((d) => (d.hidden = unreadCount() === 0));
}
