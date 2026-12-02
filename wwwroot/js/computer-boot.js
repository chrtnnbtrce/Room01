(() => {
    'use strict';
    const game = window.Room01Game;
    const $ = window.Room01Utils.byId;
    const diagnostics = ['Motherboard detected', 'Processor initialized', 'Memory check passed', 'Power supply stable', 'Graphics system initialized', 'Network adapter connected', 'Storage device mounted'];
    let timer = null, step = 0, running = false;
    function stop() { clearTimeout(timer); timer = null; running = false; }
    function lock() { stop(); $('bootLocked').hidden = false; $('bootWork').hidden = true; $('bootSuccess').hidden = true; }
    function finish() {
        stop();
        if (!game.completeComputerBoot()) { lock(); return; }
        $('bootPhase').textContent = 'ONLINE';
        $('bootLed').classList.add('online');
        $('bootDiagnostics').hidden = true;
        $('bootSuccess').hidden = false;
        $('bootSkip').hidden = true;
        $('bootReplay').hidden = false;
        $('bootReturn').hidden = false;
        $('bootSuccessTitle').focus({ preventScroll: true });
    }
    function next() {
        if (!running) return;
        if (!game.isComputerAssembled()) { lock(); return; }
        if (step < diagnostics.length) {
            const row = document.createElement('li');
            const label = document.createElement('span'); label.textContent = diagnostics[step] + '...';
            const ok = document.createElement('span'); ok.textContent = '[ OK ]';
            row.append(label, ok); $('bootLog').append(row);
            $('bootStatus').textContent = 'Checking hardware...';
        } else if (step < 14) {
            $('bootPhase').textContent = 'RECOVERING'; $('bootMemory').hidden = false;
            const memories = game.getMissions();
            $('bootMemoryName').textContent = String(step - 6).padStart(2, '0') + ' / 07 — ' + memories[step - 7].title;
            $('bootStatus').textContent = 'Reading memory archive...';
        } else { finish(); return; }
        step++; $('bootProgress').value = step;
        if (step === 14) $('bootStatus').textContent = 'Access code decrypted.';
        timer = setTimeout(next, step === 14 ? 850 : step < 8 ? 430 : 620);
    }
    function start() {
        stop(); if (!game.isComputerAssembled()) { lock(); return; }
        $('bootLocked').hidden = true; $('bootWork').hidden = false;
        $('bootDiagnostics').hidden = false; $('bootSuccess').hidden = true;
        $('bootReplay').hidden = true; $('bootReturn').hidden = true; $('bootSkip').hidden = false;
        $('bootLog').replaceChildren(); $('bootMemory').hidden = true; $('bootMemoryName').textContent = '';
        $('bootPhase').textContent = 'INITIALIZING'; $('bootStatus').textContent = 'Power signal received...';
        $('bootProgress').value = 0; $('bootLed').classList.remove('online');
        step = 0; running = true; timer = setTimeout(next, 700);
    }
    $('bootSkip').addEventListener('click', () => { if (running) finish(); });
    $('bootReplay').addEventListener('click', start);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', () => {
        if (!game.isComputerAssembled()) lock();
        else { $('bootLocked').hidden = true; $('bootWork').hidden = false; if (game.hasBootedComputer()) finish(); else start(); }
    });
    window.addEventListener('storage', e => { if (e.key === 'room01_progress' || e.key === null) location.reload(); });
})();
