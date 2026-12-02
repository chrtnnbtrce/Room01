(() => {
    "use strict";
    const $ = window.Room01Utils.byId;
    const game = window.Room01Game, data = window.Room01EducationData;
    const canvas = $("eduCanvas"), ctx = canvas?.getContext("2d");
    if (!game || !ctx || !Array.isArray(data?.chapters) || data.chapters.length !== 4) {
        $("eduStatus").textContent = "Unable to load the academic climb. Check the mission scripts and Canvas support.";
        $("eduStart").disabled = true;
        return;
    }
    const photoBase = new URL("../images/education/", document.currentScript.src);
    const W = canvas.width, H = canvas.height;
    const platforms = [
        { x: 20, y: 430, w: 125, label: "Start", color: "#886348" },
        { x: 170, y: 365, w: 120, label: "Elementary", color: "#6d7959" },
        { x: 315, y: 300, w: 120, label: "Junior High", color: "#8c6149" },
        { x: 460, y: 235, w: 120, label: "Senior High", color: "#546a70" },
        { x: 605, y: 170, w: 120, label: "College", color: "#846a50" },
        { x: 750, y: 105, w: 130, label: "Next chapter", color: "#a38655" }
    ];
    const player = { x: 0, y: 0, w: 24, h: 40, vy: 0, grounded: false };
    let state = "ready", checkpoint = 0, collected = new Set(), frame = 0, last = 0, active = 0;
    const keys = new Set(), pointers = new Map();
    const held = dir => keys.has(dir) || [...pointers.values()].includes(dir);
    const status = text => { $("eduStatus").textContent = text; };
    function spawn(index) {
        const p = platforms[index]; player.x = p.x + p.w / 2 - player.w / 2;
        player.y = p.y - player.h; player.vy = 0; player.grounded = true;
    }
    function hud() {
        $("eduCount").textContent = `${collected.size} / 4 milestones`;
        $("eduProgress").value = collected.size;
        $("eduCheckpoint").textContent = platforms[checkpoint].label;
    }
    function clearInput() { keys.clear(); pointers.clear(); }
    function stopFrame() { if (frame) cancelAnimationFrame(frame); frame = 0; last = 0; }
    function reset() {
        stopFrame(); clearInput(); state = "ready"; checkpoint = 0; collected = new Set(); spawn(0); hud(); draw();
        $("eduGame").hidden = false; $("eduSuccess").hidden = true; $("eduOverlay").hidden = false;
        $("eduOverlayTitle").textContent = "Ready to begin?";
        $("eduOverlayText").textContent = "Hold a direction while jumping to the next book. Collect all four caps and reach the flag.";
        $("eduStart").textContent = "START CLIMB"; $("eduPause").disabled = true; $("eduPause").textContent = "PAUSE";
        status("Start when you're ready.");
    }
    function run() { if (state !== "ready" && state !== "paused") return; state = "playing"; clearInput(); $("eduOverlay").hidden = true; $("eduPause").disabled = false; $("eduPause").textContent = "PAUSE"; status("Jump to the next book."); last = 0; frame = requestAnimationFrame(tick); }
    function pause() { if (state !== "playing") return; state = "paused"; stopFrame(); clearInput(); $("eduOverlay").hidden = false; $("eduOverlayTitle").textContent = "Journey paused"; $("eduOverlayText").textContent = "Your milestones are safe. Continue whenever you're ready."; $("eduStart").textContent = "RESUME"; $("eduPause").textContent = "RESUME"; status("Paused."); }
    function jump() { if (state === "playing" && player.grounded) { player.vy = -555; player.grounded = false; } }
    function land(i) {
        if (i >= 1 && i <= 4 && !collected.has(i)) { collected.add(i); status(`${data.chapters[i - 1].name} milestone recovered!`); window.Room01Audio?.play("paper"); }
        if (i < 5) { checkpoint = i; hud(); }
        if (i === 5) { if (collected.size === 4) { const newlyCollected = game.completeMission("education"); showSuccess(); window.Room01MissionReward?.show("education", newlyCollected); } else { status("Collect all four milestones before reaching the flag."); } }
    }
    function step(dt) {
        const dx = (Number(held("right")) - Number(held("left"))) * 235 * dt;
        const prevBottom = player.y + player.h;
        player.x = Math.max(0, Math.min(W - player.w, player.x + dx));
        if (player.grounded) { const supported = platforms.some(p => Math.abs(prevBottom - p.y) < .1 && player.x + player.w > p.x && player.x < p.x + p.w); if (!supported) player.grounded = false; }
        if (!player.grounded) {
            player.vy += 1120 * dt; player.y += player.vy * dt;
            if (player.vy >= 0) {
                for (let i = platforms.length - 1; i >= 0; i--) { const p = platforms[i]; if (prevBottom <= p.y + .1 && player.y + player.h >= p.y && player.x + player.w > p.x && player.x < p.x + p.w) { player.y = p.y - player.h; player.vy = 0; player.grounded = true; land(i); break; } }
            }
        }
        if (player.y > H + 60) { spawn(checkpoint); status("Back to your safe checkpoint. Keep climbing!"); }
    }
    function tick(now) { frame = 0; if (state !== "playing") return; const dt = last ? Math.min((now - last) / 1000, .033) : 0; last = now; step(dt); draw(); if (state === "playing") frame = requestAnimationFrame(tick); }
    function rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
    function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    function line(x, y, x2, y2, color, width = 1) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); }
    function label(text, x, y, color = "#e7ceaa", size = 13) { ctx.fillStyle = color; ctx.font = `${size}px Georgia`; ctx.textAlign = "center"; ctx.fillText(text, x, y); }
    function cap(x, y, done) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = done ? "#91ac80" : "#e0be82"; ctx.beginPath(); ctx.moveTo(-19, -6); ctx.lineTo(0, -15); ctx.lineTo(19, -6); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); rect(-10, 1, 20, 8, done ? "#718b63" : "#b48c54"); line(19, -6, 19, 9, "#d7ba82", 2); if (done) label("✓", 0, -20, "#bcd4a8", 16); ctx.restore(); }
    function draw() {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#221a14"); g.addColorStop(1, "#543b28"); rect(0, 0, W, H, g);
        for (let x = 18; x < W; x += 148) { rect(x, 10, 132, H - 20, "#241a14"); for (let y = 77; y < H; y += 85) { for (let j = 0; j < 9; j++) { let h = 30 + (j * 13 + x) % 24; rect(x + 7 + j * 13, y - h, 10, h, ["#65533c", "#48554a", "#73513e", "#77664b", "#414c4d"][j % 5]); line(x + 9 + j * 13, y - h + 7, x + 15 + j * 13, y - h + 7, "#a28a6555"); } rect(x, y, 132, 5, "#755437"); } rect(x, 10, 5, H - 20, "#765438"); }
        const glow = ctx.createRadialGradient(W * .45, H * .35, 10, W * .45, H * .35, 490); glow.addColorStop(0, "#e6ac6229"); glow.addColorStop(1, "#100b0870"); rect(0, 0, W, H, glow);
        platforms.forEach((p, i) => { rect(p.x + 3, p.y + 4, p.w, 23, "#160f0a99"); rect(p.x, p.y, p.w, 20, p.color); rect(p.x + 7, p.y + 4, p.w - 10, 12, "#d5bf95"); for (let k = 7; k <= 13; k += 3)line(p.x + 9, p.y + k, p.x + p.w - 5, p.y + k, "#a88c68"); rect(p.x, p.y, 7, 20, p.color); label(p.label, p.x + p.w / 2, p.y + 34, "#e8d1b0", 13); if (i >= 1 && i <= 4) cap(p.x + p.w / 2, p.y - 25, collected.has(i)); });
        const end = platforms[5]; line(end.x + end.w - 24, end.y, end.x + end.w - 24, end.y - 57, "#d4b78b", 3); ctx.fillStyle = "#a38655"; ctx.beginPath(); ctx.moveTo(end.x + end.w - 24, end.y - 57); ctx.lineTo(end.x + end.w - 78, end.y - 57); ctx.lineTo(end.x + end.w - 65, end.y - 43); ctx.lineTo(end.x + end.w - 78, end.y - 29); ctx.lineTo(end.x + end.w - 24, end.y - 29); ctx.fill(); label("BSIT", end.x + end.w - 49, end.y - 40, "#f4e2bf", 12);
        ctx.save(); ctx.translate(player.x + player.w / 2, player.y); rect(-12, 15, 7, 17, "#93704a"); rect(-8, 14, 16, 17, "#d0ae83"); line(-5, 30, -7, 39, "#3b484c", 6); line(5, 30, 7, 39, "#3b484c", 6); circle(0, 9, 9, "#cfa17e"); ctx.fillStyle = "#493328"; ctx.beginPath(); ctx.arc(0, 6, 10, Math.PI, 2 * Math.PI); ctx.fill(); rect(-10, 7, 4, 16, "#493328"); rect(6, 7, 4, 16, "#493328"); circle(3, 10, 1, "#39271d"); ctx.restore();
    }
    const node = window.Room01Utils.element;
    // The original data remains the single source for the full archive stories.
    const levels = ["Elementary", "Junior High", "Senior High", "College"];
    const years = ["2010–2018", "2018–2022", "2022–2024", "2024–Present"];
    const sentences = text => text.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g)?.map(t => t.trim()) || [text];
    function photo(chapter) {
        const f = node("figure", "edu-chapter-photo");
        const frame = node("div", "edu-photo-frame");
        const fallback = node("span", "edu-photo-fallback", chapter.name + " photograph");
        frame.append(fallback);
        if (chapter.photo) {
            const im = node("img");
            im.alt = chapter.name + " memory";
            im.addEventListener("load", () => fallback.hidden = true);
            im.addEventListener("error", () => im.remove());
            im.src = new URL(encodeURIComponent(chapter.photo), photoBase).href;
            frame.append(im);
        }
        f.append(frame, node("figcaption", "", "A chapter worth remembering."));
        return f;
    }
    function renderWall() {
        const wall = $("eduWall"), nav = $("eduChapterNav");
        wall.replaceChildren(); nav.replaceChildren();
        data.chapters.forEach((c, i) => {
            const b = node("button", `edu-book edu-book-${i + 1}`);
            b.type = "button";
            b.append(node("span", "edu-book-number", `0${i + 1}`), node("strong", "", levels[i]), node("small", "", years[i]), node("span", "edu-book-pages"));
            b.addEventListener("click", () => showChapter(i, true));
            wall.append(b);
            const tab = node("button", "edu-chapter-tab", levels[i]);
            tab.type = "button";
            tab.addEventListener("click", () => showChapter(i));
            nav.append(tab);
        });
    }
    function showJourney(restoreFocus = false) {
        $("eduJourneyView").hidden = false; $("eduChapterView").hidden = true;
        $("eduMemoryTitle").textContent = "A Stairway to My Dreams.";
        $("eduMemorySubtitle").textContent = "One step closer with every chapter.";
        if (restoreFocus) $("eduWall").children[active]?.focus({ preventScroll: true });
        document.querySelector(".edu-scene").scrollTop = 0;
    }
    function showChapter(i, focusHeading = false) {
        active = Math.max(0, Math.min(data.chapters.length - 1, i));
        const c = data.chapters[active], a = $("eduStory");
        $("eduJourneyView").hidden = true; $("eduChapterView").hidden = false;
        $("eduMemoryTitle").textContent = "The Chapters That Shaped Me.";
        $("eduMemorySubtitle").textContent = "Every chapter brought me closer to who I am today.";
        $("eduPage").textContent = `CHAPTER 0${active + 1} / 04`;
        const info = node("div", "edu-chapter-info");
        const memory = sentences(c.memory), growth = sentences(c.growth);
        // Select concise excerpts, rather than duplicating the biography data.
        const excerpt = active === 0 ? memory[memory.length - 1] : memory[0];
        info.append(node("span", "edu-chapter-kicker", c.name), node("h3", "edu-chapter-school", c.school), node("p", "edu-chapter-date", c.years), node("h4", "edu-chapter-title", c.title), node("p", "", excerpt), node("strong", "edu-growth-label", "What I learned"), node("p", "", active === 2 ? growth[1] || growth[0] : growth[0]));
        a.replaceChildren(photo(c), info);
        [...$("eduChapterNav").children].forEach((b, j) => b.setAttribute("aria-pressed", String(j === active)));
        if (focusHeading) $("eduMemoryTitle").focus({ preventScroll: true });
        document.querySelector(".edu-scene").scrollTop = 0;
    }
    function showSuccess() {
        if (!game.isCompleted("education")) return;
        state = "complete"; stopFrame(); clearInput();
        $("eduGame").hidden = true; $("eduSuccess").hidden = false;
        active = 0; renderWall(); showJourney();
        $("eduMemoryTitle").focus({ preventScroll: true });
    }
    const mapping = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "jump", w: "jump", " ": "jump" };
    document.addEventListener("keydown", e => { if (state === "complete" || e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === "Escape") { if (state === "playing") pause(); else if (state === "paused") run(); return; } if (state !== "playing") return; const dir = mapping[k]; if (!dir) return; e.preventDefault(); if (dir === "jump") { if (!e.repeat) jump(); } else keys.add(dir); });
    document.addEventListener("keyup", e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(mapping[k]); });
    [["eduLeft", "left"], ["eduRight", "right"], ["eduJump", "jump"]].forEach(([id, dir]) => { const b = $(id); b.addEventListener("pointerdown", e => { if (state !== "playing") return; e.preventDefault(); b.setPointerCapture?.(e.pointerId); if (dir === "jump") jump(); else pointers.set(e.pointerId, dir); });["pointerup", "pointercancel", "lostpointercapture"].forEach(event => b.addEventListener(event, e => pointers.delete(e.pointerId))); b.addEventListener("click", e => { if (e.detail === 0 && dir === "jump") jump(); }); });
    window.addEventListener("blur", () => { if (state === "playing") pause(); }); document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") pause(); });
    $("eduStart").addEventListener("click", run); $("eduPause").addEventListener("click", () => state === "paused" ? run() : pause()); $("eduRestart").addEventListener("click", reset); $("eduReplay").addEventListener("click", () => { reset(); document.querySelector(".edu-scene").scrollTop = 0; }); $("eduBackJourney").addEventListener("click", () => showJourney(true));
    if (game.isCompleted("education")) showSuccess(); else reset();
})();
