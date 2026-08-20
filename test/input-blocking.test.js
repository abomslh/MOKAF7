import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchKeydown, dispatchMouseEvent, loadPage } from './harness.js';

describe('input blocking', () => {
  let window;
  let document;

  beforeEach(() => {
    ({ window, document } = loadPage());
  });

  const dispatch = (type) => {
    const event = new window.Event(type, { bubbles: true, cancelable: true });
    document.dispatchEvent(event);
    return event;
  };

  it.each(['contextmenu', 'copy', 'cut', 'paste', 'dragstart', 'selectstart'])(
    'prevents the default %s behaviour',
    (type) => {
      expect(dispatch(type).defaultPrevented).toBe(true);
    }
  );

  it('prevents the secondary mouse button', () => {
    expect(dispatchMouseEvent(window, 'mousedown', { button: 2 }).defaultPrevented).toBe(
      true
    );
  });

  it.each([
    ['F12', { key: 'F12' }],
    ['Ctrl+Shift+I', { key: 'I', ctrlKey: true, shiftKey: true }],
    ['Ctrl+Shift+J', { key: 'J', ctrlKey: true, shiftKey: true }],
    ['Ctrl+Shift+C', { key: 'C', ctrlKey: true, shiftKey: true }],
    ['Ctrl+U', { key: 'u', ctrlKey: true }],
    ['Ctrl+S', { key: 's', ctrlKey: true }],
    ['Ctrl+P', { key: 'p', ctrlKey: true }],
  ])('blocks the %s developer-tools shortcut', (_label, init) => {
    expect(dispatchKeydown(window, init).defaultPrevented).toBe(true);
  });

  it.each([
    ['a plain letter', { key: 'a' }],
    ['Ctrl+A', { key: 'a', ctrlKey: true }],
    ['Shift+I without Ctrl', { key: 'I', shiftKey: true }],
  ])('leaves %s untouched', (_label, init) => {
    expect(dispatchKeydown(window, init).defaultPrevented).toBe(false);
  });
});
