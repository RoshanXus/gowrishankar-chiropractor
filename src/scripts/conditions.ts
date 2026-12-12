// "Tap where it hurts": the condition buttons drive the info card, the still spine and (when loaded) the 3D spine.
// Works without the 3D model and without animation. Words come from the page (either language).
interface Item { name: string; where: string; feels: string; region: string; href: string }

export function initConditions(): () => void {
  const root = document.querySelector<HTMLElement>('[data-conditions]');
  const dataEl = document.getElementById('conditions-data');
  if (!root || !dataEl) return () => {};
  const items: Item[] = JSON.parse(dataEl.textContent || '[]');
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cond-btn]'));
  const card = root.querySelector<HTMLElement>('[data-cond-card]');
  const poster = root.querySelector<SVGElement>('[data-spine-poster]');

  const select = (i: number) => {
    const c = items[i];
    if (!c) return;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    // Phones: keep the chosen chip visible in its row (without moving the page), and let the card
    // signal the change with a short fade so the spine, chip and card read as one action.
    const list = buttons[i].parentElement;
    if (list && list.scrollWidth > list.clientWidth) {
      const b = buttons[i];
      list.scrollTo({ left: b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    }
    card?.classList.remove('is-updating');
    void card?.offsetWidth;
    card?.classList.add('is-updating');
    if (card) {
      card.querySelector('[data-cond-name]')!.textContent = c.name;
      card.querySelector('[data-cond-where]')!.textContent = c.where;
      card.querySelector('[data-cond-feels]')!.textContent = c.feels;
      const link = card.querySelector<HTMLAnchorElement>('[data-cond-link]')!;
      link.href = c.href;
      link.dataset.title = c.name;
    }
    poster?.querySelectorAll('[data-region]').forEach((g) => {
      const r = g.getAttribute('data-region');
      g.classList.toggle('is-lit', r === c.region || (c.region === 'sacral' && r === 'lower'));
    });
    const stage = root.querySelector<HTMLElement>('[data-spine-stage]');
    if (stage) stage.dataset.region = c.region;
    window.dispatchEvent(new CustomEvent('spine:region', { detail: c.region }));
  };

  const handlers = buttons.map((b, i) => {
    const h = () => select(i);
    b.addEventListener('click', h);
    return h;
  });

  // Start with the pre-selected chip in view on phones.
  const pressed = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
  const row = pressed?.parentElement;
  if (pressed && row && row.scrollWidth > row.clientWidth) row.scrollLeft = pressed.offsetLeft - (row.clientWidth - pressed.offsetWidth) / 2;

  return () => buttons.forEach((b, i) => b.removeEventListener('click', handlers[i]));
}
