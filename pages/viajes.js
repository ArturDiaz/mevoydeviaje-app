export function init(view) {
  // Fotos de cabecera (data-photo): ruta absoluta para que la variable CSS la encuentre
  view.querySelectorAll('[data-photo]').forEach((el) => {
    el.style.setProperty('--img', `url('${new URL(el.dataset.photo, document.baseURI).href}')`);
    el.classList.add('has-img');
  });

  const tabs = view.querySelectorAll('.segmented [data-panel]');

  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      view.querySelectorAll('[data-panel-id]').forEach((panel) => {
        panel.hidden = panel.dataset.panelId !== tab.dataset.panel;
      });
    }),
  );
}
