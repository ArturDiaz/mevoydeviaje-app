/**
 * Barra de pestañas principal.
 *  · iOS vertical    → tab bar inferior translúcida
 *  · iOS horizontal  → tab bar compacta (icono y texto lado a lado)
 *  · Android vertical   → navigation bar Material 3 con indicador
 *  · Android horizontal → navigation rail a la izquierda
 * Para agregar una pestaña: añade un objeto aquí y su archivo en pages/.
 */
import { icon } from '../js/icons.js';

export const TABS = [
  { id: 'inicio', label: 'Inicio', icon: 'home' },
  { id: 'explorar', label: 'Ofertas', icon: 'offer' },
  { id: 'viajes', label: 'Mis viajes', icon: 'suitcase' },
  { id: 'perfil', label: 'Perfil', icon: 'user' },
];

let tabBarEl;

export function renderTabBar(el) {
  tabBarEl = el;
  el.innerHTML = TABS.map(
    (t) => `
      <a class="tab" href="#/${t.id}" data-tab="${t.id}">
        <span class="tab__icon">${icon(t.icon)}</span>
        <span class="tab__label">${t.label}</span>
      </a>`,
  ).join('');
}

export function setActiveTab(id) {
  tabBarEl?.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.tab === id;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
}
