/* ROOM 01 — confirmation before leaving gameplay for the main menu. */
(() => {
    'use strict';
    if (document.documentElement.classList.contains('room01-access-denied')) return;
    // Explicit opt-in on the Razor links, independent of generated route URLs.
    const page = location.pathname.replace(/\/+$/, '').toLowerCase().split('/').pop();
    if (page === 'personalprofile' || page === 'escapeending') return;
    const supportsDialog = typeof HTMLDialogElement !== 'undefined' &&
        typeof HTMLDialogElement.prototype.showModal === 'function';
    let dialog, destination, trigger;
    function createDialog() {
        const el = document.createElement('dialog');
        el.id = 'room01ExitConfirmation';
        el.className = 'room01-exit-dialog';
        el.setAttribute('aria-labelledby', 'room01ExitTitle');
        el.setAttribute('aria-describedby', 'room01ExitDescription');
        el.innerHTML = `
            <div class="room01-exit-panel">
                <button type="button" class="room01-exit-close" aria-label="Close confirmation">&#215;</button>
                <div class="room01-exit-kicker">ROOM 01 / LEAVE GAME</div>
                <svg class="room01-exit-symbol" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 54V10h34v44M10 54h44M21 54V17l19 4v33M33 35h2"/><path d="M45 31h14m-6-6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <h2 id="room01ExitTitle">Return to Main Menu?</h2>
                <div class="room01-exit-ornament" aria-hidden="true"><span></span></div>
                <p id="room01ExitDescription">Are you sure you want to return to the main menu?</p>
                <div class="room01-exit-save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg><div><strong>Completed progress is saved automatically</strong><p>Your recovered memories, collected components, secured hardware, and recorded playing time are kept in this browser.</p></div></div>
                <p class="room01-exit-warning">An unfinished mini-game may restart when you return. You can resume your saved journey using Continue Game.</p>
                <div class="room01-exit-actions">
                    <button type="button" class="room01-exit-button room01-exit-stay" autofocus>Keep Playing</button>
                    <button type="button" class="room01-exit-button room01-exit-leave">Return to Menu</button>
                </div>
            </div>`;
        if (page === 'introduction') {
            el.querySelector('.room01-exit-warning').textContent = 'If you have not entered the room yet, you may need to start the introduction again. Existing saved progress will not be erased.';
        }
        document.body.append(el);
        const stay = el.querySelector('.room01-exit-stay');
        const leave = el.querySelector('.room01-exit-leave');
        stay.addEventListener('click', () => el.close());
        el.querySelector('.room01-exit-close').addEventListener('click', () => el.close());
        el.addEventListener('click', event => {
            if (event.target !== el) return;
            const r = el.getBoundingClientRect();
            if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) el.close();
        });
        el.addEventListener('close', () => {
            if (el.open) return;
            destination = null;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
            trigger = null;
        });
        leave.addEventListener('click', () => {
            if (!destination) return;
            const url = destination;
            destination = null;
            el.close();
            // The existing pagehide handler in game-state.js saves the final
            // clock interval. Never reset or rewrite mission data here.
            location.assign(url);
        });
        return el;
    }
    // Directly bind the intended controls after the document is parsed.
    // The capture phase also protects against other click handlers on these links.
    document.querySelectorAll('a[data-confirm-exit="true"]').forEach(link => {
        link.addEventListener('click', event => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (document.documentElement.classList.contains('room01-access-denied')) return;
            event.preventDefault();
            if (!supportsDialog) {
                if (window.confirm('Return to the main menu? Completed progress is saved. Unfinished mini-games may restart.')) location.assign(link.href);
                return;
            }
            if (!dialog) dialog = createDialog();
            if (dialog.open) return;
            destination = link.href;
            trigger = link;
            dialog.showModal();
            dialog.querySelector('.room01-exit-stay').focus({ preventScroll: true });
        }, true);
    });
})();
