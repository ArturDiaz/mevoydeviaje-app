/**
 * sheet.js — Hojas que se deslizan desde abajo, dentro de la pantalla del celular.
 *
 *   const sheet = openSheet({
 *     title: 'Pasajeros',
 *     body: '<p>…</p>',          // HTML del contenido
 *     full: false,               // true = ocupa toda la pantalla
 *     footer: '<button…>',       // HTML opcional fijo abajo
 *     onMount: (el) => {},       // para agregar eventos al contenido
 *   });
 *   sheet.close();
 */
import { icon } from '../js/icons.js';

export function openSheet({ title, body = '', footer = '', full = false, onMount, onClose } = {}) {
  const screen = document.getElementById('screen');
  const layer = document.createElement('div');
  layer.className = `sheet-layer${full ? ' sheet-layer--full' : ''}`;
  layer.innerHTML = `
    <div class="sheet-backdrop" data-sheet-close></div>
    <section class="sheet${full ? ' sheet--full' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
      ${full ? '' : '<span class="sheet__grabber" aria-hidden="true"></span>'}
      <header class="sheet__head">
        <h2 class="sheet__title">${title}</h2>
        <button type="button" class="sheet__close" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
      </header>
      <div class="sheet__body">${body}</div>
      ${footer ? `<footer class="sheet__foot">${footer}</footer>` : ''}
    </section>`;

  screen.appendChild(layer);
  screen.classList.add('has-sheet');
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-open')));

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    layer.classList.remove('is-open');
    const done = () => {
      layer.remove();
      if (!screen.querySelector('.sheet-layer')) screen.classList.remove('has-sheet');
    };
    layer.querySelector('.sheet').addEventListener('transitionend', done, { once: true });
    setTimeout(done, 450); // por si no hay transición
    onClose?.();
  };

  layer.addEventListener('click', (e) => {
    if (e.target.closest('[data-sheet-close]')) close();
  });

  // Si se cambia de página con la hoja abierta, se cierra
  window.addEventListener('hashchange', close, { once: true });

  const api = { el: layer.querySelector('.sheet'), body: layer.querySelector('.sheet__body'), close };
  onMount?.(api.el, api);
  return api;
}

/** Mensaje breve en la parte inferior de la pantalla. */
export function toast(message, { type = 'info', duration = 2600 } = {}) {
  const screen = document.getElementById('screen');
  screen.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `${icon(type === 'error' ? 'help' : 'check')}<span>${message}</span>`;
  screen.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-visible')));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 350);
  }, duration);
}
