(() => {
    'use strict';
    const game = window.Room01Game, data = window.Room01FutureData;
    const $ = window.Room01Utils.byId;
    if (!game || !data || !Array.isArray(data.codes) || data.codes.length !== 4 ||
        !data.codes.every(c => /^[A-Z]+$/.test(c.word))) {
        $('futStatus').textContent = 'Game state or future data is missing. Check the script files.';
        $('futSubmit').disabled = true;
        return;
    }
    const photoBase = new URL('../images/future/', document.currentScript.src);
    const sculptureBase = new URL('sculptures/', photoBase);
    const sculptureIds = new Set(['career', 'world', 'japan', 'canada', 'family', 'decade']);
    const binary = letter => letter.charCodeAt(0).toString(2).padStart(8, '0');
    const node = window.Room01Utils.element;
    const paths = {
        build: '<path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M8 10h2m4 0h2"/>',
        globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
        japan: '<circle cx="12" cy="7" r="3"/><path d="M2 21l7-12 5 8 3-4 5 8H2m5-9 2 2 2-2"/>',
        mountain: '<path d="M2 20L10 5l5 9 2-4 5 10H2M7 11l3 3 3-3"/>',
        family: '<circle cx="12" cy="6" r="3"/><circle cx="4.5" cy="10" r="2"/><circle cx="19.5" cy="10" r="2"/><path d="M6 21v-5a6 6 0 0112 0v5M2 20v-4a3 3 0 013-3m17 7v-4a3 3 0 00-3-3"/>',
        compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2zM12 1v2m0 18v2"/>'
    };
    let index = 0, decoded = 0, attempts = 0, waiting = false, finished = false;
    function icon(name) {
        const el = node('span', 'fut-icon');
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.compass) + '</svg>';
        return el;
    }
    function updateStats() {
        $('futCount').textContent = `${decoded} / ${data.codes.length} decoded`;
        $('futProgress').max = data.codes.length;
        $('futProgress').value = decoded;
        $('futAttempts').textContent = `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`;
        $('futRounds').replaceChildren();
        data.codes.forEach((c, i) => {
            const tile = node('div', 'fut-round-tile' + (i < decoded ? ' done' : i === index ? ' active' : ''));
            tile.append(node('strong', '', `0${i + 1}`), node('span', '', i < decoded ? 'Decoded ✓' : i === index ? 'Current' : 'Locked'));
            $('futRounds').append(tile);
        });
    }
    function buildAlphabet() {
        $('futAlphabet').replaceChildren();
        for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
            const btn = node('button', 'fut-letter-key');
            btn.type = 'button';
            btn.setAttribute('aria-label', `${letter}: ${binary(letter)}. Add letter.`);
            btn.append(node('strong', '', letter), node('span', '', binary(letter)));
            btn.addEventListener('click', () => {
                if (waiting || finished) return;
                const input = $('futAnswer');
                if (input.value.length < 32) input.value += letter;
                input.focus({ preventScroll: true });
            });
            $('futAlphabet').append(btn);
        }
    }
    function renderRound() {
        const c = data.codes[index];
        waiting = false;
        $('futRound').textContent = `ENCRYPTED MEMORY 0${index + 1} / 0${data.codes.length}`;
        $('futCodeTitle').textContent = c.title;
        $('futBinary').replaceChildren(...Array.from(c.word, l => node('code', '', binary(l))));
        $('futClue').textContent = `HINT: ${c.clue}`;
        $('futAnswer').value = '';
        $('futAnswer').disabled = $('futSubmit').disabled = $('futClear').disabled = false;
        $('futNext').hidden = true;
        $('futStatus').className = '';
        $('futStatus').textContent = 'Ready to decode.';
        updateStats();
    }
    function check(e) {
        e.preventDefault();
        if (waiting || finished) return;
        const answer = $('futAnswer').value.trim().toUpperCase();
        if (!answer) { $('futStatus').textContent = 'Enter a word first.'; return; }
        attempts++;
        if (answer !== data.codes[index].word) {
            $('futStatus').className = 'wrong';
            $('futStatus').textContent = 'ACCESS DENIED — Check the guide and try again.';
            updateStats();
            $('futAnswer').focus();
            return;
        }
        decoded++;
        waiting = true;
        $('futAnswer').disabled = $('futSubmit').disabled = $('futClear').disabled = true;
        $('futStatus').className = 'correct';
        $('futStatus').textContent = 'ACCESS GRANTED — Memory decoded.';
        updateStats();
        if (decoded === data.codes.length) {
            const newlyCollected = game.completeMission('future');
            next();
            window.Room01MissionReward?.show('future', newlyCollected);
            return;
        } else $('futNext').textContent = 'NEXT MEMORY →';
        $('futNext').hidden = false;
        $('futNext').focus({ preventScroll: true });
    }
    function next() {
        if (!waiting || finished) return;
        if (decoded === data.codes.length) {
            showSuccess();
            window.Room01Audio?.play('paper');
        } else {
            index++;
            renderRound();
            $('futAnswer').focus({ preventScroll: true });
        }
    }
    let lastExhibit = 0;
    function makePhoto(d, detail = false) {
        const art = node('span', detail ? 'fut-exhibit-photo' : 'fut-art');
        art.append(icon(d.icon));
        if (d.photo) {
            const img = node('img', '');
            img.alt = d.label;
            img.addEventListener('load', () => art.replaceChildren(img));
            img.src = new URL(encodeURIComponent(d.photo), photoBase).href;
        }
        return art;
    }
    function showGallery(restoreFocus = false) {
        $('futGallery').hidden = false;
        $('futExhibit').hidden = true;
        $('futMemoryTitle').textContent = 'The Museum of My Future.';
        $('futMemorySubtitle').textContent = "A collection of memories I haven't made yet.";
        if (restoreFocus) $('futCards').children[lastExhibit]?.focus({ preventScroll: true });
        document.querySelector('.fut-scene').scrollTop = 0;
    }
    function chooseDream(i) {
        const d = data.dreams[i];
        if (!d) return;
        lastExhibit = i;
        const photo = node('figure', 'fut-exhibit-frame');
        photo.append(makePhoto(d, true), node('figcaption', '', 'Someday — ' + d.label));
        const info = node('div', 'fut-exhibit-info');
        // Reuse the original story, selecting its first two sentences for the compact exhibit.
        const story = (d.story.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [d.story]).slice(0, 2).join('').trim();
        info.append(node('small', 'fut-kicker', 'EXHIBIT ' + String(i + 1).padStart(2, '0') + ' — SOMEDAY'),
            node('h3', '', d.label), node('h4', '', d.title), node('p', '', story), node('p', 'fut-exhibit-caption', d.caption));
        $('futDetail').replaceChildren(photo, info);
        $('futExhibitNumber').textContent = 'EXHIBIT ' + String(i + 1).padStart(2, '0') + ' / ' + String(data.dreams.length).padStart(2, '0');
        $('futGallery').hidden = true;
        $('futExhibit').hidden = false;
        $('futMemoryTitle').textContent = d.label + '.';
        $('futMemorySubtitle').textContent = 'A glimpse of the life I hope to live.';
        $('futMemoryTitle').focus({ preventScroll: true });
        document.querySelector('.fut-scene').scrollTop = 0;
    }
    function showSuccess() {
        if (!game.isCompleted('future')) return;
        finished = true;
        $('futGame').hidden = true;
        $('futSuccess').hidden = false;
        $('futCards').replaceChildren();
        data.dreams.forEach((d, i) => {
            const card = node('button', 'fut-card');
            card.type = 'button';
            card.setAttribute('aria-label', 'Explore ' + d.label);
            const sculpture = node('span', 'fut-sculpture');
            sculpture.append(icon(d.icon));
            if (sculptureIds.has(d.id)) {
                const img = node('img', 'fut-sculpture-image');
                img.alt = '';
                img.draggable = false;
                img.addEventListener('load', () => sculpture.replaceChildren(img), { once: true });
                img.src = new URL(d.id + '.png', sculptureBase).href;
            }
            card.append(sculpture, node('strong', '', d.label));
            card.addEventListener('click', () => chooseDream(i));
            $('futCards').append(card);
        });
        showGallery();
        $('futMemoryTitle').focus({ preventScroll: true });
    }
    $('futBackGallery').addEventListener('click', () => showGallery(true));
    function start() {
        index = decoded = attempts = 0;
        waiting = finished = false;
        $('futGame').hidden = false;
        $('futSuccess').hidden = true;
        renderRound();
        document.querySelector('.fut-scene').scrollTop = 0;
    }
    $('futForm').addEventListener('submit', check);
    $('futNext').addEventListener('click', next);
    $('futClear').addEventListener('click', () => { $('futAnswer').value = ''; $('futAnswer').focus(); });
    $('futRestart').addEventListener('click', start);
    $('futReplay').addEventListener('click', start);
    buildAlphabet();
    if (game.isCompleted('future')) showSuccess(); else start();
})();
