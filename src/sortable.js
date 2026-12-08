// Drag-to-reorder for a vertical list, with mouse and touch alike (pointer events: the
// HTML drag-and-drop API doesn't work on phones).
//
// Listens on a container that stays put while the list inside it is redrawn. Only items
// matching `itemSelector` can be dragged. While dragging, the item follows the pointer and
// the others slide out of the way; on release, onMove(from, to) is called with positions.
// The caller redraws the list; this module never reorders the DOM itself.

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function makeSortable(container, itemSelector, onMove) {
  container.addEventListener('pointerdown', (event) => {
    const item = event.target.closest(itemSelector);
    if (!item || (event.pointerType === 'mouse' && event.button !== 0)) return;

    const items = [...item.parentElement.querySelectorAll(itemSelector)];
    const from = items.indexOf(item);
    // Distance between neighbouring items (height + gap), from where they really are.
    const step = items.length > 1
      ? items[1].getBoundingClientRect().top - items[0].getBoundingClientRect().top
      : item.getBoundingClientRect().height;
    const startY = event.clientY;
    let to = from;

    item.setPointerCapture(event.pointerId);
    item.classList.add('dragging');

    const move = (e) => {
      const dy = clamp(e.clientY - startY, -from * step, (items.length - 1 - from) * step);
      item.style.transform = `translateY(${dy}px)`;
      to = clamp(from + Math.round(dy / step), 0, items.length - 1);
      items.forEach((other, i) => {
        if (other === item) return;
        let shift = 0;
        if (from < to && i > from && i <= to) shift = -step; // moving down: these slide up
        if (from > to && i >= to && i < from) shift = step; // moving up: these slide down
        other.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };

    const end = () => {
      item.removeEventListener('pointermove', move);
      item.removeEventListener('pointerup', end);
      item.removeEventListener('pointercancel', end);
      item.classList.remove('dragging');
      items.forEach((other) => (other.style.transform = ''));
      if (to !== from) onMove(from, to);
    };

    item.addEventListener('pointermove', move);
    item.addEventListener('pointerup', end);
    item.addEventListener('pointercancel', end);
  });
}
