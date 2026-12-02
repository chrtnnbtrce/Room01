(() => {
    'use strict';
    const $ = window.Room01Utils.byId;
    const data = window.Room01TravelData, game = window.Room01Game;
    const canvas = $('roadCanvas'), ctx = canvas?.getContext('2d');
    if (!ctx || !game || !data?.destinations?.length) {
        $('roadStatus').textContent = 'Unable to load the road trip. Check places-data.js and game-state.js.';
        $('roadStart').disabled = true;
        return;
    }
    const photoBase = new URL('../images/places/', document.currentScript.src);
    const destinations = data.destinations, total = destinations.length;
    const W = 420, H = 500, lanes = [130, 210, 290], carY = 430;
    let stage = 0, lane = 1, carX = lanes[1], distance = 0, slow = 0;
    let objects = [], wave = 0, nextSpawn = 0, last = null, raf = 0, running = false, finished = false;
    const palettes = [
        { grass: '#68764f', edge: '#89836a', tree: '#3e5738', light: '#849255' },
        { grass: '#9a8060', edge: '#c1a27a', tree: '#85654a', light: '#d0a36f' },
        { grass: '#71865d', edge: '#d0b889', tree: '#466446', light: '#8ca06c' }
    ];
    const el = window.Room01Utils.element;
    function status(text) { $('roadStatus').textContent = text; }
    function rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    function ellipse(x, y, rx, ry, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
    function line(x, y, x2, y2, color, width = 1) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); }
    function poly(points, fill, stroke) { ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); } }
    function tree(x, y, p, palm = false) {
        ellipse(x + 7, y + 8, 19, 12, '#222d254f'); rect(x - 3, y - 4, 6, 24, '#725239');
        if (palm) { for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; line(x, y - 8, x + Math.cos(a) * 23, y - 8 + Math.sin(a) * 14, p.tree, 5); } }
        else { ellipse(x, y - 7, 17, 20, p.tree); ellipse(x - 5, y - 13, 11, 12, p.light); }
    }
    function scenery() {
        const s = Math.min(stage, total - 1), p = palettes[s % palettes.length];
        rect(0, 0, W, H, p.grass); rect(0, 0, 83, H, p.edge); rect(337, 0, 83, H, p.edge);
        if (s === 2) { rect(365, 0, 55, H, '#587b82'); for (let y = -30 + (distance * .5) % 42; y < H; y += 42) { line(370, y, 407, y + 5, '#9ab0a6', 2); } }
        rect(90, 0, 240, H, '#45453d'); rect(90, 0, 4, H, '#d8c7a1'); rect(326, 0, 4, H, '#d8c7a1');
        for (let y = -40 + distance % 48; y < H; y += 48) { rect(169, y, 2, 25, '#c1b391'); rect(249, y, 2, 25, '#c1b391'); }
        for (let i = -1; i < 6; i++) {
            const y = i * 100 + (distance * .8) % 100;
            if (s === 1) {
                const x = i % 2 === 0 ? 44 : 374; ellipse(x, y, 24, 24, '#c5a475'); ctx.strokeStyle = '#78533c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(x, y, x + Math.cos(a) * 20, y + Math.sin(a) * 20, '#78533c'); ellipse(x + Math.cos(a) * 23, y + Math.sin(a) * 23, 4, 4, k % 2 ? '#ad6853' : '#e1c088'); } line(x, y, x - 13, y + 28, '#78533c', 3); line(x, y, x + 13, y + 28, '#78533c', 3);
            } else { tree(39, y, p, s === 2); tree(s === 2 ? 350 : 379, y + 35, p, s === 2); }
        }
    }
    function drawPostcard(x, y) { ctx.save(); ctx.translate(x, y); ctx.rotate(-.10); rect(-24, -18, 48, 36, '#745338'); rect(-22, -16, 44, 32, '#ead0a1'); rect(-18, -12, 36, 20, '#82936c'); poly([[-18, 8], [-6, -7], [2, 3], [9, -5], [18, 8]], '#45644d'); ellipse(12, -7, 4, 4, '#ead0a1'); line(-16, 12, 8, 12, '#8d6845', 1.5); ctx.restore(); }
    function drawObstacle(o) { const x = lanes[o.lane], y = o.y; ellipse(x + 3, y + 7, 23, 11, '#26251f88'); if (o.kind === 'barrier') { rect(x - 24, y - 12, 48, 22, '#ab7047'); for (let i = 0; i < 3; i++)poly([[x - 24 + i * 16, y + 10], [x - 16 + i * 16, y - 12], [x - 9 + i * 16, y - 12], [x - 17 + i * 16, y + 10]], '#e0c59b'); rect(x - 20, y + 10, 5, 8, '#63513d'); rect(x + 15, y + 10, 5, 8, '#63513d'); } else { poly([[x - 24, y + 10], [x - 18, y - 11], [x - 3, y - 20], [x + 13, y - 15], [x + 23, y + 5], [x + 14, y + 14]], '#898479', '#535148'); line(x - 18, y - 11, x - 2, y + 4, '#b3ad9e', 2); line(x - 2, y + 4, x + 13, y - 15, '#b3ad9e', 2); } }
    function drawCar() { const x = carX, y = carY; ellipse(x + 3, y + 7, 24, 37, '#15181188'); for (const dx of [-20, 14]) { rect(x + dx, y - 27, 6, 19, '#24231e'); rect(x + dx, y + 13, 6, 19, '#24231e'); } ctx.fillStyle = slow > 0 ? '#b08d61' : '#9e5e42'; ctx.beginPath(); ctx.roundRect(x - 17, y - 35, 34, 70, 8); ctx.fill(); rect(x - 13, y - 30, 26, 13, '#bb8660'); poly([[x - 13, y - 13], [x + 13, y - 13], [x + 10, y - 2], [x - 10, y - 2]], '#40555b'); rect(x - 12, y + 2, 24, 14, '#ba8b65'); poly([[x - 10, y + 19], [x + 10, y + 19], [x + 13, y + 26], [x - 13, y + 26]], '#40555b'); rect(x - 13, y - 34, 8, 4, '#e6d6ac'); rect(x + 5, y - 34, 8, 4, '#e6d6ac'); rect(x - 13, y + 29, 8, 4, '#df8d6a'); rect(x + 5, y + 29, 8, 4, '#df8d6a'); }
    function draw() { scenery(); objects.forEach(o => o.kind === 'postcard' ? drawPostcard(lanes[o.lane], o.y) : drawObstacle(o)); drawCar(); }
    function updateHud() { const d = destinations[Math.min(stage, total - 1)]; $('roadCheckpoint').textContent = d.name; $('roadTheme').textContent = d.theme; $('roadCount').textContent = `${stage} / ${total}`; $('roadProgress').max = total; $('roadProgress').value = stage; $('roadStops').replaceChildren(...destinations.map((item, i) => { const li = el('li', i < stage ? 'collected' : ''); li.append(el('span', '', item.name), el('span', '', i < stage ? '✓' : i === stage ? 'Current' : 'Pending')); return li; })); }
    // Every third row contains one postcard. A missed postcard returns in a later row.
    // Each obstacle row has two open lanes. The spacing gives time to steer.
    function spawn() { const kind = wave % 3 === 2 ? 'postcard' : wave % 2 === 0 ? 'rock' : 'barrier'; objects.push({ kind, lane: (wave + stage * 2) % 3, y: -25 }); wave++; }
    function update(dt) {
        const speed = slow > 0 ? 95 : 175; slow = Math.max(0, slow - dt); distance += speed * dt; carX += (lanes[lane] - carX) * Math.min(1, dt * 18); nextSpawn -= speed * dt; if (nextSpawn <= 0) { spawn(); nextSpawn += 160; }
        for (const o of objects) { o.y += speed * dt; if (Math.abs(o.y - carY) < (o.kind === 'postcard' ? 32 : 41) && Math.abs(lanes[o.lane] - carX) < (o.kind === 'postcard' ? 34 : 39) && !o.hit) { o.hit = true; if (o.kind === 'postcard') { stage++; updateHud(); window.Room01Audio?.play('paper'); if (stage === total) { finish(); return; } objects = []; wave = 0; nextSpawn = 25; status('Postcard collected! Next stop: ' + destinations[stage].name + '.'); return; } else { slow = 1.3; status('Obstacle hit — slow down and keep going.'); } } }
        objects = objects.filter(o => !o.hit && o.y < H + 45);
    }
    function tick(now) { if (!running) return; const dt = last === null ? 0 : Math.min((now - last) / 1000, .05); last = now; update(dt); draw(); if (running) raf = requestAnimationFrame(tick); }
    function steer(delta) { if (running) lane = Math.max(0, Math.min(2, lane + delta)); }
    function stop() { running = false; cancelAnimationFrame(raf); last = null; }
    function overlay(title, text, button) { $('roadOverlayTitle').textContent = title; $('roadOverlayText').textContent = text; $('roadStart').textContent = button; $('roadOverlay').hidden = false; }
    function begin() { if (running || finished) return; running = true; last = null; $('roadOverlay').hidden = true; $('roadPause').disabled = false; status('Steer toward the golden postcards.'); raf = requestAnimationFrame(tick); }
    function pause() { if (!running) return; stop(); $('roadPause').disabled = true; overlay('Journey paused', 'Your postcards are safe. Continue when ready.', 'RESUME JOURNEY'); status('Paused.'); }
    function reset() { stop(); stage = 0; lane = 1; carX = lanes[1]; distance = 0; slow = 0; objects = []; wave = 0; nextSpawn = 25; finished = false; $('roadGame').hidden = false; $('travelSuccess').hidden = true; $('roadPause').disabled = true; updateHud(); draw(); overlay('Ready for the road?', 'Collect the golden postcards. Each one opens a new destination.', 'START JOURNEY'); status('Start when you\'re ready.'); document.querySelector('.travel-scene').scrollTop = 0; }
    function finish() { stop(); finished = true; const newlyCollected = game.completeMission('travel'); showJournal(); window.Room01MissionReward?.show('travel', newlyCollected); }
    function photo(d) { const fig = el('figure', 'journal-photo'); const fallback = el('div', 'journal-placeholder', d.name + ' — photograph not added yet'); fig.append(fallback); if (d.photo) { const img = el('img'); img.alt = 'My travel memory in ' + d.name; img.hidden = true; img.onload = () => { img.hidden = false; fallback.hidden = true; }; img.onerror = () => { img.hidden = true; fallback.hidden = false; }; img.src = new URL(encodeURIComponent(d.photo), photoBase).href; fig.append(img); } fig.append(el('figcaption', '', d.caption)); return fig; }
    // Reuse the existing travel data; keep the complete stories in the Personal Archive.
    const mapLabels = { bohol: 'Bohol', anjo: 'Anjo World', cordova: 'Cordova' };
    const stampLabels = { bohol: 'BOHOL', anjo: 'CEBU', cordova: 'CORDOVA' };
    const storySentences = { bohol: [0, 3], anjo: [1, 3], cordova: [0, 3] };
    let lastPin = null;
    function compactStory(d) {
        const sentences = d.story.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [d.story];
        const indexes = storySentences[d.id];
        return indexes && indexes.every(i => sentences[i])
            ? indexes.map(i => sentences[i].trim()).join(' ')
            : d.story;
    }
    function showMap(restoreFocus = false) {
        $('travelMemoryTitle').textContent = 'The Roads I Took.';
        $('travelMemorySubtitle').textContent = 'Every destination holds a piece of my story.';
        $('travelDetailView').hidden = true;
        $('travelMapView').hidden = false;
        if (restoreFocus) lastPin?.focus({ preventScroll: true });
        else lastPin = null;
    }
    function openDestination(d, index, pin) {
        if (!game.isCompleted('travel') || $('travelSuccess').hidden) return;
        lastPin = pin;
        $('travelMemoryTitle').textContent = 'Miles of Memories.';
        $('travelMemorySubtitle').textContent = 'A little piece of my journey.';
        $('travelDetailNumber').textContent = `DESTINATION ${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        $('travelDetailPhoto').replaceChildren(photo(d));
        $('travelStamp').textContent = stampLabels[d.id] || d.name;
        $('travelDestinationName').textContent = d.name;
        $('travelDestinationDate').textContent = d.date;
        $('travelDestinationWith').textContent = `With my ${d.companions.toLowerCase()}`;
        $('travelDestinationTitle').textContent = d.title;
        $('travelDestinationStory').textContent = compactStory(d);
        $('travelMapView').hidden = true;
        $('travelDetailView').hidden = false;
        $('travelBackMap').focus({ preventScroll: true });
        document.querySelector('.travel-scene').scrollTop = 0;
    }
    $('travelMapPins').replaceChildren(...destinations.map((d, i) => {
        const pin = el('button', `travel-map-pin travel-pin-${d.id}`);
        pin.type = 'button';
        pin.append(el('span', 'travel-pin-number', String(i + 1).padStart(2, '0')),
            el('span', 'travel-pin-label', mapLabels[d.id] || d.name));
        pin.addEventListener('click', () => openDestination(d, i, pin));
        return pin;
    }));
    $('travelBackMap').addEventListener('click', () => showMap(true));
    function showJournal() {
        if (!game.isCompleted("travel")) return; stop(); finished = true; $('roadGame').hidden = true; $('travelSuccess').hidden = false; showMap(); const heading = $('travelSuccess').querySelector('h2'); heading.tabIndex = -1; heading.focus({ preventScroll: true }); document.querySelector('.travel-scene').scrollTop = 0;
    }
    $('roadStart').addEventListener('click', begin); $('roadPause').addEventListener('click', pause); $('roadRestart').addEventListener('click', reset); $('roadReplay').addEventListener('click', reset); $('roadLeft').addEventListener('click', () => steer(-1)); $('roadRight').addEventListener('click', () => steer(1));

    window.addEventListener('keydown', e => { if (!running) return; const k = e.key.toLowerCase(); if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) { e.preventDefault(); steer(k === 'arrowleft' || k === 'a' ? -1 : 1); } else if (k === 'escape') { e.preventDefault(); pause(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); window.addEventListener('pagehide', pause);
    if (game.isCompleted('travel')) showJournal(); else reset();
})();
