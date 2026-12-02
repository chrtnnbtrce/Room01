/* Shared gameplay guard: loaded before protected page content. */
(() => {
    'use strict';
    const script = document.currentScript;
    const route = script.dataset.challenge;
    const game = window.Room01Game;
    const destination = new URL(script.dataset.roomUrl, location.href);
    const mission = game?.getMission(route);
    let wasCompleted = !!(mission && game.isCompleted(route));
    let leaving = false;
    function redirect() {
        if (leaving) return;
        leaving = true;
        document.documentElement.classList.add('room01-access-denied');
        destination.searchParams.set('locked', route);
        location.replace(destination.href);
    }
    function check() {
        if (!game || game.getAccessRequirement(route) !== null) { redirect(); return; }
        const completed = !!(mission && game.isCompleted(route));
        // A reset in another tab must not leave recovered personal content visible.
        if (wasCompleted && !completed) {
            document.documentElement.classList.add('room01-access-denied');
            location.reload();
            return;
        }
        wasCompleted = completed;
    }
    check();
    window.addEventListener('room01:progressChanged', check);
    window.addEventListener('pageshow', event => {
        check();
        if (!leaving && event.persisted && mission) location.reload();
    });
})();
