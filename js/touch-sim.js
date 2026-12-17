/**
 * touch-sim.js — Simula el tacto del celular con el mouse (solo en modo marco).
 *
 *  · Clic y arrastrar desplaza la pantalla, igual que un dedo (vertical y horizontal).
 *  · Al soltar, el desplazamiento sigue con inercia y se frena poco a poco.
 *  · Si arrastraste, no se dispara el clic (no abre la tarjeta que tocaste).
 *  · El cursor es un círculo que representa la yema del dedo.
 * La rueda del mouse sigue funcionando normalmente.
 */

const THRESHOLD = 6; // px que hay que mover antes de considerarlo arrastre
const FRICTION = 0.95; // desaceleración de la inercia por cuadro (60 fps)
const MIN_SPEED = 0.02; // px/ms por debajo de la cual se detiene

function canScroll(el, axis) {
  const style = getComputedStyle(el);
  if (axis === 'y') {
    return /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
  }
  return /(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1;
}

function findScroller(start, root, axis) {
  for (let el = start; el && el !== root.parentElement; el = el.parentElement) {
    if (el instanceof Element && canScroll(el, axis)) return el;
  }
  return null;
}

export function enableTouchSimulation(screen) {
  let drag = null; // estado del arrastre en curso
  let momentum = 0; // id de requestAnimationFrame de la inercia

  const stopMomentum = () => {
    cancelAnimationFrame(momentum);
    momentum = 0;
  };

  screen.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;

    stopMomentum();
    screen.classList.add('is-pressing');
    drag = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      target: e.target,
      scroller: null,
      axis: null,
      moved: false,
      samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }],
    };
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerType !== 'mouse') return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    // Decide el eje cuando el movimiento supera el umbral
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < THRESHOLD) return;
      const primary = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      const secondary = primary === 'x' ? 'y' : 'x';
      drag.axis = primary;
      drag.scroller = findScroller(drag.target, screen, primary);
      if (!drag.scroller) {
        drag.axis = secondary;
        drag.scroller = findScroller(drag.target, screen, secondary);
      }
      drag.moved = true;
      screen.classList.add('is-dragging');
      if (drag.scroller) {
        drag.snap = drag.scroller.style.scrollSnapType;
        drag.scroller.style.scrollSnapType = 'none'; // el "snap" pelearía con el arrastre
        drag.scroller.style.scrollBehavior = 'auto';
      }
    }

    if (drag.scroller) {
      // La escala del marco hace que 1 px del mouse no sea 1 px de la pantalla
      const scale = screen.getBoundingClientRect().width / screen.offsetWidth || 1;
      if (drag.axis === 'y') drag.scroller.scrollTop -= (e.clientY - drag.lastY) / scale;
      else drag.scroller.scrollLeft -= (e.clientX - drag.lastX) / scale;
    }

    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    if (drag.samples.length > 6) drag.samples.shift();
  });

  const end = (e) => {
    if (!drag) return;
    screen.classList.remove('is-pressing', 'is-dragging');
    const { scroller, axis, moved, samples, snap } = drag;
    drag = null;
    if (!moved) return;

    // Evita que el arrastre termine "haciendo clic" en lo que estaba debajo.
    // El clic llega justo después de soltar; si no llega, el bloqueo se retira solo.
    const blockClick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener('click', blockClick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', blockClick, { capture: true }), 0);

    if (!scroller) return;

    // Velocidad con las últimas muestras (≈ últimos 100 ms)
    const now = e.timeStamp;
    const recent = samples.filter((s) => now - s.t < 100);
    const first = recent[0] || samples[0];
    const last = samples[samples.length - 1];
    const dt = Math.max(16, last.t - first.t);
    const scale = screen.getBoundingClientRect().width / screen.offsetWidth || 1;
    let velocity = -((axis === 'y' ? last.y - first.y : last.x - first.x) / dt) / scale;

    // Al terminar, acomoda el carrusel en la tarjeta más cercana (como el snap nativo)
    const restoreSnap = () => {
      scroller.style.scrollSnapType = snap || '';
      scroller.style.scrollBehavior = '';
      if (getComputedStyle(scroller).scrollSnapType === 'none') return;

      const cs = getComputedStyle(scroller);
      const pad = parseFloat(axis === 'y' ? cs.scrollPaddingTop : cs.scrollPaddingLeft) || 0;
      const current = axis === 'y' ? scroller.scrollTop : scroller.scrollLeft;
      const box = scroller.getBoundingClientRect();
      let best = current;
      let bestDist = Infinity;
      for (const child of scroller.children) {
        const r = child.getBoundingClientRect();
        const offset = axis === 'y' ? (r.top - box.top) / scale : (r.left - box.left) / scale;
        const target = Math.max(0, current + offset - pad);
        const dist = Math.abs(target - current);
        if (dist < bestDist) {
          bestDist = dist;
          best = target;
        }
      }
      // El final del carrusel también cuenta como posición válida
      const max = axis === 'y' ? scroller.scrollHeight - scroller.clientHeight : scroller.scrollWidth - scroller.clientWidth;
      if (Math.abs(max - current) < bestDist) best = max;

      scroller.scrollTo({ [axis === 'y' ? 'top' : 'left']: best, behavior: 'smooth' });
    };

    if (Math.abs(velocity) < MIN_SPEED * 4) {
      restoreSnap();
      return;
    }

    let prev = performance.now();
    const step = (t) => {
      const elapsed = Math.min(32, t - prev);
      prev = t;
      const delta = velocity * elapsed;
      if (axis === 'y') scroller.scrollTop += delta;
      else scroller.scrollLeft += delta;
      velocity *= Math.pow(FRICTION, elapsed / 16.67);
      if (Math.abs(velocity) > MIN_SPEED) momentum = requestAnimationFrame(step);
      else {
        momentum = 0;
        restoreSnap();
      }
    };
    momentum = requestAnimationFrame(step);
  };

  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // Que las imágenes y enlaces no se "arrastren" como archivos
  screen.addEventListener('dragstart', (e) => e.preventDefault());

  // La rueda detiene la inercia en curso
  screen.addEventListener('wheel', stopMomentum, { passive: true });
}
