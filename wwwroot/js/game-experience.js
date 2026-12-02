/* ROOM 01 — shared fullscreen controls. */
(() => {
    'use strict';
    if (document.documentElement.classList.contains('room01-access-denied')) return;
    const root = document.documentElement;

    // A real user gesture is needed for the Fullscreen API. Never auto-enter
    // fullscreen on load, even if the previous document was fullscreen.
    if (document.fullscreenEnabled && typeof root.requestFullscreen === 'function' && typeof document.exitFullscreen === 'function') {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = 'room01FullscreenToggle';
        button.className = 'room01-fullscreen';
        const host = document.querySelector('.room-hud .hud-actions, .about-hud, .family-hud, .love-hud, .travel-hud, .edu-hud, .hob-hud, .fut-hud, .pc-hud, .boot-hud, .door-hud, .ending-hud, .prof-hud');
        if (host) { host.classList.add('room01-experience-hud'); host.append(button); }
        else { button.classList.add('is-floating'); document.body.append(button); }
        const notice = document.createElement('div');
        notice.className = 'room01-display-message';
        notice.setAttribute('role', 'status');
        document.body.append(notice);
        let noticeTimer, pending = false;
        function update() {
            const active = Boolean(document.fullscreenElement);
            const label = active ? 'Exit fullscreen' : 'Enter fullscreen';
            button.title = label;
            button.setAttribute('aria-label', label);
            button.setAttribute('aria-pressed', String(active));
            button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${active ? 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5' : 'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5'}"/></svg>`;
        }
        button.addEventListener('click', async () => {
            if (pending) return;
            pending = true;
            try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await root.requestFullscreen();
            } catch {
                notice.textContent = 'Fullscreen is unavailable in this browser or window. You can continue playing normally.';
                clearTimeout(noticeTimer);
                noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
            } finally { pending = false; update(); }
        });
        document.addEventListener('fullscreenchange', update);
        window.addEventListener('pageshow', update);
        update();
    }
})();
