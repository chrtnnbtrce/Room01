(() => {
    'use strict';
    const game = window.Room01Game;
    const $ = window.Room01Utils.byId;
    const form = $('doorForm'), mechanism = $('doorMechanism');
    const fields = [], letters = ['A', 'A', 'A', 'A'], alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let successTimer = null, opening = false;
    function feedback(message, style = '') {
        $('doorFeedback').textContent = message;
        $('doorFeedback').className = 'door-feedback' + (style ? ' ' + style : '');
    }
    function turn(index, delta) {
        if (opening) return;
        const pos = alphabet.indexOf(letters[index]);
        letters[index] = alphabet[(pos + delta + 26) % 26];
        fields[index].textContent = letters[index];
        fields[index].setAttribute('aria-label', `Wheel ${index + 1}: ${letters[index]}`);
        feedback('Awaiting combination.');
        window.Room01Audio?.play('click');
    }
    for (let i = 0; i < 4; i++) {
        const wheel = document.createElement('div'); wheel.className = 'door-wheel';
        const up = document.createElement('button'); up.type = 'button'; up.textContent = '▲'; up.setAttribute('aria-label', `Next letter, wheel ${i + 1}`);
        const display = document.createElement('span'); display.className = 'door-letter'; display.textContent = 'A'; display.setAttribute('role', 'status'); display.setAttribute('aria-live', 'polite'); display.setAttribute('aria-atomic', 'true'); display.setAttribute('aria-label', `Wheel ${i + 1}: A`);
        const down = document.createElement('button'); down.type = 'button'; down.textContent = '▼'; down.setAttribute('aria-label', `Previous letter, wheel ${i + 1}`);
        fields.push(display); wheel.append(up, display, down); $('doorWheels').append(wheel);
        up.addEventListener('click', () => turn(i, 1)); down.addEventListener('click', () => turn(i, -1));
    }
    function resetWheels() {
        letters.fill('A');
        fields.forEach((el, i) => {
            el.textContent = 'A';
            el.setAttribute('aria-label', `Wheel ${i + 1}: A`);
        });
    }
    function showSuccess() {
        $('doorLocked').hidden = true; $('doorChallenge').hidden = true; $('doorSuccess').hidden = false;
        $('doorSuccessTitle').focus({ preventScroll: true });
    }
    function render() {
        clearTimeout(successTimer); opening = false;
        $('doorLocked').hidden = true; $('doorChallenge').hidden = true; $('doorSuccess').hidden = true;
        if (!game?.hasBootedComputer()) { $('doorLocked').hidden = false; $('doorReason').textContent = 'Complete all seven missions, secure the computer components, and power on the system to recover the password.'; return; }
        if (game.isDoorUnlocked()) { showSuccess(); return; }
        mechanism.classList.remove('unlocked', 'invalid'); $('doorIndicator').textContent = 'LOCKED';
        [...form.elements].forEach(el => el.disabled = false);
        resetWheels(); feedback('Awaiting combination.'); $('doorChallenge').hidden = false;
    }
    $('doorClear').addEventListener('click', () => { resetWheels(); feedback('Wheels reset.'); });
    form.addEventListener('submit', e => {
        e.preventDefault(); if (opening) return;
        if (!game?.hasBootedComputer()) { render(); return; }
        const code = letters.join('');
        if (!game.unlockDoor(code)) { feedback('Incorrect combination. Check the recovered code and try again.', 'error'); mechanism.classList.remove('invalid'); void mechanism.offsetWidth; mechanism.classList.add('invalid'); return; }
        opening = true;[...form.elements].forEach(el => el.disabled = true);
        mechanism.classList.remove('invalid'); mechanism.classList.add('unlocked'); $('doorIndicator').textContent = 'UNLOCKED'; feedback('Access granted. The lock is opening...', 'ok'); window.Room01Audio?.play('click');
        successTimer = setTimeout(showSuccess, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000);
    });
    window.addEventListener('pageshow', render);
    window.addEventListener('pagehide', () => clearTimeout(successTimer));
    window.addEventListener('storage', e => { if (e.key === 'room01_progress' || e.key === null) location.reload(); });
    render();
})();
