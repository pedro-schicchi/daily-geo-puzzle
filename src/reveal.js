// The reveal after Check (spec section 7): rows flood with their band one by one, Hard markers
// slide from the guess to the real value, the round score counts up and Topo pops in.
// Visual only. The checked round is already drawn in its final state; this adds the motion
// on top, and any tap or key press jumps straight to that end state.
//
// The timings are the motion tokens, so prefers-reduced-motion (which cuts them to 1ms)
// shows the end state at once; the count-up and the goat's pop are skipped outright then.

/** A motion token in milliseconds ("640ms" -> 640). */
function tokenMs(name) {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

/** Ease-out curve for the count-up: fast at first, settling on the final number. */
export function countUpValue(target, t) {
  const clamped = Math.min(1, Math.max(0, t));
  return Math.round(target * (1 - (1 - clamped) ** 3));
}

/** Spread of the 12 gold triangles that burst from the goat on a spot-on round. */
export function confettiVectors(count = 12) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    const distance = 44 + (i % 3) * 14;
    return { dx: Math.round(Math.cos(angle) * distance), dy: Math.round(Math.sin(angle) * distance), spin: (i % 2 ? 1 : -1) * (120 + i * 15) };
  });
}

let stopCurrent = () => {};

/**
 * Plays the reveal on a freshly checked page. Returns a function that skips to the end.
 * page: the element holding the checked round (its rows carry --i, their order).
 * onEnd({ interrupted }): called once the reveal is over: played out or skipped by a tap or
 * key (interrupted: false), or cut short because the page is being redrawn (true).
 */
export function playReveal(page, { onEnd = () => {} } = {}) {
  stopCurrent();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onEnd({ interrupted: false });
    return () => {};
  }

  const counter = page.querySelector('.round-score .count');
  const target = Number(counter?.textContent ?? 0);
  const rows = page.querySelectorAll('.revealed').length;
  const countMs = tokenMs('--duration-reveal') + tokenMs('--stagger') * Math.max(0, rows - 1);
  const totalMs = countMs + tokenMs('--duration-celebrate');

  page.classList.add('is-revealing');

  let frame;
  if (counter) {
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) / countMs;
      counter.textContent = String(countUpValue(target, t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    counter.textContent = '0';
    frame = requestAnimationFrame(tick);
  }

  const say = page.querySelector('.round-reveal[data-mood="spot-on"]');
  const burst = say ? document.createElement('span') : null;
  if (burst) {
    burst.className = 'confetti';
    burst.ariaHidden = 'true';
    for (const { dx, dy, spin } of confettiVectors()) {
      const bit = document.createElement('i');
      bit.style.cssText = `--dx: ${dx}px; --dy: ${dy}px; --spin: ${spin}deg`;
      burst.append(bit);
    }
    say.append(burst);
  }

  const end = (interrupted) => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (counter) counter.textContent = String(target);
    page.classList.remove('is-revealing');
    burst?.remove();
    document.removeEventListener('pointerdown', finish, true);
    document.removeEventListener('keydown', finish, true);
    stopCurrent = () => {};
    onEnd({ interrupted });
  };
  const finish = () => end(false);
  const timer = setTimeout(finish, totalMs);
  // Any tap or key skips to the end. Capture phase, and nothing is prevented, so the tap
  // still does what it was for (pressing Next during the reveal moves on as usual).
  document.addEventListener('pointerdown', finish, true);
  document.addEventListener('keydown', finish, true);
  stopCurrent = () => end(true);
  return finish;
}

/** Ends a reveal still playing (before the page is redrawn for something else). */
export function stopReveal() {
  stopCurrent();
}
