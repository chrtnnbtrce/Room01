(() => {
    'use strict';
    const game = window.Room01Game;
    const $ = window.Room01Utils.byId;
    const stage = $('endingStage');
    const doorway = $('endingDoorway'), leaf = $('endingDoorLeaf');
    const spill = stage.querySelector('.ending-spill');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    // Project the wooden panel into a four-corner perspective plane.
    // The two right-hand hinge points never move.
    const sourceWidth = 1672, sourceHeight = 941;
    const closed = [[788, 178], [943, 213], [941, 694], [788, 729]];
    function projectDoor(progress) {
        doorway.classList.toggle('is-opening', progress > 0);
        spill.style.opacity = String(progress * .8);
        if (progress <= 0) return;
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        const eased = progress * progress * (3 - 2 * progress);
        const angle = eased * 83 * Math.PI / 180;
        const depth = 1 + .24 * Math.sin(angle);
        const reach = Math.cos(angle) / depth;
        const [tl, tr, br, bl] = closed;
        const mid = (tl[1] + bl[1]) / 2;
        const top = mid + (tl[1] - mid) / depth;
        const bottom = mid + (bl[1] - mid) / depth;
        const q = [[tr[0] + (tl[0] - tr[0]) * reach, top + (tr[1] - tl[1]) * (1 - Math.cos(angle)) * .12], tr, br,
        [br[0] + (bl[0] - br[0]) * reach, bottom + (br[1] - bl[1]) * (1 - Math.cos(angle)) * .12]]
            .map(([x, y]) => [x * w / sourceWidth, y * h / sourceHeight]);
        const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
        const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
        const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
        const den = dx1 * dy2 - dx2 * dy1;
        if (Math.abs(den) < .000001) return;
        const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
        const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3;
        const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
        leaf.style.transform = `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${x0},${y0},0,1)`;
    }
    function drawDoor() {
        let progress = Math.max(0, Math.min(1, (elapsed - 8500) / 3500));
        if (reducedMotion.matches && progress > 0) progress = 1;
        projectDoor(progress);
    }
    const cues = [
        { at: 0, phase: 0, text: 'You came here as a stranger, surrounded by pieces of a story you did not yet know.' },
        { at: 4000, phase: 1, text: 'You found the memories behind my family, the people I love, the places I have been, and the person I have become.' },
        { at: 8500, phase: 2, text: 'You rebuilt more than a computer. You brought seven chapters of my life together.' },
        { at: 13000, phase: 2, text: 'The door is open now. But my story is far from over. Thank you for being part of it.' },
        { at: 17500, phase: 3, text: 'Every suffering has a reason. There is always another chapter waiting to begin.' }
    ];
    const duration = 21500;
    let textRate = 1;
    function updateTextRate() {
        try {
            const speed = JSON.parse(localStorage.getItem('room01_settings') || '{}')?.textSpeed;
            textRate = speed === 'slow' ? 0.75 : speed === 'fast' ? 1.35 : 1;
        } catch { textRate = 1; }
    }
    let frame = 0, elapsed = 0, lastTime = 0, cue = -1, running = false, paused = false;
    function stop() { cancelAnimationFrame(frame); frame = 0; running = false; paused = false; }
    function renderStatistics() {
        const stats = game.getCompletionStatistics();
        $('endingPlayTime').textContent = game.formatPlayingTime(stats.playingTimeMs);
        $('endingMissionCount').textContent = `${stats.completedMissions} / ${stats.totalMissions}`;
        $('endingComponentCount').textContent = `${stats.collectedComponents} / ${stats.totalMissions}`;
        $('endingTimeNote').textContent = stats.playingTimeMs === null
            ? 'This game was completed before play-time tracking was added.'
            : stats.partialTime ? 'Time recorded since the statistics update; earlier play time is unavailable.'
                : 'Visible gameplay time from entering the room to escaping. Hidden tabs and the main menu are excluded.';
        const gallery = $('endingHardware');
        gallery.replaceChildren();
        game.getCollectedComponents().forEach(mission => {
            const card = document.createElement('div'); card.className = 'ending-hardware-card';
            const image = document.createElement('img'); image.src = gallery.dataset.imageBase + mission.image; image.alt = mission.reward;
            const name = document.createElement('strong'); name.textContent = mission.reward;
            const label = document.createElement('small'); label.textContent = 'Mission ' + String(mission.number).padStart(2, '0');
            card.append(image, name, label); gallery.appendChild(card);
        });
    }
    function show(id) {
        ['endingLocked', 'endingFilm', 'endingComplete'].forEach(name => $(name).hidden = name !== id);
        if (id === 'endingComplete') renderStatistics();
    }
    function allowed() { return game?.isDoorUnlocked() === true; }
    function locked() { stop(); show('endingLocked'); }
    function complete() {
        stop();
        if (!allowed() || !game.completeEscape()) { locked(); return; }
        show('endingComplete'); $('endingTitle').focus({ preventScroll: true });
    }
    function draw() {
        let next = 0;
        for (let i = 1; i < cues.length; i++) if (elapsed >= cues[i].at) next = i;
        if (next !== cue) { cue = next; stage.dataset.phase = String(cues[cue].phase); $('endingLine').textContent = cues[cue].text; }
        drawDoor();
        $('endingProgress').style.width = `${Math.min(100, elapsed / duration * 100)}%`;
    }
    function tick(now) {
        if (!running || paused) return;
        elapsed += Math.max(0, now - lastTime) * textRate; lastTime = now;
        if (elapsed >= duration) { complete(); return; }
        draw(); frame = requestAnimationFrame(tick);
    }
    function start() {
        stop(); if (!allowed()) { locked(); return; }
        updateTextRate(); elapsed = 0; cue = -1; running = true;
        show('endingFilm');
        stage.classList.add('ending-reset'); stage.dataset.phase = '0'; void stage.offsetWidth; stage.classList.remove('ending-reset');
        $('endingPause').textContent = 'Pause'; draw();
        lastTime = performance.now(); frame = requestAnimationFrame(tick);
    }
    function togglePause() {
        if (!running) return;
        if (!paused) {
            paused = true; cancelAnimationFrame(frame);
            stage.getAnimations?.({ subtree: true }).forEach(animation => animation.pause());
            $('endingPause').textContent = 'Resume';
        } else {
            paused = false; lastTime = performance.now();
            stage.getAnimations?.({ subtree: true }).forEach(animation => animation.play());
            $('endingPause').textContent = 'Pause'; frame = requestAnimationFrame(tick);
        }
    }
    window.addEventListener('resize', () => { if (running) drawDoor(); });
    reducedMotion.addEventListener('change', () => { if (running) drawDoor(); });
    $('endingPause').addEventListener('click', togglePause);
    $('endingSkip').addEventListener('click', complete);
    $('endingReplay').addEventListener('click', start);
    document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) togglePause(); });
    window.addEventListener('storage', e => { if (e.key === 'room01_progress' || e.key === null) location.reload(); });
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', e => { if (e.persisted) init(); });
    function init() { if (!allowed()) locked(); else if (game.hasEscaped()) show('endingComplete'); else start(); }
    init();
})();
