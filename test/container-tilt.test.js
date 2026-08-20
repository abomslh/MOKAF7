import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchMouseEvent, loadPage, setElementRect } from './harness.js';

const RECT = { left: 100, top: 100, width: 200, height: 200 };
// Centre of the box above: (200, 200); tilt threshold is 50px from centre.

describe('container tilt', () => {
  let window;
  let container;

  beforeEach(() => {
    ({ window } = loadPage());
    container = window.document.getElementById('circular-container');
    setElementRect(container, RECT);
  });

  const tiltAt = (x, y) => {
    window.updateContainerPosition(x, y);
    return [...container.classList].filter((name) => name.startsWith('hover-'));
  };

  it('tilts up and to the left for a pointer above and left of centre', () => {
    expect(tiltAt(120, 120)).toEqual(['hover-top', 'hover-left']);
  });

  it('tilts down and to the right for a pointer below and right of centre', () => {
    expect(tiltAt(280, 280)).toEqual(['hover-bottom', 'hover-right']);
  });

  it('applies no tilt inside the 50px dead zone around the centre', () => {
    expect(tiltAt(210, 210)).toEqual([]);
  });

  it('applies no tilt beyond 1.2x the container width from the centre', () => {
    expect(tiltAt(200 + RECT.width * 1.2 + 1, 200)).toEqual([]);
  });

  it('replaces the previous tilt instead of stacking classes', () => {
    tiltAt(120, 120);

    expect(tiltAt(280, 280)).toEqual(['hover-bottom', 'hover-right']);
  });

  it('tilts on mouse movement while the gyroscope is idle', () => {
    dispatchMouseEvent(window, 'mousemove', { clientX: 120, clientY: 120 });

    expect(container.classList.contains('hover-top')).toBe(true);
    expect(container.classList.contains('hover-left')).toBe(true);
  });

  it('animates the container on touch and clears the class afterwards', async () => {
    container.dispatchEvent(new window.Event('touchstart', { bubbles: true }));
    expect(container.classList.contains('animated')).toBe(true);

    await new Promise((done) => window.setTimeout(done, 800));
    expect(container.classList.contains('animated')).toBe(false);
  });
});
