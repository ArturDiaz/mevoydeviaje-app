import { bindCartBadge } from '../js/cart.js';
import { isLoggedIn } from '../js/session.js';
import { toUsd, destinations, formatPrice, getDestination, user } from '../js/data.js';
import { offersByType } from '../js/offers.js';
import { flightCard, mediaStyle, mediaArt } from '../components/cards.js';

export function init(view) {
  bindCartBadge(view); // número del carrito (reservas pendientes)

  const hour = new Date().getHours();
  const saludo = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  view.querySelector('#greeting').textContent = isLoggedIn() ? `${saludo}, ${user.firstName}` : saludo; // invitado: sin nombre

  // Lámina 1: cuenta regresiva real hasta el domingo
  const daysLeft = (7 - new Date().getDay()) % 7;
  view.querySelector('#promo-ends').textContent =
    daysLeft === 0 ? 'termina hoy' : daysLeft === 1 ? 'termina mañana' : `termina en ${daysLeft} días`;
  // Lámina 2: cuota mensual del paquete más barato en 12 cuotas sin intereses
  const cheapest = Math.min(...destinations.map((d) => d.price));
  view.querySelector('#promo-monthly').textContent = formatPrice(toUsd(Math.ceil(cheapest / toUsd(1) / 12)));
  promoCarousel(view);

  // Ofertas de la web: internacionales arriba, nacionales debajo
  view.querySelector('#featured').innerHTML = offersByType('internacional').map((o) => flightCard(o)).join('');
  view.querySelector('#national').innerHTML = offersByType('nacional').map((o) => flightCard(o)).join('');

  const next = getDestination('cusco');
  const media = view.querySelector('#next-trip-media');
  media.outerHTML = `<span class="list-card__media media${next.image ? ' has-img' : ''}" ${mediaStyle(next)}>${mediaArt(next)}</span>`;
}

/**
 * Carrusel de banners: se desliza con el dedo (o el mouse en el simulador), tiene puntos
 * indicadores y avanza solo cada 5 s. Se pausa un momento cuando el usuario lo toca.
 */
function promoCarousel(view) {
  const track = view.querySelector('#promo-track');
  const dotsEl = view.querySelector('#promo-dots');
  const slides = [...track.children];
  const INTERVAL = 5000;

  dotsEl.innerHTML = slides
    .map((_, i) => `<button type="button" aria-label="Ver promoción ${i + 1}"></button>`)
    .join('');
  const dots = [...dotsEl.children];

  const current = () => {
    const step = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
    return Math.round(track.scrollLeft / step);
  };
  const paint = () => {
    const i = current();
    dots.forEach((d, j) => d.setAttribute('aria-current', String(i === j)));
  };
  const go = (i) => track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });

  track.addEventListener('scroll', paint, { passive: true });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  paint();

  // Avance automático (no si el usuario prefiere menos movimiento)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let pausedUntil = 0;
  const pause = () => (pausedUntil = Date.now() + INTERVAL * 2);
  track.addEventListener('pointerdown', pause);
  dotsEl.addEventListener('click', pause);
  const timer = setInterval(() => {
    if (!track.isConnected) return clearInterval(timer); // ya se salió de Inicio
    if (Date.now() < pausedUntil || document.hidden) return;
    go((current() + 1) % slides.length);
  }, INTERVAL);
}
