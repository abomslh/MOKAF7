import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchMouseEvent, loadPage } from './harness.js';

describe('custom cursor', () => {
  let window;
  let document;
  let cursor;

  beforeEach(() => {
    ({ window, document } = loadPage());
    cursor = document.getElementById('custom-cursor');
  });

  it('follows the pointer position', () => {
    dispatchMouseEvent(window, 'mousemove', { clientX: 321, clientY: 654 });

    expect(cursor.style.left).toBe('321px');
    expect(cursor.style.top).toBe('654px');
  });

  it('adds the hover state over elements marked data-hover', () => {
    const hoverable = document.querySelector('[data-hover="true"]');
    expect(hoverable).not.toBeNull();
    document.elementFromPoint = () => hoverable;

    dispatchMouseEvent(window, 'mousemove', { clientX: 10, clientY: 10 });

    expect(cursor.classList.contains('hover')).toBe(true);
  });

  it('adds the hover state for descendants of a hoverable element', () => {
    const hoverable = document.querySelector('[data-hover="true"]');
    const child = document.createElement('span');
    hoverable.appendChild(child);
    document.elementFromPoint = () => child;

    dispatchMouseEvent(window, 'mousemove', { clientX: 10, clientY: 10 });

    expect(cursor.classList.contains('hover')).toBe(true);
  });

  it('removes the hover state when leaving hoverable elements', () => {
    const hoverable = document.querySelector('[data-hover="true"]');
    document.elementFromPoint = () => hoverable;
    dispatchMouseEvent(window, 'mousemove', { clientX: 10, clientY: 10 });

    document.elementFromPoint = () => document.body;
    dispatchMouseEvent(window, 'mousemove', { clientX: 11, clientY: 11 });

    expect(cursor.classList.contains('hover')).toBe(false);
  });

  it('shows the click state only while the primary button is down', () => {
    dispatchMouseEvent(window, 'mousedown', { button: 0 });
    expect(cursor.classList.contains('click')).toBe(true);

    dispatchMouseEvent(window, 'mouseup', { button: 0 });
    expect(cursor.classList.contains('click')).toBe(false);
  });

  it('ignores non-primary buttons for the click state', () => {
    dispatchMouseEvent(window, 'mousedown', { button: 2 });

    expect(cursor.classList.contains('click')).toBe(false);
  });
});
