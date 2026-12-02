(() => {
    'use strict';
    const game = window.Room01Game;
    const $ = window.Room01Utils.byId;
    const stage = $('endingStage');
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
