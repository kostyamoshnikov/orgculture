'use strict';
const dialog = document.querySelector('dialog');
if (dialog && typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('[data-invite]')) {
    link.addEventListener('click', event => {
      if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
      event.preventDefault();
      dialog.showModal();
    });
  }
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
const ru = document.documentElement.lang === 'ru';
if (navigator.clipboard && navigator.clipboard.writeText) {
  for (const button of document.querySelectorAll('.copy')) {
    const label = button.querySelector('span');
    const initial = label.textContent;
    const command = button.closest('.scene').querySelector('code');
    label.setAttribute('aria-live', 'polite');
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(command.textContent);
        label.textContent = ru ? 'Скопировано' : 'Copied';
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(command);
        label.textContent = ru ? 'Выделено для копирования' : 'Selected for copying';
      }
      timer = setTimeout(() => { label.textContent = initial; }, 2600);
    });
  }
}
