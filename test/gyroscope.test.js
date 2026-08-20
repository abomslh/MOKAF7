import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchOrientation, loadPage, setElementRect } from './harness.js';

describe('gyroscope mode', () => {
  let window;
  let document;
  let container;
  let cursor;
  let indicator;
  let pendingTimeouts;

  beforeEach(() => {
    ({ window, document } = loadPage());
    container = document.getElementById('circular-container');
    cursor = document.getElementById('custom-cursor');
    indicator = document.getElementById('gyroIndicator');
    // Make the container fill the jsdom viewport so gyro coordinates, which are
    // derived from window.innerWidth/innerHeight, map onto it directly.
    setElementRect(container, {
      left: 0,
      top: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    });

    // The page reads Date.now() to throttle events and setTimeout to leave gyro
    // mode; both are driven manually here.
    pendingTimeouts = [];
    window.Date.now = () => 100000;
    window.setTimeout = (callback) => {
      pendingTimeouts.push(callback);
      return pendingTimeouts.length;
    };
    window.clearTimeout = (id) => {
      if (id) pendingTimeouts[id - 1] = null;
    };
  });

  const tilts = () => [...container.classList].filter((c) => c.startsWith('hover-'));
  const clearTilt = () => tilts().forEach((c) => container.classList.remove(c));

  const runPendingTimeouts = () => {
    const callbacks = pendingTimeouts.filter(Boolean);
    pendingTimeouts = [];
    callbacks.forEach((callback) => callback());
  };

  it('enters gyro mode on the first orientation event', () => {
    dispatchOrientation(window, { beta: 0, gamma: 0 });

    expect(indicator.style.display).toBe('block');
    expect(cursor.style.display).toBe('none');
    expect(container.classList.contains('gyro-active')).toBe(true);
  });

  it('leaves gyro mode when orientation events stop', () => {
    dispatchOrientation(window, { beta: 0, gamma: 0 });

    runPendingTimeouts();

    expect(indicator.style.display).toBe('none');
    expect(cursor.style.display).toBe('block');
    expect(container.classList.contains('gyro-active')).toBe(false);
  });

  it('maps tilt to a screen position and tilts the container', () => {
    // gamma < 0 is a left tilt, beta < 0 is a forward tilt.
    dispatchOrientation(window, { beta: -60, gamma: -60 });

    expect(container.classList.contains('hover-top')).toBe(true);
    expect(container.classList.contains('hover-left')).toBe(true);
  });

  it('maps the opposite tilt to the opposite corner', () => {
    dispatchOrientation(window, { beta: 60, gamma: 60 });

    expect(container.classList.contains('hover-bottom')).toBe(true);
    expect(container.classList.contains('hover-right')).toBe(true);
  });

  it('clamps out-of-range tilt values to the viewport', () => {
    dispatchOrientation(window, { beta: 180, gamma: 180 });

    expect(container.classList.contains('hover-bottom')).toBe(true);
    expect(container.classList.contains('hover-right')).toBe(true);
  });

  it('throttles orientation events to one per 100ms', () => {
    dispatchOrientation(window, { beta: -60, gamma: -60 });
    clearTilt();

    window.Date.now = () => 100050;
    dispatchOrientation(window, { beta: -60, gamma: -60 });
    expect(tilts()).toEqual([]);

    window.Date.now = () => 100200;
    dispatchOrientation(window, { beta: -60, gamma: -60 });
    expect(container.classList.contains('hover-top')).toBe(true);
  });

  it('ignores orientation events without tilt data', () => {
    dispatchOrientation(window, { beta: null, gamma: null });

    expect(indicator.style.display).toBe('');
    expect(container.classList.contains('gyro-active')).toBe(false);
  });

  it('suppresses mouse-driven tilt while gyro mode is active', () => {
    dispatchOrientation(window, { beta: -60, gamma: -60 });
    clearTilt();

    document.dispatchEvent(
      new window.MouseEvent('mousemove', {
        bubbles: true,
        clientX: 10,
        clientY: 10,
      })
    );

    expect(tilts()).toEqual([]);
  });
});
