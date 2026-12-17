/**
 * Barra de estado simulada (hora, señal, wifi, batería).
 * Solo se ve en modo marco; en el celular real la dibuja el sistema operativo.
 * El CSS de cada plataforma la distribuye al estilo iOS o Android.
 */

const SIGNAL =
  '<svg class="sb-signal" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>';
const WIFI =
  '<svg class="sb-wifi" viewBox="0 0 16 12"><path d="M8 11.6 5.7 9.2a3.3 3.3 0 0 1 4.6 0zM3.3 6.9a6.6 6.6 0 0 1 9.4 0l-1.5 1.5a4.5 4.5 0 0 0-6.4 0zM.9 4.5a10 10 0 0 1 14.2 0l-1.5 1.5a7.9 7.9 0 0 0-11.2 0z"/></svg>';
const BATTERY =
  '<svg class="sb-battery" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2.2"/><path d="M25 4.5v4a2.1 2.1 0 0 0 0-4z" opacity=".45"/></svg>';

function currentTime() {
  const now = new Date();
  return `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function renderStatusBar(el) {
  el.innerHTML = `
    <span class="sb-time">${currentTime()}</span>
    <span class="sb-gap"></span>
    <span class="sb-icons">${SIGNAL}${WIFI}${BATTERY}</span>`;

  const time = el.querySelector('.sb-time');
  setInterval(() => (time.textContent = currentTime()), 15000);
}
