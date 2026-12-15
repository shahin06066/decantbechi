import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';

initHeader();
initChrome();
observeReveals();

const form = document.querySelector('[data-contact]');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const missing = ['name', 'contact', 'message'].filter((k) => !String(fd.get(k) || '').trim());
  form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
  if (missing.length) {
    missing.forEach((k) => form[k].closest('.field').classList.add('has-error'));
    return;
  }
  form.querySelector('button[type="submit"]').disabled = true;
  form.querySelector('[data-ok]').classList.add('is-on');
});
