import { describe, expect, it } from 'vitest';
import { loadPage } from './harness.js';

describe('page bootstrap', () => {
  it('initializes Firebase with the project configuration', () => {
    const { firebase } = loadPage();

    expect(firebase.initializedWith).toMatchObject({
      projectId: 'mokaf7-cf90c',
      authDomain: 'mokaf7-cf90c.firebaseapp.com',
    });
  });

  it('renders the static profile shell', () => {
    const { document } = loadPage();

    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.getElementById('custom-cursor')).not.toBeNull();
    expect(document.getElementById('circular-container')).not.toBeNull();
    expect(document.querySelector('.profile-name').textContent.trim()).not.toBe('');
  });

  it('keeps the admin panel hidden until admin mode is activated', () => {
    const { document } = loadPage();

    expect(document.body.classList.contains('edit-mode')).toBe(false);
    expect(document.getElementById('adminPanel').style.display).toBe('');
  });

  it('subscribes to visitor and reaction data on DOMContentLoaded', () => {
    const { firebase } = loadPage();
    const database = firebase.database();

    expect(database.ref('visitors').transactions).toHaveLength(1);
    expect(database.ref('visitors/count').listeners.map((l) => l.event)).toEqual([
      'value',
    ]);
    expect(database.ref('reactions').listeners.map((l) => l.event)).toEqual([
      'value',
    ]);
  });

  it('does not touch Firebase before DOMContentLoaded', () => {
    const { firebase } = loadPage({ dispatchDomContentLoaded: false });
    const database = firebase.database();

    expect(database.ref('visitors').transactions).toHaveLength(0);
    expect(database.ref('reactions').listeners).toHaveLength(0);
  });
});
