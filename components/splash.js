// =====================================================================
// splash.js — Pantalla de arranque: fondo azul de marca a pantalla completa,
// el isotipo aparece con un pequeño rebote, luego el logotipo y se desvanece.
// Solo una vez por sesión (sessionStorage): al navegar o recargar ya no sale;
// en una pestaña nueva del mockup vuelve a salir una vez.
// Dura ~1,6 s (más 0,9 s de salida: la esfera azul sube y sale) y se puede saltar tocándola.
// =====================================================================
const KEY = 'mvdv.splash';

export function showSplash(screen) {
  if (sessionStorage.getItem(KEY)) return;
  sessionStorage.setItem(KEY, '1');

  const base = document.baseURI;
  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <span class="splash__ring"></span>
    <span class="splash__ring splash__ring--2"></span>
    <div class="splash__brand">
      <span class="splash__icon"><img src="${new URL('img/logo-mvdv-blanco-new.png', base).href}" alt="" width="533" height="77" /></span>
      <span class="splash__word"><img src="${new URL('img/logo-mvdv-blanco-new.png', base).href}" alt="" width="228" height="33" /></span>
    </div>
    <span class="splash__bar"><i></i></span>`;
  screen.append(el);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    el.classList.add('is-leaving');
    el.addEventListener('animationend', (e) => e.target === el && el.remove());
    setTimeout(() => el.remove(), 1100); // por si no corre la animación
  };
  setTimeout(close, reduce ? 500 : 1600);
  el.addEventListener('click', close);
}
