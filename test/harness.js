import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const here = dirname(fileURLToPath(import.meta.url));
const indexHtml = readFileSync(resolve(here, '..', 'index.html'), 'utf8');

/**
 * Minimal stand-in for the `firebase` global that index.html expects the CDN
 * scripts to provide. Records every interaction and lets tests push snapshots
 * into the `value` listeners the page registers.
 */
export function createFirebaseStub() {
  const refs = new Map();

  const makeRef = (path) => {
    const ref = {
      path,
      listeners: [],
      transactions: [],
      transaction(updater) {
        ref.transactions.push(updater);
        return Promise.resolve();
      },
      on(event, callback) {
        ref.listeners.push({ event, callback });
        return callback;
      },
      emit(event, value) {
        for (const listener of ref.listeners) {
          if (listener.event === event) listener.callback({ val: () => value });
        }
      },
    };
    return ref;
  };

  const database = {
    ref(path) {
      if (!refs.has(path)) refs.set(path, makeRef(path));
      return refs.get(path);
    },
  };

  const stub = {
    initializedWith: null,
    initializeApp(config) {
      stub.initializedWith = config;
      return { config };
    },
    database: () => database,
  };

  return stub;
}

/**
 * Loads index.html in jsdom with the Firebase CDN bundles replaced by a stub,
 * so the page's inline script runs exactly as it does in a browser.
 */
export function loadPage({ dispatchDomContentLoaded = true, storage = {} } = {}) {
  const firebase = createFirebaseStub();
  const jsdomErrors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => jsdomErrors.push(error));

  const html = indexHtml.replace(
    /<script src="https:\/\/www\.gstatic\.com[^"]*"><\/script>/g,
    ''
  );

  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://mokaf7.test/',
    virtualConsole,
    beforeParse(window) {
      window.firebase = firebase;
      window.alert = () => {};
      window.DeviceOrientationEvent = class DeviceOrientationEvent extends window.Event {};
      window.document.elementFromPoint = () => null;
      for (const [key, value] of Object.entries(storage)) {
        window.localStorage.setItem(key, value);
      }
    },
  });

  const { window } = dom;
  if (dispatchDomContentLoaded) {
    window.document.dispatchEvent(
      new window.Event('DOMContentLoaded', { bubbles: true })
    );
  }

  return { dom, window, document: window.document, firebase, jsdomErrors };
}

/** jsdom always reports a zero-sized layout, so tests supply their own box. */
export function setElementRect(element, { left, top, width, height }) {
  element.getBoundingClientRect = () => ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON() {},
  });
}

export function dispatchMouseEvent(window, type, props = {}) {
  const event = new window.MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    ...props,
  });
  window.document.dispatchEvent(event);
  return event;
}

export function dispatchKeydown(window, props) {
  const event = new window.KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...props,
  });
  window.document.dispatchEvent(event);
  return event;
}

export function dispatchOrientation(window, { beta, gamma }) {
  const event = new window.Event('deviceorientation');
  event.beta = beta;
  event.gamma = gamma;
  window.dispatchEvent(event);
  return event;
}
