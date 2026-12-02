/* Native dialog: focus trapping and Escape support are provided by the browser. */
(() => {
    'use strict';
    const trigger = document.getElementById('creditsBtn');
    const dialog = document.getElementById('creditsModal');
    const close = document.getElementById('closeCreditsBtn');
    const back = document.getElementById('creditsBackBtn');
    if (!trigger || !dialog || !close || !back) return;
    trigger.addEventListener('click', () => {
        if (dialog.open) return;
        dialog.showModal();
        dialog.scrollTop = 0;
        window.Room01Audio?.play('paper');
    });
    close.addEventListener('click', () => dialog.close());
    back.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => trigger.focus());
})();
