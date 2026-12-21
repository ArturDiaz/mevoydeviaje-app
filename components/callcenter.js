/**
 * Call center (simulado: no se hace la llamada). Hoja con el horario, "Llamar" y la opción del asistente.
 * Se usa en Perfil (Soporte) y en la pantalla de compra terminada.
 */
import { openSheet, toast } from './sheet.js';
import { icon } from '../js/icons.js';
import { openAssistant } from './assistant.js';

export function openCallCenter() {
  openSheet({
    title: 'Call center',
    body: `
      <div class="cc">
        <span class="cc__icon">${icon('headset')}</span>
        <p class="cc__lead">Te atendemos las <b>24 horas</b>, todos los días, para cambios, reclamos y dudas de tu viaje.</p>
        <button type="button" class="btn btn--block" data-call>${icon('headset')}Llamar al call center</button>
        <button type="button" class="btn btn--block btn--ghost" data-ai>${icon('sparkle')}Mejor pregúntale al asistente</button>
      </div>`,
    onMount(el, sheet) {
      el.querySelector('[data-call]').addEventListener('click', () => toast('Simulación: aquí se abriría la llamada'));
      el.querySelector('[data-ai]').addEventListener('click', () => {
        sheet.close();
        openAssistant();
      });
    },
  });
}
