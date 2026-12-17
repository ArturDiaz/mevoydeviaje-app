import { destinations, formatPrice, getDestination } from '../js/data.js';
import { favButton, mediaArt } from '../components/cards.js';

export function init(view, params) {
  const d = getDestination(params.get('id')) || destinations[0];
  const $ = (sel) => view.querySelector(sel);

  const hero = $('#hero');
  hero.style.setProperty('--c1', d.colors[0]);
  hero.style.setProperty('--c2', d.colors[1]);
  if (d.image) {
    // Ruta absoluta: dentro de una variable CSS, url() se resolvería respecto a la hoja de estilos
    hero.style.setProperty('--img', `url('${new URL(d.image, document.baseURI).href}')`);
    hero.classList.add('has-img');
  }
  hero.insertAdjacentHTML('afterbegin', mediaArt(d));

  $('#fav-slot').outerHTML = favButton(d).replace('class="fav', 'class="round-btn fav');
  $('#d-tag').textContent = d.tag;
  $('#d-name').textContent = d.name;
  $('#d-country').textContent = `${d.country} · ${d.summary}`;
  $('#d-rating').textContent = `${d.rating} (${d.reviews.toLocaleString('en-US')})`;
  $('#d-duration').textContent = d.duration;
  $('#d-desc').textContent = d.description;
  $('#d-price').textContent = formatPrice(d.price);

  document.title = `${d.name} · Mockup`;
}
