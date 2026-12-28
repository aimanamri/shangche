import { useEffect, useRef } from 'preact/hooks';
import type { Stop } from '../core/line';
import { Hanzi, Icon, Meaning } from './parts';

/** Draws the track through the centre of each dot. It turns outside the last column. */
function draw(map: HTMLElement, here: number): void {
  const list = map.querySelector('ol')!, width = map.clientWidth;
  const cols = innerWidth < 700 ? 1 : width > 1050 ? 7 : width > 760 ? 5 : 4;
  map.style.setProperty('--cols', String(cols));
  [...list.children].forEach((li, i) => {
    const row = Math.floor(i / cols), col = i % cols, { style } = li as HTMLElement;
    style.gridRow = String(row + 1);
    style.gridColumn = String(cols === 1 ? 1 : row % 2 ? cols - col : col + 1);
  });
  const box = map.getBoundingClientRect();
  const points = [...list.querySelectorAll('.dot')].map((d) => { const r = d.getBoundingClientRect(); return [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y] as const; });
  const path = (last: number) => points.slice(0, last + 1).reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1]!;
    if (cols === 1 || Math.abs(y - py) < 4) return `${d}L${x} ${y}`;
    const side = px > width / 2 ? 1 : -1, r = Math.min(26, (y - py) / 2), edge = px + side * (width / cols / 2 + 6);
    return `${d}L${edge - side * r} ${py}Q${edge} ${py} ${edge} ${py + r}L${edge} ${y - r}Q${edge} ${y} ${edge - side * r} ${y}L${x} ${y}`;
  }, '');
  map.querySelector('.track-all')!.setAttribute('d', path(points.length - 1));
  map.querySelector('.track-done')!.setAttribute('d', path(here));
}

/** The line with all stations. On a phone it goes down; on a wide screen it turns like a real map. */
export function LineMap({ line, here, current, onPick }: { line: Stop[]; here: number; current?: number; onPick: (index: number) => void }) {
  const map = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = map.current!, update = () => draw(node, here);
    let frame = 0;
    // The drawing changes the height, so it must wait for the next frame.
    const size = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); });
    update();
    size.observe(node);
    void document.fonts?.ready.then(update);
    return () => { cancelAnimationFrame(frame); size.disconnect(); };
  });
  return (
    <div class="map" ref={map}>
      <svg class="track" aria-hidden="true"><path class="track-all" /><path class="track-done" /></svg>
      <ol class="stations">
        {line.map((s, i) => {
          const complete = s.done >= s.total, kind = i === here ? 'here' : complete ? 'complete' : 'todo';
          return (
            <li key={s.id}>
              <button type="button" class={`stop ${kind} ${s.check ? 'check' : ''}`} aria-current={i === current ? 'true' : undefined} onClick={() => onPick(i)}>
                <span class="dot" /><span class="sign"><Icon name={s.icon} /></span>
                <span class="names"><Hanzi zh={s.zh} py={s.py} /><Meaning of={s} /></span>
                <span class="state">{complete ? <><Icon name="done" /><span class="sr">Complete</span></> : s.check ? '' : `${s.done}/${s.total}`}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
