import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchKeydown, loadPage } from './harness.js';

describe('admin panel', () => {
  let window;
  let document;
  let jsdomErrors;

  beforeEach(() => {
    ({ window, document, jsdomErrors } = loadPage());
  });

  const socialHrefs = () =>
    [...document.querySelectorAll('.social-icons .social-icon')].map((a) => a.href);

  it('shows the panel and preloads the current profile text on activation', () => {
    const name = document.querySelector('.profile-name').textContent;
    const about = document.querySelector('.about-me p').textContent;

    window.activateAdminMode();

    expect(document.getElementById('adminPanel').style.display).toBe('block');
    expect(document.body.classList.contains('edit-mode')).toBe(true);
    expect(document.getElementById('nameInput').value).toBe(name);
    expect(document.getElementById('aboutInput').value).toBe(about);
  });

  it('renders one editable row per existing social icon', () => {
    const iconCount = document.querySelectorAll('.social-icons .social-icon').length;

    window.activateAdminMode();

    const rows = document.querySelectorAll('#socialLinksContainer .social-link-item');
    expect(rows).toHaveLength(iconCount);
    expect(rows[0].querySelector('.url-input').value).toBe(socialHrefs()[0]);
  });

  it('preselects the platform of a known icon', () => {
    const icons = [...document.querySelectorAll('.social-icons .social-icon')];
    const instagramIndex = icons.findIndex((icon) =>
      icon.querySelector('i').className.includes('fa-instagram')
    );
    expect(instagramIndex).toBeGreaterThanOrEqual(0);

    window.activateAdminMode();

    const selects = document.querySelectorAll('#socialLinksContainer .platform-select');
    expect(selects[instagramIndex].value).toBe('fab fa-instagram');
  });

  it('falls back to the first option for platforms missing from the list', () => {
    // The first icon is fa-paypal, which the platform <select> does not offer.
    window.activateAdminMode();

    expect(
      document.querySelector('#socialLinksContainer .platform-select').value
    ).toBe('fab fa-twitter');
  });

  it('hides the panel again on deactivation', () => {
    window.activateAdminMode();

    window.deactivateAdminMode();

    expect(document.getElementById('adminPanel').style.display).toBe('none');
    expect(document.body.classList.contains('edit-mode')).toBe(false);
  });

  it('closes the panel from the close button', () => {
    window.activateAdminMode();

    document.getElementById('exitAdminBtn').click();

    expect(document.getElementById('adminPanel').style.display).toBe('none');
  });

  it('appends an empty row for a new platform', () => {
    window.activateAdminMode();
    const before = document.querySelectorAll('.social-link-item').length;

    document.getElementById('addSocialBtn').click();

    const rows = document.querySelectorAll('.social-link-item');
    expect(rows).toHaveLength(before + 1);
    expect(rows[rows.length - 1].querySelector('.url-input').value).toBe('');
  });

  it('removes the row owning the clicked delete button', () => {
    window.activateAdminMode();
    const rows = [...document.querySelectorAll('.social-link-item')];
    const targetUrl = rows[0].querySelector('.url-input').value;

    window.removeSocialLink(rows[0].querySelector('.delete-btn'));

    const remaining = [...document.querySelectorAll('.social-link-item')];
    expect(remaining).toHaveLength(rows.length - 1);
    expect(remaining.map((row) => row.querySelector('.url-input').value)).not.toContain(
      targetUrl
    );
  });

  it('saves edited name and about text back into the page', () => {
    window.activateAdminMode();
    document.getElementById('nameInput').value = 'اسم جديد';
    document.getElementById('aboutInput').value = 'نبذة جديدة';

    document.getElementById('saveBtn').click();

    expect(document.querySelector('.profile-name').textContent).toBe('اسم جديد');
    expect(document.querySelector('.about-me p').textContent).toBe('نبذة جديدة');
    expect(document.getElementById('adminPanel').style.display).toBe('none');
  });

  it('rebuilds the social icons from the edited rows', () => {
    window.activateAdminMode();
    const row = document.querySelector('.social-link-item');
    row.querySelector('.url-input').value = 'https://example.com/profile';
    row.querySelector('.platform-select').value = 'fab fa-github';
    [...document.querySelectorAll('.social-link-item')]
      .slice(1)
      .forEach((extra) => extra.remove());

    document.getElementById('saveBtn').click();

    const icons = [...document.querySelectorAll('.social-icons .social-icon')];
    expect(icons).toHaveLength(1);
    expect(icons[0].href).toBe('https://example.com/profile');
    expect(icons[0].target).toBe('_blank');
    expect(icons[0].getAttribute('data-hover')).toBe('true');
    expect(icons[0].querySelector('i').className).toBe('fab fa-github');
  });

  it('drops rows left without a url when saving', () => {
    window.activateAdminMode();
    document.getElementById('addSocialBtn').click();
    const rows = [...document.querySelectorAll('.social-link-item')];
    const filled = rows.length - 1;

    document.getElementById('saveBtn').click();

    expect(document.querySelectorAll('.social-icons .social-icon')).toHaveLength(filled);
  });

  it('known defect: the secret key sequence throws instead of opening admin mode', () => {
    // index.html compares the typed keys against ADMIN_PASSWORD, which is never
    // declared, so the keydown handler throws and admin mode is unreachable.
    dispatchKeydown(window, { key: 'a' });

    expect(document.body.classList.contains('edit-mode')).toBe(false);
    expect(jsdomErrors.map((error) => error.detail?.message ?? error.message)).toContain(
      'ADMIN_PASSWORD is not defined'
    );
  });
});
