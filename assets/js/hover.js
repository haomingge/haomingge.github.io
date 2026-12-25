/*
 * A card that follows the pointer through a list, from entry to entry, its edge is lit up next to the pointer.
 * A click floods the entry with ink, the look of the selected ones, then the page is opened.
 */
(() => {
  const ROOMS = {
    '#sidebar': 'ul a, .docs-posts a',
    '.post-content': '.docs-list a, #archives li'
  };

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FLOOD = 280; /* ms, as long as the animation `ink` */

  Object.keys(ROOMS).forEach(name => {
    const room = document.querySelector(name), entries = ROOMS[name];
    if (!room || !room.querySelector(entries)) return;

    const card = document.createElement('i');
    card.className = 'follow-card';
    room.classList.add('follow-room');
    card.setAttribute('aria-hidden', 'true');
    room.append(card);
    let shown = null;

    /* where the pointer is, counted from the corner of something */
    const light = (thing, e) => {
      const box = thing.getBoundingClientRect();
      thing.style.setProperty('--x', `${e.clientX - box.left}px`);
      thing.style.setProperty('--y', `${e.clientY - box.top}px`);
    };

    const hide = () => {
      shown = null;
      card.classList.remove('shown');
    };

    const dry = () => room.querySelectorAll('.inked').forEach(entry => entry.classList.remove('inked'));

    const show = entry => {
      /* in the sidebar the visible part of a link is inside of it, and the selected one has its own mark */
      const part = room.id === 'sidebar' ? entry.firstElementChild : entry;
      const a = room.getBoundingClientRect(), b = part.getBoundingClientRect();
      const jump = !shown && getComputedStyle(card).opacity < 0.1;
      if (jump) card.style.transition = 'none';
      card.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top + room.scrollTop}px)`;
      card.style.width = `${b.width}px`;
      card.style.height = `${b.height}px`;
      if (jump) {
        card.getBoundingClientRect(); /* appear right there, without a way */
        card.style.transition = '';
      }
      card.classList.add('shown');
      shown = entry;
    };

    room.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const entry = e.target.closest(entries);
      if (!entry || entry.hasAttribute('aria-current')) hide();
      else if (entry !== shown) show(entry);
    });
    room.addEventListener('pointermove', e => shown && light(card, e), { passive: true });
    room.addEventListener('pointerleave', hide);

    if (room.id === 'sidebar') return; /* `_includes/glide.html` does it there */
    room.addEventListener('click', e => {
      const link = e.target.closest('a'), entry = link && e.target.closest(entries);
      if (!entry || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      dry();
      show(entry);
      light(entry, e);
      entry.classList.add('inked');
      if (!still.matches) window.leave(e, link, FLOOD); /* see `_includes/glide.html` */
    });
    /* the browser may keep the page as it was left, and show it again */
    window.addEventListener('pageshow', e => e.persisted && (dry(), hide()));
  });
})();
