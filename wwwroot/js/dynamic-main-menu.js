/* Main menu: uses the same validated game state as the room. */
(() => {
    'use strict';
    const game = window.Room01Game;
    if (!game) return;
    const byId = id => document.getElementById(id);
    const start = byId('startGameBtn'), resume = byId('menuContinueBtn');
    const profile = byId('menuProfileBtn'), newGame = byId('menuNewGameBtn');
    const summary = byId('menuSaveSummary'), dialog = byId('menuNewGameDialog');
    function render() {
        const stats = game.getCompletionStatistics();
        const saved = game.hasStartedGame();
        const done = game.hasEscaped();
        start.hidden = saved;
        // Keep the original menu artwork and only display relevant actions.
        resume.hidden = !saved || done;
        newGame.hidden = summary.hidden = !saved;
        profile.hidden = !done;
        byId('howToPlayBtn').hidden = saved;
        byId('creditsBtn').hidden = saved;
        resume.classList.toggle('start-button', !done);
        byId('menuContinueLabel').textContent = done ? 'CONTINUE EXPLORING' : 'CONTINUE GAME';
        byId('menuSaveStatus').textContent = done ? 'STORY COMPLETE' : 'SAVED PROGRESS FOUND';
        byId('menuMemoryCount').textContent = `${stats.completedMissions} / ${stats.totalMissions}`;
        const bar = byId('menuSaveProgress');
        bar.max = stats.totalMissions; bar.value = stats.completedMissions;
        const next = game.getNextMission();
        const objective = done ? 'Your personal archive is unlocked.' : next ?
            `Next: Mission ${String(next.number).padStart(2, '0')} — ${next.title}` :
            !game.isComputerAssembled() ? 'Next: Assemble the computer' :
                !game.hasBootedComputer() ? 'Next: Power on the computer' :
                    !game.isDoorUnlocked() ? 'Next: Unlock the door' : 'Next: Escape the room';
        byId('menuNextObjective').textContent = objective;
        byId('menuPlayTime').textContent = `PLAY TIME: ${game.formatPlayingTime(stats.playingTimeMs)}${stats.partialTime ? ' (PARTIAL)' : ''}`;
        if (!saved && dialog.open) dialog.close();
    }
    newGame.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
    byId('menuCancelNew').addEventListener('click', () => dialog.close());
    byId('menuConfirmNew').addEventListener('click', event => {
        event.preventDefault();
        // Navigation is deliberately in the same tab after confirmation.
        const destination = start.href;
        game.resetProgress();
        location.assign(destination);
    });
    window.addEventListener('room01:progressChanged', render);
    window.addEventListener('pageshow', render);
    window.addEventListener('storage', event => { if (event.key === 'room01_play_clock') render(); });
    render();
})();
