(() => {
    'use strict';
    const game = window.Room01Game;
    const data = window.Room01HobbiesData;
    const $ = window.Room01Utils.byId;
    if (!game || !data || !Array.isArray(data.rounds) || data.rounds.length !== 5 || !Array.isArray(data.cards)) {
        $('hobStatus').textContent = 'Unable to load the arcade. Check game-state.js and hobbies-data.js.';
        $('hobAction').disabled = true;
        return;
    }
    const paths = {
        bed: '<path d="M3 18V6m0 8h18v4m-18-7h18v3M6 11V8h5v3M3 18v2m18-2v2"/>',
        food: '<path d="M4 12h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zm-2 0h20M8 8c-2-2 2-3 0-5m4 5c-2-2 2-3 0-5m4 5c-2-2 2-3 0-5"/>',
        music: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M8 5a8 8 0 0 0-3 7m14 0a7 7 0 0 1-5 7"/>',
        screen: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3zM7 2l5 3 5-3"/>',
        game: '<path d="M8 7h8c4 0 5 4 6 8s-2 6-5 3l-2-2H9l-2 2c-3 3-6 1-5-3s2-8 6-8zm-2 5h4m-2-2v4m8-2h.01m3 2h.01"/>',
        flower: '<path d="M12 11v10m0-4c-6 0-8-4-8-6 4 0 7 2 8 6zm0 0c6 0 8-4 8-6-4 0-7 2-8 6zM12 11C5 10 5 3 9 3l3 3 3-3c4 0 4 7-3 8z"/>',
        palette: '<path d="M12 3a9 9 0 1 0 0 18h1c2 0 3-2 1-3s0-3 2-3h2a3 3 0 0 0 3-3 9 9 0 0 0-9-9z"/><circle cx="7" cy="10" r=".7"/><circle cx="11" cy="7" r=".7"/><circle cx="16" cy="8" r=".7"/><circle cx="7" cy="15" r=".7"/>',
        style: '<path d="m7 3 5 3 5-3 4 5-4 3v10H7V11L3 8zM9 17h6"/>',
        bag: '<path d="M5 7h14l2 14H3zM9 8V5a3 3 0 0 1 6 0v3"/>',
        check: '<path d="m5 12 5 5L20 7"/>',
        lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
    };
    function icon(name) {
        const span = document.createElement('span');
        span.className = 'hob-icon';
        span.setAttribute('aria-hidden', 'true');
        span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.flower) + '</svg>';
        return span;
    }
    const el = window.Room01Utils.element;
    const rounds = data.rounds;
    const widths = [32, 29, 26, 23, 22];
    const durations = [2800, 2500, 2200, 1950, 1800];
    let index = 0, attempts = 0, state = 'ready', frame = 0, elapsed = 0, last = 0, position = 0, target = 0, width = 32;
    function cancel() { if (frame) cancelAnimationFrame(frame); frame = 0; }
    function move(value) { position = Math.min(100, Math.max(0, value)); $('hobNeedle').style.left = position + '%'; }
    function status(text) { $('hobStatus').textContent = text; }
    function stats() {
        $('hobCount').textContent = `${index} / ${rounds.length} memories`;
        $('hobProgress').max = rounds.length;
        $('hobProgress').value = index;
        $('hobAttempts').textContent = `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`;
        $('hobRounds').replaceChildren(...rounds.map((r, i) => {
            const tile = el('div', 'hob-round-tile' + (i < index ? ' collected' : i === index ? ' current' : ''));
            tile.append(icon(i < index ? 'check' : i === index ? r.icon : 'lock'), el('span', '', `0${i + 1}`));
            tile.setAttribute('aria-label', r.title + (i < index ? ' recovered' : i === index ? ' current round' : ' locked'));
            return tile;
        }));
    }
    function controls() {
        $('hobAction').textContent = ({ ready: 'START ROUND', running: 'STOP INDICATOR', retry: 'TRY AGAIN', won: 'NEXT ROUND', paused: 'RESUME ROUND' })[state] || 'START ROUND';
        $('hobPause').disabled = state !== 'running' && state !== 'paused';
        $('hobPause').textContent = state === 'paused' ? 'Resume' : 'Pause';
        $('hobRelaxed').disabled = state === 'running' || state === 'paused';
    }
    function setupRound() {
        cancel();
        const r = rounds[index];
        width = $('hobRelaxed').checked ? Math.max(38, widths[index]) : widths[index];
        target = 12 + Math.random() * (76 - width);
        $('hobZone').style.left = target + '%';
        $('hobZone').style.width = width + '%';
        $('hobRound').textContent = `ROUND 0${index + 1} / 0${rounds.length}`;
        $('hobRoundTitle').textContent = r.title;
        $('hobRoundClue').textContent = r.clue;
        $('hobRoundIcon').replaceChildren(icon(r.icon));
        state = 'ready'; elapsed = 0; last = 0; move(0); stats(); controls();
        status('Start the round, then stop inside the gold target.');
        $('hobMeter').classList.remove('hit', 'miss');
    }
    function advance(now) {
        if (state !== 'running') return;
        if (!last) last = now;
        elapsed += Math.max(0, now - last); last = now;
        const duration = durations[index] * ($('hobRelaxed').checked ? 2 : 1);
        const phase = (elapsed / duration) % 2;
        move((phase <= 1 ? phase : 2 - phase) * 100);
        frame = requestAnimationFrame(advance);
    }
    function begin() {
        cancel(); elapsed = 0; last = 0; move(0); state = 'running';
        $('hobMeter').classList.remove('hit', 'miss'); controls();
        status('Watch the indicator. Stop it inside the gold zone.');
        frame = requestAnimationFrame(advance);
    }
    function pause() {
        if (state !== 'running') return;
        cancel(); state = 'paused'; controls(); status('Paused. Resume when ready.');
    }
    function resume() {
        if (state !== 'paused') return;
        state = 'running'; last = 0; controls(); status('Find the perfect moment.');
        frame = requestAnimationFrame(advance);
    }
    function stop() {
        if (state !== 'running') return;
        cancel(); attempts++;
        if (position >= target && position <= target + width) {
            $('hobMeter').classList.add('hit'); index++; stats();
            if (index === rounds.length) {
                state = 'finished'; const newlyCollected = game.completeMission('hobbies');
                showSuccess(); window.Room01MissionReward?.show('hobbies', newlyCollected); window.Room01Audio?.play('paper'); return;
            }
            state = 'won'; status('Memory recovered! Continue to the next round.');
        } else {
            $('hobMeter').classList.add('miss'); state = 'retry'; stats();
            status('A little early or late! Try again — your recovered memories are safe.');
        }
        controls();
    }
    function action() {
        if (state === 'running') stop();
        else if (state === 'paused') resume();
        else if (state === 'won') { setupRound(); begin(); }
        else if (state === 'ready' || state === 'retry') begin();
    }
    // The cabinet groups existing archive entries; hobbies-data.js remains the source of favorites.
    const cardById = new Map(data.cards.map(card => [card.id, card]));
    const categories = [
        {
            name: 'My Cozy Corner', title: 'My kind of peaceful day.', art: 'rest',
            groups: ['rest', 'day'], story: 'I enjoy having time to recharge and do the things I love at my own pace.'
        },
        {
            name: 'Comfort Food', title: 'A little taste of happiness.', art: 'food',
            groups: ['food'], story: 'Ice cream is especially comforting whenever I am having a bad day.'
        },
        {
            name: 'My Soundtrack', title: 'Always on repeat.', art: 'music',
            groups: ['music'], story: cardById.get('music')?.text || ''
        },
        {
            name: 'Entertainment', title: 'One more episode, one more game.', art: 'screen',
            groups: ['watch', 'game'], story: 'Superheroes, Korean dramas, and a little gaming time are some of my favorite escapes.'
        },
        {
            name: 'My Aesthetic', title: 'A little touch of me.', art: 'style',
            groups: ['colors', 'flowers', 'style'], story: 'From my favorite flowers to my personal style, these are the little details that feel like me.'
        }
    ];
    // Decorative, local SVG objects. No external images or libraries required.
    const illustrations = {
        rest: '<ellipse cx="80" cy="89" rx="68" ry="5" fill="#1c140e" opacity=".55"/><path d="M15 29V84m130-32v32" stroke="#8d6544" stroke-width="7"/><rect x="18" y="48" width="124" height="29" rx="3" fill="#a58c70" stroke="#c3a27a"/><rect x="24" y="35" width="40" height="22" rx="6" fill="#e2cdb0"/><path d="M65 44Q91 41 141 49V75H65Z" fill="#7b8067" stroke="#a4aa83"/><path d="M75 49V72M89 49V72M103 49V72M117 49V72" stroke="#a7ac83" opacity=".4"/><path d="M114 5a15 15 0 1 0 15 22A15 15 0 0 1 114 5Z" fill="#d8b783"/><path d="M30 78H141" stroke="#c3a27a" stroke-width="4"/>',
        food: '<ellipse cx="80" cy="88" rx="65" ry="5" fill="#1c140e" opacity=".55"/><g transform="rotate(-12 45 49)"><path d="M18 29L63 29L52 84L28 84Z" fill="#d5b585" stroke="#9a734a"/><ellipse cx="40" cy="29" rx="23" ry="13" fill="#d3b17d" stroke="#9a734a"/><path d="M23 27L32 21L42 30L50 20L57 27" stroke="#7d8758" stroke-width="7" fill="none"/><path d="M29 30l10-5 13 6" stroke="#a15d46" stroke-width="6"/><path d="M23 44L56 62M27 57L53 73" stroke="#b28a5e"/></g><path d="M91 45L114 88L138 45Z" fill="#c4975e" stroke="#9d754c"/><circle cx="114" cy="31" r="23" fill="#dfc4a4" stroke="#c09d80"/><path d="M95 54L124 70M99 65L117 78M105 79L132 51M98 64L119 46" stroke="#9d754c" stroke-width="1.5"/>',
        music: '<ellipse cx="80" cy="90" rx="68" ry="5" fill="#1c140e" opacity=".55"/><rect x="10" y="10" width="140" height="76" rx="4" fill="#765339" stroke="#b99a70"/><rect x="15" y="15" width="130" height="66" rx="2" fill="#9a7350"/><g class="hob-vinyl"><circle cx="59" cy="48" r="31" fill="#1f211e" stroke="#d1b087"/><circle cx="59" cy="48" r="25" fill="none" stroke="#484940"/><circle cx="59" cy="48" r="20" fill="none" stroke="#484940"/><circle cx="59" cy="48" r="13" fill="none" stroke="#484940"/><circle cx="59" cy="48" r="9" fill="#b28b59"/><circle cx="59" cy="48" r="2" fill="#211b14"/><path d="M37 29A29 29 0 0 1 49 21M75 69A27 27 0 0 1 67 73" fill="none" stroke="#b5ae99" stroke-width="2" opacity=".55" stroke-linecap="round"/><path d="M56 42h6" stroke="#f0d4a4" stroke-width="1.5" stroke-linecap="round"/></g><path d="M129 24L109 49L84 61" stroke="#e1c69b" stroke-width="3" fill="none"/><circle cx="129" cy="24" r="5" fill="#bfa180"/><rect x="120" y="68" width="17" height="6" rx="2" fill="#2d241b"/>',
        screen: '<ellipse cx="80" cy="89" rx="65" ry="5" fill="#1c140e" opacity=".55"/><rect x="26" y="5" width="108" height="62" rx="5" fill="#82694f" stroke="#c4a477"/><rect x="34" y="13" width="92" height="44" rx="4" fill="#263333"/><path d="M70 23L93 35L70 47Z" fill="#d2b58a"/><path d="M60 67V73H100V67" stroke="#ac8c65" stroke-width="3"/><path d="M46 58Q29 55 24 76Q21 92 37 85L49 77H111L123 85Q139 92 136 76Q131 55 114 58Z" fill="#aaa18a" stroke="#ddc9a4"/><path d="M45 64V75M40 69H50" stroke="#473a2e" stroke-width="3"/><circle cx="117" cy="65" r="3" fill="#88584b"/><circle cx="124" cy="72" r="3" fill="#88584b"/><circle cx="72" cy="69" r="2" fill="#5f584c"/><circle cx="87" cy="69" r="2" fill="#5f584c"/>',
        style: '<ellipse cx="80" cy="91" rx="65" ry="5" fill="#1c140e" opacity=".55"/><path d="M49 64L38 24M59 63L59 15M68 65L87 30" stroke="#85906a" stroke-width="3"/><path d="M49 47Q30 43 30 36Q46 36 49 47M67 48Q87 42 92 43Q85 54 67 53" fill="#7d875f"/><path d="M27 14Q38 24 49 14V28Q38 40 27 28Z" fill="#b98b83"/><path d="M48 5Q59 15 70 5V19Q59 31 48 19Z" fill="#e1cbb6"/><circle cx="87" cy="25" r="13" fill="#a36860"/><path d="M78 25Q87 10 96 25Q87 39 78 25Z" fill="#c18d83"/><path d="M34 57L45 87H78L88 57Z" fill="#b59a7b" stroke="#d6b990"/><path d="M40 63H82M43 72H79" stroke="#93734e"/><rect x="110" y="59" width="13" height="29" rx="2" fill="#c2a278"/><path d="M112 59V42L121 34V59Z" fill="#9f645f"/><rect x="130" y="68" width="18" height="20" rx="3" fill="#28231e" stroke="#b99a73"/>'
    };
    function cabinetArt(name) {
        const art = el('span', 'hob-object-art');
        art.setAttribute('aria-hidden', 'true');
        art.innerHTML = '<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg">' + illustrations[name] + '</svg>';
        return art;
    }
    // Lyric excerpt supplied by the user.
    const soundtrackLyrics = [
        "Sa pagdating ng ating pilak at ginto",
        "Diyamante ma'y abutin, ikaw pa rin aking bituin",
        "Natatangi kong dalangin 'gang sa huling siglo",
        "Sa huli, palagi",
        "Babalik pa rin sa yakap mo",
        "Mahal, sa huli, palagi",
        "Pipiliin kong maging sa 'yo",
        "Ulit-ulitin man",
        "Nais kong malaman mong",
        "Iyo ako",
        "palagi"
    ];
    let lyricsPage = 0;
    const lyricsPerPage = 3;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let recordSpinning = false;
    function setRecordSpin(spinning) {
        recordSpinning = spinning;
        $('hobDetailArt').classList.toggle('hob-spinning', spinning);
        $('hobSpinToggle').textContent = spinning ? 'Pause record' : 'Spin record';
        $('hobSpinToggle').setAttribute('aria-pressed', String(spinning));
    }
    function renderLyrics() {
        const lines = soundtrackLyrics.filter(line => typeof line === 'string' && line.trim());
        const pages = Math.max(1, Math.ceil(lines.length / lyricsPerPage));
        lyricsPage = Math.max(0, Math.min(lyricsPage, pages - 1));
        $('hobLyricsText').textContent = lines.length ? lines.slice(lyricsPage * lyricsPerPage, (lyricsPage + 1) * lyricsPerPage).join('\n') : 'Lyrics will appear here when added.';
        $('hobLyricsNav').hidden = pages <= 1;
        $('hobLyricsPrev').disabled = lyricsPage === 0;
        $('hobLyricsNext').disabled = lyricsPage === pages - 1;
        $('hobLyricsPage').textContent = `${lyricsPage + 1} / ${pages}`;
    }
    $('hobSpinToggle').addEventListener('click', () => setRecordSpin(!recordSpinning));
    $('hobLyricsPrev').addEventListener('click', () => { lyricsPage--; renderLyrics(); });
    $('hobLyricsNext').addEventListener('click', () => { lyricsPage++; renderLyrics(); });
    let activeCategory = -1;
    function renderCabinet() {
        $('hobCabinet').replaceChildren(...categories.map((category, i) => {
            const button = el('button', 'hob-compartment');
            button.type = 'button';
            button.setAttribute('aria-label', 'Open ' + category.name);
            const number = el('span', 'hob-compartment-number', `0${i + 1}`);
            const shelf = el('span', 'hob-shelf');
            shelf.append(cabinetArt(category.art));
            button.append(number, shelf, el('span', 'hob-nameplate', category.name));
            button.addEventListener('click', () => openCategory(i));
            return button;
        }));
    }
    function openCategory(i) {
        const category = categories[i];
        if (!category || !$('hobGame').hidden) return;
        activeCategory = i;
        $('hobCabinetView').hidden = true;
        $('hobDetailView').hidden = false;
        $('hobMemoryTitle').textContent = category.name + '.';
        $('hobMemorySubtitle').textContent = 'A little piece of who I am.';
        $('hobDetailNumber').textContent = `LITTLE JOY 0${i + 1} / 05`;
        $('hobDetailTitle').textContent = category.title;
        $('hobDetailArt').replaceChildren(cabinetArt(category.art));
        const isSoundtrack = category.art === 'music';
        $('hobSoundtrack').hidden = !isSoundtrack;
        setRecordSpin(isSoundtrack && !reducedMotion.matches);
        if (isSoundtrack) { lyricsPage = 0; renderLyrics(); }
        const items = [];
        category.groups.forEach(id => {
            const card = cardById.get(id);
            if (!card) return;
            const tags = id === 'day' ? ['Window shopping'] : card.colors?.map(c => c.name) || card.tags || [];
            tags.forEach((label, index) => {
                const item = el('div', 'hob-favorite');
                if (card.colors) {
                    const sample = el('span', 'hob-color-sample');
                    sample.style.backgroundColor = card.colors[index].hex;
                    item.append(sample);
                } else {
                    item.append(icon(card.icon));
                }
                item.append(el('span', '', label));
                items.push(item);
            });
        });
        $('hobDetailItems').replaceChildren(...items);
        $('hobDetailStory').textContent = category.story;
        $('hobMemoryTitle').focus({ preventScroll: true });
        document.querySelector('.hob-scene').scrollTop = 0;
    }
    function showCabinet(restoreFocus = false) {
        setRecordSpin(false);
        $('hobMemoryTitle').textContent = 'The Cabinet of Little Joys.';
        $('hobMemorySubtitle').textContent = 'Happiness lives in the little things.';
        $('hobDetailView').hidden = true;
        $('hobCabinetView').hidden = false;
        if (restoreFocus && activeCategory >= 0) $('hobCabinet').children[activeCategory]?.focus({ preventScroll: true });
        activeCategory = -1;
        document.querySelector('.hob-scene').scrollTop = 0;
    }
    $('hobBackCabinet').addEventListener('click', () => showCabinet(true));
    function showSuccess() {
        if (!game.isCompleted("hobbies")) return;
        cancel(); state = 'finished';
        $('hobGame').hidden = true; $('hobSuccess').hidden = false;
        renderCabinet();
        showCabinet();
        $('hobSuccess').querySelector('h2').focus({ preventScroll: true });
        document.querySelector('.hob-scene').scrollTop = 0;
    }
    function reset() {
        setRecordSpin(false);
        cancel(); index = 0; attempts = 0;
        $('hobGame').hidden = false; $('hobSuccess').hidden = true;
        setupRound(); document.querySelector('.hob-scene').scrollTop = 0;
    }
    $('hobAction').addEventListener('click', action);
    $('hobPause').addEventListener('click', () => state === 'paused' ? resume() : pause());
    $('hobRestart').addEventListener('click', reset);
    $('hobReplay').addEventListener('click', reset);
    $('hobRelaxed').addEventListener('change', () => { if (state === 'ready' || state === 'retry') setupRound(); });
    window.addEventListener('keydown', e => {
        if ($('hobGame').hidden || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (e.key === 'Escape') { if (state === 'running' || state === 'paused') { e.preventDefault(); state === 'paused' ? resume() : pause(); } return; }
        if (e.code === 'Space' && !e.target?.closest?.('button, input, a, textarea, select, [contenteditable]')) { e.preventDefault(); action(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.addEventListener('pagehide', pause);
    if (game.isCompleted('hobbies')) showSuccess(); else reset();
})();
