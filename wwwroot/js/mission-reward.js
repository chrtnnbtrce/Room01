/* Shared mission victory overlay. Rewards remain owned by Room01Game. */
(() => {
    'use strict';
    const assetBase = new URL('../images/computer/', document.currentScript.src);
    let dialog;
    const node = (tag, cls, text) => window.Room01Utils.element(tag, cls, text ?? undefined);
    function show(id, newlyCollected) {
        const game = window.Room01Game;
        const mission = game?.getMission(id);
        if (!mission || !game.isCompleted(id) || dialog?.open || document.documentElement.classList.contains('room01-access-denied')) return false;
        dialog?.remove();
        const previousFocus = document.activeElement;
        const count = game.getCollectedCount();
        const total = game.getMissions().length;
        const next = game.getNextMission();
        const current = node('dialog', 'room01-victory');
        dialog = current;
        current.setAttribute('aria-labelledby', 'room01-victory-title');
        current.setAttribute('aria-describedby', 'room01-victory-description');
        const panel = node('div', 'rv-panel');
        const kicker = node('p', 'rv-kicker', `MISSION ${String(mission.number).padStart(2, '0')} / ${String(total).padStart(2, '0')} — COMPLETE`);
        const heading = node('h2', 'rv-title', 'Congratulations!'); heading.id = 'room01-victory-title';
        const desc = node('p', 'rv-description', `You successfully completed ${mission.game} and recovered the ${mission.title} memory.`); desc.id = 'room01-victory-description';
        const reward = node('div', 'rv-reward');
        const label = node('p', 'rv-kicker', newlyCollected ? 'NEW COMPONENT COLLECTED' : 'COMPONENT ALREADY COLLECTED');
        const art = node('div', 'rv-art');
        const image = node('img', 'rv-image'); image.alt = mission.reward;
        const fallback = node('span', 'rv-fallback', mission.shortName); fallback.hidden = true;
        image.addEventListener('error', () => { image.hidden = true; fallback.hidden = false; });
        image.src = new URL(encodeURIComponent(mission.image), assetBase).href;
        art.append(image, fallback);
        reward.append(label, art, node('h3', 'rv-component', mission.reward), node('p', 'rv-reward-note', newlyCollected ? 'Added to your IT components inventory.' : 'Your original reward remains safe in your inventory.'));
        const progress = node('div', 'rv-progress');
        const bar = node('progress', 'rv-meter'); bar.max = total; bar.value = count; bar.setAttribute('aria-label', 'Components collected');
        progress.append(node('p', 'rv-progress-text', `${count} / ${total} components collected`), bar, node('p', 'rv-next', next ? `Next mission: ${next.title}` : 'All components recovered. The computer awaits.'));
        const button = node('button', 'rv-continue', 'VIEW RECOVERED MEMORY →'); button.type = 'button';
        panel.append(kicker, heading, desc, reward, progress, button); current.append(panel); document.body.append(current);
        button.addEventListener('click', () => current.close());
        current.addEventListener('close', () => { current.remove(); if (dialog === current) dialog = null; if (previousFocus instanceof HTMLElement && previousFocus.isConnected && !previousFocus.closest('[hidden]')) previousFocus.focus({ preventScroll: true }); });
        current.showModal(); button.focus({ preventScroll: true });
        return true;
    }
    window.Room01MissionReward = { show };
})();
