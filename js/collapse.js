/**
 * collapse.js — Abre y cierra bloques desplegables con una animación suave
 * (alto + opacidad), en lugar de aparecer y desaparecer de golpe.
 *
 *  · reveal(el, true | false)   muestra u oculta un elemento que usa el atributo hidden
 *  · animateDetails(root)       anima los <details> que haya dentro de root (preguntas frecuentes)
 *
 * Si el usuario pidió reducir el movimiento en su sistema, se muestra/oculta sin animar.
 */

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const OPEN = { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
const CLOSE = { duration: 220, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

/** Fotogramas de "cerrado" a "abierto" para el alto real del elemento (con su relleno) */
function frames(el) {
  const cs = getComputedStyle(el);
  return [
    { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, transform: 'translateY(-4px)' },
    { height: `${el.offsetHeight}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: 'none' },
  ];
}

export function reveal(el, show) {
  if (!el) return;
  const target = Boolean(show);
  // Ya está (o va camino a estar) como se pide: nada que hacer
  if ((el._collapseTarget ?? !el.hidden) === target) return;
  el._collapseTarget = target;

  // Si estaba a medio animar, se parte desde donde quedó
  const from = el._collapseAnim ? el.offsetHeight : null;
  el._collapseAnim?.cancel();

  // Sin animación si se pidió menos movimiento o si el bloque no se ve (p. ej. dentro de una sección cerrada)
  const offscreen = !el.isConnected || !el.parentElement || el.parentElement.getClientRects().length === 0;
  if (reduce.matches || offscreen) {
    el.hidden = !target;
    el._collapseAnim = null;
    return;
  }

  el.hidden = false;
  const kf = frames(el);
  if (from !== null) kf[target ? 0 : 1].height = `${from}px`;
  el.style.overflow = 'hidden';
  const anim = el.animate(target ? kf : [...kf].reverse(), target ? OPEN : CLOSE);
  el._collapseAnim = anim;
  anim.onfinish = () => {
    el.style.overflow = '';
    el._collapseAnim = null;
    if (!target) el.hidden = true;
  };
}

/** Anima los <details>: al abrir crece el contenido; al cerrar se encoge y recién ahí se cierra */
export function animateDetails(root) {
  root.querySelectorAll('details').forEach((d) => {
    const summary = d.querySelector('summary');
    const body = [...d.children].filter((c) => c !== summary);
    if (!summary || !body.length) return;
    summary.addEventListener('click', (e) => {
      if (reduce.matches) return;
      e.preventDefault();
      const opening = !d.open || d.classList.contains('is-closing');
      body.forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
      if (opening) {
        d.classList.remove('is-closing');
        d.open = true;
        body.forEach((b) => b.animate(frames(b), OPEN));
      } else {
        d.classList.add('is-closing');
        const anims = body.map((b) => b.animate([...frames(b)].reverse(), CLOSE));
        anims[0].onfinish = () => {
          if (!d.classList.contains('is-closing')) return;
          d.classList.remove('is-closing');
          d.open = false;
        };
      }
    });
  });
}
