/**
 * session.js — Sesión simulada: con cuenta (datos del perfil) o como invitado.
 *  · "Cerrar sesión" en el Perfil deja la app como invitado.
 *  · Al pasar de las tarifas al checkout, el invitado ve el modal de inicio de sesión (opcional).
 * Se guarda en localStorage (mvdv.sesion): 'in' | 'out'. Por defecto, con sesión.
 */
const KEY = 'mvdv.sesion';

export const isLoggedIn = () => localStorage.getItem(KEY) !== 'out';

export function setLoggedIn(on) {
  localStorage.setItem(KEY, on ? 'in' : 'out');
  window.dispatchEvent(new CustomEvent('mvdv:session'));
}
