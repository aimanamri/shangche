import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

/** True when the device asks for less movement. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Picks the sky from the local clock. The hours fit sunrise and sunset in Malaysia. */
export function skyAt(date: Date): 'day' | 'dusk' | 'night' {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 7 && h < 18) return 'day';
  if ((h >= 18 && h < 19.75) || (h >= 6 && h < 7)) return 'dusk';
  return 'night';
}
/** Changes the sky each minute. */
export function startSky(): void {
  const set = () => { document.documentElement.dataset.sky = skyAt(new Date()); };
  set();
  setInterval(set, 60_000);
}

/** Stops the movement when the scene is not on the screen, to save battery. */
function useRest(ref: { current: HTMLElement | null }): void {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const seen = new IntersectionObserver(([entry]) => node.classList.toggle('paused', !entry?.isIntersecting));
    seen.observe(node);
    return () => seen.disconnect();
  }, []);
}

/**
 * The city with the train.
 * @param arrival - A new number makes a new train arrive.
 */
export function Scene({ arrival, children }: { arrival: number; children: ComponentChildren }) {
  const ref = useRef<HTMLElement>(null);
  useRest(ref);
  useEffect(() => {
    const scene = ref.current;
    if (!scene || calm()) return undefined;
    // The city follows the pointer and the scroll position. Near layers move more.
    let target = 0, shift = 0, frame = 0;
    const follow = () => {
      shift += (target - shift) * 0.12;
      scene.style.setProperty('--shift', shift.toFixed(3));
      frame = Math.abs(target - shift) > 0.004 ? requestAnimationFrame(follow) : 0;
    };
    const aim = (value: number) => { target = value; frame ||= requestAnimationFrame(follow); };
    const move = (e: PointerEvent) => aim(1 - (2 * e.clientX) / innerWidth), leave = () => aim(0);
    const scroll = () => { if (scrollY < 400) aim(scrollY / 200); };
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerleave', leave);
    addEventListener('scroll', scroll, { passive: true });
    return () => { cancelAnimationFrame(frame); scene.removeEventListener('pointermove', move); scene.removeEventListener('pointerleave', leave); removeEventListener('scroll', scroll); };
  }, []);
  return (
    <header class="scene" ref={ref}>
      <div class="sky" /><div class="orb pixel" />
      <div class="layer clouds pixel" /><div class="layer far pixel" /><div class="layer near pixel" /><div class="layer viaduct pixel" />
      <div class="train pixel" key={arrival} />
      <div class="layer trees pixel" />
      <div class="topbar">{children}</div>
    </header>
  );
}

/** Low version of the city for the other screens. The train passes and does not stop. */
export function Strip() {
  const ref = useRef<HTMLDivElement>(null);
  useRest(ref);
  return (
    <div class="scene strip" ref={ref} aria-hidden="true">
      <div class="sky" /><div class="layer near pixel" /><div class="layer viaduct pixel" /><div class="train pixel" /><div class="layer trees pixel" />
    </div>
  );
}
