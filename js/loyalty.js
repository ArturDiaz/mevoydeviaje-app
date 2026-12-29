// =====================================================================
// loyalty.js — Programa de puntos "Viajeros MVDV" (demo) + cupones exclusivos de la app.
// El saldo y el historial se guardan en localStorage para que el demo "recuerde"
// lo ganado o canjeado. ?puntos=reset en la URL vuelve al estado inicial.
// =====================================================================
import { formatPrice } from './data.js';

const KEY = 'mvdv.puntos';

// Reglas del programa
export const EARN_PER_USD = 1; // 1 punto por cada US$ 1
export const APP_MULTIPLIER = 2; // los puntos solo existen en la app: 2 puntos por cada US$ 1 (sin mensaje de "dobles")
export const PTS_PER_USD = 100; // 100 puntos = US$ 1 de descuento
export const MIN_REDEEM = 500; // se canjea desde 500 puntos

// Niveles: se calculan con los puntos ganados en los últimos 12 meses
export const LEVELS = [
  { id: 'explorer', name: 'Explorador', from: 0, color: '#0ea5e9', perks: [`1 punto por cada ${formatPrice(1)}`, 'Puntos en cada compra en la app', 'Ofertas antes que nadie'] },
  { id: 'gold', name: 'Viajero Gold', from: 2000, color: '#d4a017', perks: ['Todo lo de Explorador', '+10% de puntos en cada compra', 'Asesor por WhatsApp prioritario'] },
  { id: 'platinum', name: 'Viajero Platinum', from: 6000, color: '#7c3aed', perks: ['Todo lo de Gold', '+25% de puntos en cada compra', 'Un cambio de fecha sin costo al año', 'Maleta de 23 kg de regalo al año'] },
];

// Premios del catálogo
export const REWARDS = [
  { id: 'usd10', icon: 'tag', title: `${formatPrice(10)} de descuento`, sub: 'En tu próximo vuelo o paquete', pts: 1000, c: 'var(--brand)' },
  { id: 'transfer', icon: 'bus', title: 'Traslado aeropuerto–hotel', sub: 'En Cusco, Cartagena o Punta Cana', pts: 2000, c: 'var(--c-green)' },
  { id: 'plus', icon: 'star', title: 'Sube a tarifa Light', sub: 'Equipaje de mano y asiento incluidos', pts: 3000, c: '#f59e0b' },
  { id: 'bag', icon: 'luggage', title: 'Maleta de 23 kg', sub: 'Un tramo, vuelos nacionales', pts: 4500, c: 'var(--c-violet)' },
];

const SEED = {
  balance: 2450,
  year: 3200, // ganados en 12 meses (define el nivel)
  history: [
    { date: '2026-11-28', label: 'Compra · Arequipa (MVD-52118)', pts: 540, app: true },
    { date: '2026-10-15', label: 'Canje · {$10} de descuento', pts: -1000 },
    { date: '2026-09-02', label: 'Compra · Cusco · Machu Picchu (MVD-48291)', pts: 1380, app: true },
    { date: '2026-07-20', label: 'Bono de bienvenida a la app', pts: 500 },
    { date: '2026-06-11', label: 'Compra · Punta Cana (MVD-50417)', pts: 1030 },
  ],
};

function read() {
  if (new URLSearchParams(location.search).get('puntos') === 'reset') localStorage.removeItem(KEY);
  try {
    return JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED);
  } catch {
    return structuredClone(SEED);
  }
}
const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));

export const points = () => read();

export function levelOf(year = read().year) {
  let i = 0;
  LEVELS.forEach((l, n) => year >= l.from && (i = n));
  const next = LEVELS[i + 1] || null;
  return {
    level: LEVELS[i],
    next,
    missing: next ? next.from - year : 0,
    progress: next ? (year - LEVELS[i].from) / (next.from - LEVELS[i].from) : 1,
  };
}

/** Puntos que da una compra en la app (+bono del nivel) */
export function pointsFor(usd) {
  const bonus = { explorer: 0, gold: 0.1, platinum: 0.25 }[levelOf().level.id];
  return Math.round(usd * EARN_PER_USD * APP_MULTIPLIER * (1 + bonus));
}

/** Cuánto se puede descontar con los puntos (múltiplos de 100, sin pasar el total) */
export function redeemable(totalUsd, balance = read().balance) {
  if (balance < MIN_REDEEM) return { pts: 0, usd: 0 };
  const usd = Math.min(Math.floor(balance / PTS_PER_USD), Math.floor(totalUsd * 0.5)); // hasta 50% del total
  return { pts: usd * PTS_PER_USD, usd };
}

export const ptsToUsd = (pts) => formatPrice(Math.floor(pts / PTS_PER_USD));
export const fmtPts = (n) => n.toLocaleString('es-PE');

function add(label, pts, extra = {}) {
  const s = read();
  s.balance = Math.max(0, s.balance + pts);
  if (pts > 0) s.year += pts;
  s.history.unshift({ date: new Date().toISOString().slice(0, 10), label, pts, ...extra });
  save(s);
  return s;
}
export const earnPoints = (label, pts) => add(label, pts, { app: true });
export const spendPoints = (label, pts) => add(label, -pts);

// ---------------------------------------------------------------- Cupones exclusivos de la app
export const APP_COUPONS = [
  { code: 'APPVIAJA', title: '5% de descuento', cap: `5%, hasta ${formatPrice(30)}`, sub: `Vuelos y paquetes · tope ${formatPrice(30)}`, calc: (t) => Math.min(30, Math.round(t * 0.05)), auto: true },
  { code: 'PRIMERAAPP', title: `${formatPrice(20)} en tu primera compra`, sub: `Compras desde ${formatPrice(300)}`, calc: (t) => (t >= 300 ? 20 : 0) },
];
export const findCoupon = (code) => APP_COUPONS.find((c) => c.code === String(code || '').trim().toUpperCase());
