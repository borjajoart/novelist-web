// Mejora progresiva: sin JavaScript se ve todo, y los temas, las vistas y las marcas se eligen igual (son solo CSS).

// Destaca la descarga del sistema del visitante.
(() => {
  const platform = (navigator.userAgentData?.platform ?? navigator.platform ?? '').toLowerCase();
  const agent = navigator.userAgent.toLowerCase();
  // El iPad se presenta como un Mac; se distingue por la pantalla táctil. En el móvil no se destaca nada.
  const tablet =
    agent.includes('ipad') ||
    (agent.includes('macintosh') && navigator.maxTouchPoints > 1) ||
    (agent.includes('android') && !agent.includes('mobile'));
  if (!tablet && /iphone|android/.test(agent)) return;
  const system = tablet
    ? 'tableta'
    : platform.includes('mac') || agent.includes('mac os')
      ? 'mac'
      : platform.includes('win') || agent.includes('windows')
        ? 'windows'
        : null;
  if (!system) return;

  const card = document.querySelector(`.descarga[data-sistema="${system}"]`);
  const link = card?.querySelector('a.boton');
  if (!card || !link) return;

  card.classList.add('descarga--recomendada');
  const badge = document.createElement('span');
  badge.className = 'recomendada';
  badge.textContent = {
    tableta: 'Para tu tableta',
    mac: 'Para tu Mac, si tiene chip de Apple',
    windows: 'Para tu ordenador',
  }[system];
  card.prepend(badge);

  // El botón principal lleva directamente a la versión de este sistema.
  const main = document.getElementById('boton-principal');
  if (main) {
    main.href = link.href;
    main.textContent = {
      tableta: 'Instalar en la tableta',
      mac: 'Descargar para Mac',
      windows: 'Descargar para Windows',
    }[system];
  }
})();

// Las marcas de la muestra de estilo aparecen al llegar a ella.
(() => {
  const sample = document.querySelector('.muestra');
  if (!sample || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  sample.classList.add('muestra--pendiente');
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      sample.classList.remove('muestra--pendiente');
      observer.disconnect();
    },
    { threshold: 0.5 },
  );
  observer.observe(sample);
})();

// En la ventana de ejemplo se puede escribir. Nada se guarda ni se envía.
(() => {
  const paper = document.getElementById('demo-texto');
  const count = document.getElementById('demo-palabras');
  const note = document.getElementById('demo-aviso');
  if (!paper || !count || !note) return;
  paper.contentEditable = 'true';
  paper.setAttribute('role', 'textbox');
  paper.setAttribute('aria-multiline', 'true');
  paper.setAttribute('aria-label', 'Escena de ejemplo: puedes escribir aquí');
  paper.spellcheck = false;
  note.textContent = 'Escribe aquí para probar: no se guarda';

  paper.addEventListener('input', () => {
    const words = paper.innerText.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
    count.textContent = words === 1 ? '1 palabra' : `${words} palabras`;
  });
  // Se pega solo el texto, sin formato ni imágenes.
  paper.addEventListener('paste', (e) => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? '');
  });
  paper.addEventListener('drop', (e) => e.preventDefault());
  // El modo concentración destaca el párrafo donde está el cursor.
  document.addEventListener('selectionchange', () => {
    const node = document.getSelection()?.anchorNode;
    if (!node || !paper.contains(node)) return;
    const current = (node instanceof Element ? node : node.parentElement)?.closest('#demo-texto > *');
    for (const p of paper.children) p.classList.toggle('demo__parrafo', p === current);
  });
})();

// Las escenas cambian de sitio para que se vea cuál se mueve. Se puede cambiar de idea a mitad.
(() => {
  const list = document.getElementById('escenas');
  const selector = document.getElementById('orden-selector');
  if (!list || !selector) return;
  selector.hidden = false;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  selector.addEventListener('change', (e) => {
    const order = e.target.value;
    const items = [...list.children];
    const before = new Map(items.map((li) => [li, li.getBoundingClientRect().top]));
    for (const li of items) for (const a of li.getAnimations()) a.cancel();
    items.sort((a, b) => a.dataset[order] - b.dataset[order]);
    list.append(...items);
    if (still.matches) return;
    for (const li of items) {
      const distance = before.get(li) - li.getBoundingClientRect().top;
      if (Math.abs(distance) < 1) continue;
      // La que más viaja pasa por encima de las demás.
      const far = Math.abs(distance) > li.offsetHeight * 1.5;
      li.animate(
        [
          { transform: `translateY(${distance}px)`, zIndex: far ? 1 : 0 },
          { transform: 'none', zIndex: far ? 1 : 0 },
        ],
        { duration: 450, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
      );
    }
  });
})();
