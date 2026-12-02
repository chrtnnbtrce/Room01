(() => {
    'use strict';
    const game = window.Room01Game, parts = window.Room01AssemblyData;
    const $ = window.Room01Utils.byId;
    const asset = name => $('pcScene').dataset.assets + name;
    let selected = null, drag = null, suppressClick = false, active = null, amount = 0, angle = null, holdFrame = 0, holdStarted = 0, holdBase = 0;
    const sound = () => window.Room01Audio?.play('click');
    const status = (message, tone = '') => { $('pcStatus').textContent = message; $('pcStatus').className = 'pc-feedback ' + tone; };
    const partById = id => parts.find(p => p.id === id);
    const actionName = p => p.type === 'screw' ? 'screw' : p.type === 'lever' ? 'retention lever' : 'retaining clip';
    const isReadyFor = p => p.id === 'family' || game.isPartSecured('family');
    const make = (tag, cls, text) => window.Room01Utils.element(tag, cls, text || undefined);
    function img(name, cls = '') { const el = make('img', cls); el.src = asset(name); el.alt = ''; el.draggable = false; return el; }
    // Render a separate, case-registered visual of the original inventory artwork.
    // SVG uses a shared 0–100 coordinate system, so position stays correct at any screen size.
    function installedArt(p) {
        const ns = 'http://www.w3.org/2000/svg';
        const element = (tag, attrs) => {
            const node = document.createElementNS(ns, tag);
            for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
            return node;
        };
        const svg = element('svg', { class: 'pc-installed pc-fitted-art', viewBox: `${p.x} ${p.y} ${p.w} ${p.h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
        const group = element('g', {});
        if (p.clip) {
            const clipId = `pc-fit-${p.id}`;
            const defs = element('defs', {}), clip = element('clipPath', { id: clipId, clipPathUnits: 'userSpaceOnUse' });
            clip.append(element('polygon', { points: p.clip.map(pt => pt.join(',')).join(' ') }));
            defs.append(clip); svg.append(defs); group.setAttribute('clip-path', `url(#${clipId})`);
        }
        group.append(element('image', { href: asset(p.image), x: 0, y: 0, width: 100, height: 100, preserveAspectRatio: 'none', transform: `matrix(${p.matrix.join(' ')})` }));
        svg.append(group); return svg;
    }
    function select(id) {
        if (id === 'tool') { selected = selected === 'tool' ? null : 'tool'; status(selected ? 'Screwdriver selected. Drag it onto a screw or click a screw.' : 'Screwdriver put away.'); }
        else { const p = partById(id); if (!p || game.getAssemblyProgress()[id]) return; selected = id; status(isReadyFor(p) ? p.hint + ' Drag it to the matching slot.' : 'Secure the motherboard first.', ''); }
        highlight();
    }
    function highlight() {
        document.querySelectorAll('.pc-part').forEach(el => { el.classList.toggle('selected', el.dataset.pick === selected); el.setAttribute('aria-pressed', String(el.dataset.pick === selected)); });
        $('pcTool').setAttribute('aria-pressed', String(selected === 'tool'));
        document.querySelectorAll('.pc-target').forEach(el => {
            const match = el.dataset.slot === selected && !el.classList.contains('blocked');
            el.classList.toggle('match', match); el.parentElement.classList.toggle('selected-target', match);
        });
    }
    function render() {
        const unlocked = game.canAssembleComputer(); $('pcLocked').hidden = unlocked; $('pcWork').hidden = !unlocked;
        if (!unlocked) { $('pcMissing').textContent = `Recover ${7 - game.getCollectedCount()} more components before using the workbench.`; return; }
        const state = game.getAssemblyProgress(), finished = parts.filter(p => game.isPartSecured(p.id)).length;
        const totalScrews = parts.filter(p => p.type === 'screw').reduce((n, p) => n + (state[p.id]?.secured.length || 0), 0);
        $('pcCount').textContent = `${finished} / 7 installed`; $('pcProgress').value = finished;
        $('pcFasteners').textContent = `${totalScrews} / 15 screws tightened`;
        $('pcInspection').textContent = finished === 7 ? 'Inspection passed' : 'Awaiting assembly';
        $('pcInventoryCount').textContent = `${7 - Object.keys(state).length} remaining`;
        $('pcPower').disabled = finished !== 7; if (finished !== 7) $('pcReady').hidden = true;
        $('pcSlots').replaceChildren(); $('pcInventory').replaceChildren();
        const fastenerLayer = make('div', 'pc-fastener-layer');
        for (const p of parts) {
            const saved = state[p.id], secured = game.isPartSecured(p.id);
            const slot = make('div', 'pc-slot' + (saved && !secured ? ' working' : '')); slot.dataset.part = p.id;
            Object.assign(slot.style, { left: p.x + '%', top: p.y + '%', width: p.w + '%', height: p.h + '%' });
            if (!saved) {
                const target = make('button', 'pc-target' + (!isReadyFor(p) ? ' blocked' : '')); target.type = 'button'; target.dataset.slot = p.id; target.disabled = !isReadyFor(p); target.title = p.hint; target.setAttribute('aria-label', `Install ${p.name} here`); target.append(make('span', '', p.short));
                // Dependent slots remain hidden until motherboard is secured; this avoids overlapping its target.
                if (!isReadyFor(p)) target.hidden = true;
                target.addEventListener('click', () => { if (!suppressClick) attemptPlace(selected, p.id); }); slot.append(target);
            } else {
                slot.append(installedArt(p));
                p.points.forEach(([x, y], i) => {
                    const done = saved.secured.includes(i), b = make('button', 'pc-fastener' + (done ? ' done' : ''), done ? '✓' : p.type === 'lever' ? 'L' : p.type === 'clip' ? 'C' : '');
                    b.type = 'button'; b.dataset.fastener = p.id; b.dataset.index = i; b.dataset.kind = p.type; b.style.left = (p.x + p.w * x / 100) + '%'; b.style.top = (p.y + p.h * y / 100) + '%'; b.disabled = done;
                    b.setAttribute('aria-label', `${p.name} ${actionName(p)} ${i + 1}${done ? ' secured' : ''}`); b.title = b.getAttribute('aria-label');
                    b.addEventListener('click', () => { if (!suppressClick) activateFastener(p, i); }); fastenerLayer.append(b);
                });
            }
            $('pcSlots').append(slot);
            const card = make('button', 'pc-part' + (secured ? ' secured' : '')); card.type = 'button'; card.dataset.pick = p.id; card.disabled = !!saved; card.title = p.hint;
            card.append(img(p.image), make('strong', '', p.name), make('small', '', secured ? '✓ Secured' : saved ? `Placed • ${saved.secured.length}/${p.count} secured` : 'Ready to install'));
            card.addEventListener('click', () => { if (!suppressClick) select(p.id); }); card.addEventListener('pointerdown', e => startDrag(e, p.id)); $('pcInventory').append(card);
        }
        $('pcSlots').append(fastenerLayer);
        highlight();
    }
    function attemptPlace(id, slot) {
        if (!id || id === 'tool') { status('Select a hardware component first.', 'bad'); return; }
        if (id !== slot) { status('Incorrect slot. Try the matching outline.', 'bad'); return; }
        const p = partById(id);
        if (!isReadyFor(p)) { status('Secure the motherboard first.', 'bad'); return; }
        if (game.placeComponent(id)) { selected = null; sound(); status(`${p.name} placed. ${p.type === 'screw' ? 'Use the screwdriver to tighten ' + p.count + ' screw' + (p.count === 1 ? '' : 's') + '.' : p.type === 'lever' ? 'Click the retention lever to lock it.' : 'Click both retaining clips to lock the memory.'}`, 'good'); render(); const next = document.querySelector(`[data-fastener="${id}"]:not(:disabled)`); next?.focus({ preventScroll: true }); }
    }
    function activateFastener(p, i) {
        if (p.type === 'screw') { if (selected !== 'tool') { status('Select the Phillips screwdriver first.', 'bad'); return; } openScrew(p, i); }
        else finishFastener(p, i);
    }
    function finishFastener(p, i) {
        if (!game.secureComponent(p.id, i)) return;
        sound(); render();
        if (game.isComputerAssembled()) { selected = null; highlight(); status('All seven components are secured. Inspection passed — power on is available.', 'good'); $('pcPower').focus({ preventScroll: true }); }
        else if (game.isPartSecured(p.id)) { status(`${p.name} fully secured. ${p.id === 'family' ? 'The remaining slots are now unlocked.' : 'Continue with the next component.'}`, 'good'); $('pcTool').focus({ preventScroll: true }); }
        else { const n = game.getAssemblyProgress()[p.id].secured.length; status(`${p.name}: ${n}/${p.count} securing actions completed.`, 'good'); document.querySelector(`[data-fastener="${p.id}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
    }
    function startDrag(e, id) {
        if (e.button !== 0 || drag || !e.isPrimary) return;
        drag = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, ghost: null, over: null };
    }
    function targetAt(x, y, id) { const el = document.elementFromPoint(x, y); return id === 'tool' ? el?.closest('[data-fastener][data-kind="screw"]:not(:disabled)') : el?.closest('[data-slot]:not(:disabled)'); }
    window.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.pointer) return;
        if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        if (!drag.ghost) { selected = drag.id; highlight(); drag.ghost = img(drag.id === 'tool' ? 'screwdriver.png' : partById(drag.id).image, 'pc-drag-ghost' + (drag.id === 'tool' ? ' tool' : '')); document.body.append(drag.ghost); }
        e.preventDefault(); drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; drag.over?.classList.remove('over'); drag.over = targetAt(e.clientX, e.clientY, drag.id); drag.over?.classList.add('over');
    }, { passive: false });
    function endDrag(e, cancel = false) {
        if (!drag || e.pointerId !== drag.pointer) return; const d = drag; drag = null;
        if (!d.ghost) return; d.ghost.remove(); d.over?.classList.remove('over'); suppressClick = true; setTimeout(() => suppressClick = false, 0);
        if (cancel) return; const target = targetAt(e.clientX, e.clientY, d.id);
        if (!target) { status('No matching slot selected. Try dragging again or click the target.'); return; }
        if (d.id === 'tool') activateFastener(partById(target.dataset.fastener), Number(target.dataset.index)); else attemptPlace(d.id, target.dataset.slot);
    }
    window.addEventListener('pointerup', e => endDrag(e)); window.addEventListener('pointercancel', e => endDrag(e, true));
    $('pcTool').addEventListener('pointerdown', e => startDrag(e, 'tool')); $('pcTool').addEventListener('click', () => { if (!suppressClick) select('tool'); });
    function paintScrew() { $('pcScrewProgress').value = amount; $('pcScrewPercent').textContent = `${Math.floor(amount)}% tightened`; $('pcScrewHead').style.transform = `rotate(${amount * 7.2}deg)`; $('pcDialTool').style.transform = `rotate(${amount * 7.2}deg)`; }
    function openScrew(p, i) { active = { p, i }; amount = 0; angle = null; paintScrew(); $('pcScrewTitle').textContent = `${p.name} — screw ${i + 1} of ${p.count}`; $('pcScrewDialog').showModal(); }
    function advance(delta) { if (!active) return; amount = Math.min(100, amount + delta); paintScrew(); if (amount >= 100) { const { p, i } = active; active = null; stopHold(); $('pcScrewDialog').close(); finishFastener(p, i); } }
    const dial = $('pcDial'); let dialPointer = null;
    function pointerAngle(e) { const r = dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < r.width * .11 ? null : Math.atan2(y, x); }
    dial.addEventListener('pointerdown', e => { if (e.button !== 0 || !active) return; dialPointer = e.pointerId; angle = pointerAngle(e); dial.setPointerCapture(e.pointerId); });
    dial.addEventListener('pointermove', e => { if (e.pointerId !== dialPointer || !active) return; const a = pointerAngle(e); if (a === null) { angle = null; return; } if (angle !== null) { let delta = a - angle; while (delta > Math.PI) delta -= 2 * Math.PI; while (delta < -Math.PI) delta += 2 * Math.PI; if (delta > 0) advance(delta / (Math.PI * 4) * 100); } angle = a; });
    function clearDial(e) { if (e.pointerId === dialPointer) { dialPointer = null; angle = null; } }
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(ev, clearDial);
    const hold = $('pcHold'); let heldPointer = null, heldMoved = false;
    function stopHold() { if (holdFrame) cancelAnimationFrame(holdFrame); holdFrame = 0; heldPointer = null; }
    function tick(t) { if (!active || heldPointer === null) { holdFrame = 0; return; } if (!holdStarted) holdStarted = t; const target = holdBase + (t - holdStarted) / 18; if (target > amount) advance(target - amount); if (active && heldPointer !== null) holdFrame = requestAnimationFrame(tick); }
    hold.addEventListener('pointerdown', e => { if (e.button !== 0 || !active) return; heldPointer = e.pointerId; heldMoved = true; holdStarted = 0; holdBase = amount; hold.setPointerCapture(e.pointerId); holdFrame = requestAnimationFrame(tick); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(ev, e => { if (e.pointerId === heldPointer) { const quick = e.type === 'pointerup' && amount - holdBase < 1; stopHold(); if (quick) advance(10); } });
    hold.addEventListener('click', e => { if (e.detail === 0) advance(25); else if (!heldMoved) advance(10); heldMoved = false; });
    $('pcCloseScrew').addEventListener('click', () => $('pcScrewDialog').close()); $('pcScrewDialog').addEventListener('close', () => { if ($('pcScrewDialog').open) return; active = null; angle = null; dialPointer = null; stopHold(); });
    $('pcReset').addEventListener('click', () => $('pcResetDialog').showModal()); $('pcCancelReset').addEventListener('click', () => $('pcResetDialog').close()); $('pcConfirmReset').addEventListener('click', () => { game.resetAssembly(); selected = null; $('pcResetDialog').close(); render(); status('Assembly reset. Your recovered components are safe.'); });
    $('pcPower').addEventListener('click', () => { if (!game.isComputerAssembled()) return; window.location.assign($('pcScene').dataset.bootUrl); });
    window.addEventListener('pageshow', () => { render(); if (game.isComputerAssembled()) status('All components secured. Ready to power on.', 'good'); });
    window.addEventListener('storage', e => { if (e.key === 'room01_progress' || e.key === null) location.reload(); });
    render(); if (game.isComputerAssembled()) status('All components secured. Ready to power on.', 'good');
})();
