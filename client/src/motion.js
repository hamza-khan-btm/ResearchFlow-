import { useEffect, useState } from 'react';

// CSS turns its own motion off for people who ask for less. Motion started here has to check.
// A browser that cannot animate stays still too.
const still = () => !document.body.animate || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A ring of water spreads from the point where a button is pressed.
export function startRipples() {
  document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest?.('.ripple:not(:disabled)');
    if (!button || still()) return;
    const box = button.getBoundingClientRect();
    const at = `${event.clientX - box.left}px ${event.clientY - box.top}px`;
    button.animate(
      [
        { opacity: 0.35, clipPath: `circle(0 at ${at})` },
        { opacity: 0, clipPath: `circle(${box.width}px at ${at})` },
      ],
      { duration: 650, easing: 'ease-out', pseudoElement: '::after' },
    );
  });
}

// Counts from 0 to the value.
export function useCount(value) {
  const [share, setShare] = useState(() => (still() ? 1 : 0));
  useEffect(() => {
    if (still()) return undefined;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.min(Math.max(now - start, 0) / 900, 1);
      setShare(1 - (1 - passed) ** 3);
      if (passed < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return Math.round(value * share);
}

const paper = ['#ff7a59', '#1c93a0', '#0a5c6b', '#b9dfe2', '#ffd2b5'];

// Bits of paper fly up from a box on the screen and fall down.
export function throwPaper({ left, top, width }) {
  if (still()) return;
  for (let i = 0; i < 36; i++) {
    const bit = document.createElement('span');
    bit.setAttribute('aria-hidden', 'true');
    bit.className = 'paper';
    bit.style.left = `${left + width / 2}px`;
    bit.style.top = `${top}px`;
    bit.style.background = paper[i % paper.length];
    if (i % 3 === 0) bit.style.clipPath = 'polygon(50% 0, 100% 100%, 0 100%)';
    document.body.append(bit);
    const x = (Math.random() - 0.5) * 420;
    const up = 90 + Math.random() * 190;
    const turn = (Math.random() - 0.5) * 1080;
    bit.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
        { transform: `translate(${x * 0.7}px, ${-up}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
        { transform: `translate(${x}px, 260px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 700 },
    ).onfinish = () => bit.remove();
  }
}
