import { describe, expect, it } from 'vitest';
import { loadPage } from './harness.js';

const today = () => new Date().toDateString();

describe('visitor counter', () => {
  it('generates and persists a visitor id on the first visit', () => {
    const { window } = loadPage();

    const visitorId = window.localStorage.getItem('visitorId');
    expect(visitorId).toMatch(/^visitor_[a-z0-9]+$/);
    expect(window.localStorage.getItem('lastVisit')).toBe(today());
  });

  it('counts the visitor once by running the pending transaction', () => {
    const { window, firebase } = loadPage();
    const visitorId = window.localStorage.getItem('visitorId');
    const [updater] = firebase.database().ref('visitors').transactions;

    const result = updater(null);

    expect(result.count).toBe(1);
    expect(result.visitors[visitorId]).toBe(today());
  });

  it('increments an existing count and keeps other visitors', () => {
    const { window, firebase } = loadPage();
    const visitorId = window.localStorage.getItem('visitorId');
    const [updater] = firebase.database().ref('visitors').transactions;

    const result = updater({ count: 7, visitors: { someone_else: '2020-01-01' } });

    expect(result.count).toBe(8);
    expect(result.visitors).toMatchObject({
      someone_else: '2020-01-01',
      [visitorId]: today(),
    });
  });

  it('does not double count a visitor already recorded for today', () => {
    const { window, firebase } = loadPage();
    const visitorId = window.localStorage.getItem('visitorId');
    const [updater] = firebase.database().ref('visitors').transactions;

    const result = updater({ count: 4, visitors: { [visitorId]: today() } });

    expect(result.count).toBe(4);
  });

  it('counts a returning visitor whose last recorded visit was another day', () => {
    const { window, firebase } = loadPage();
    const visitorId = window.localStorage.getItem('visitorId');
    const [updater] = firebase.database().ref('visitors').transactions;

    const result = updater({ count: 4, visitors: { [visitorId]: 'Mon Jan 01 2001' } });

    expect(result.count).toBe(5);
    expect(result.visitors[visitorId]).toBe(today());
  });

  it('reuses a stored visitor id instead of generating a new one', () => {
    const { window } = loadPage({ storage: { visitorId: 'visitor_returning' } });

    expect(window.localStorage.getItem('visitorId')).toBe('visitor_returning');
  });

  it('skips the transaction when this visitor was already counted today', () => {
    const { firebase } = loadPage({
      storage: { visitorId: 'visitor_returning', lastVisit: today() },
    });

    expect(firebase.database().ref('visitors').transactions).toHaveLength(0);
  });

  it('still subscribes to the live count for an already counted visitor', () => {
    const { firebase } = loadPage({
      storage: { visitorId: 'visitor_returning', lastVisit: today() },
    });

    expect(firebase.database().ref('visitors/count').listeners).toHaveLength(1);
  });
});

describe('reactions', () => {
  it('generates and persists a reaction user id', () => {
    const { window } = loadPage();

    expect(window.localStorage.getItem('userReactionId')).toMatch(/^user_[a-z0-9]+$/);
  });

  it('reuses the stored reaction user id', () => {
    const { window } = loadPage({ storage: { userReactionId: 'user_stored' } });

    expect(window.localStorage.getItem('userReactionId')).toBe('user_stored');
  });

  it('subscribes to the reactions node exactly once per load', () => {
    const { firebase } = loadPage();

    expect(firebase.database().ref('reactions').listeners).toHaveLength(1);
  });
});
