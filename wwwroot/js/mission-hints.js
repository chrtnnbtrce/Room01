/* ROOM 01 - optional mission hints. No save or reward changes. */
(() => {
    "use strict";
    const hints = {
        about: [
            "The top row shows my black hair and face against a wooden background. Look for my raised hand on the upper-right side.",
            "The middle row shows my white shirt with a pink flower and purple lanyard. The gray jacket and bent sleeve continue toward the right.",
            "The bottom row shows my pink pants on the left and center. The wooden background and dark horizontal edge belong on the lower-right side."
        ],
        family: [
            "Start by separating the memory cards into parents and siblings. Read each card before choosing a slot.",
            "Look for a distinctive experience or personality trait in each card, then compare it with the descriptions in the family tree.",
            "Match the easiest relationships first. Correctly matched cards stay in place, leaving fewer possible matches for the remaining clues."
        ],
        boyfriend: [
            "The timeline runs from earliest to latest. Think about how a connection begins before it develops into a closer relationship.",
            "Look for clues that describe a first interaction, a developing connection, or something that continues today.",
            "If the timeline is incorrect, select an occupied slot to return its card to the deck. Rearrange the uncertain memories before checking again."
        ],
        travel: [
            "Watch the road ahead rather than the car. Golden postcards are your targets; rocks and barriers should be avoided.",
            "Move into the postcard's lane early. Each steering press changes one lane, and the car takes a moment to reach it.",
            "If you miss a postcard, keep driving. Another will appear later. An obstacle hit only slows the car temporarily."
        ],
        education: [
            "Aim for the next book to your right. Start your jump while standing safely on the current platform.",
            "Hold Right or D while pressing Space, W, or Up. Release the direction as you approach the next book so you land on it instead of overshooting.",
            "Land on all four milestone books before reaching the flag. Falling returns you to your latest safe book and keeps the caps you already collected."
        ],
        hobbies: [
            "Watch the moving indicator for a moment. Try to stop it near the middle of the gold target rather than at its edge.",
            "The indicator travels back and forth. If you miss the target on the first pass, you can wait for the next pass.",
            "For more reaction time, enable Relaxed speed before starting or retrying a round. It slows the indicator and widens the target."
        ],
        future: [
            "Each group of eight binary digits represents one letter. Decode the groups separately, in order from left to right.",
            "Compare each complete eight-digit group with the A–Z guide. You can select a matching letter to add it to your answer.",
            "Check that your answer has exactly one letter per group. Read the memory title and clue to confirm the word before decrypting."
        ]
    };
    const pauseIds = { travel: "roadPause", education: "eduPause", hobbies: "hobPause" };
    function pauseIfRunning(mission) {
        const id = pauseIds[mission];
        const button = id && document.getElementById(id);
        if (!button || button.disabled || !/^pause$/i.test(button.textContent.trim())) return false;
        button.click();
        return true;
    }
    const make = (tag, cls, text) => window.Room01Utils.element(tag, cls, text || undefined);
    function init(root) {
        const mission = root.dataset.room01Hints, items = hints[mission];
        if (!Array.isArray(items) || root.dataset.hintsReady) return;
        root.dataset.hintsReady = "true";
        root.classList.add("r01-hints");
        const toolbar = make("div", "r01-hints-bar");
        const toggle = make("button", "r01-hints-toggle"); toggle.type = "button";
        const icon = make("span", "r01-hints-icon", "?"); icon.setAttribute("aria-hidden", "true");
        const label = make("span", "", "Need a hint?"); toggle.append(icon, label);
        const panel = make("div", "r01-hints-panel"); panel.id = `r01-hints-${mission}`; panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-controls", panel.id);
        const count = make("span", "r01-hints-count", "Optional help · 3 hints"); toolbar.append(toggle, count);
        const heading = make("strong", "r01-hints-heading", "Guidance, not answers");
        const list = make("ol", "r01-hints-list"); list.setAttribute("aria-live", "polite");
        const footer = make("div", "r01-hints-footer");
        const next = make("button", "r01-hints-next", "Reveal another hint →"); next.type = "button";
        const note = make("span", "r01-hints-note"); note.setAttribute("role", "status");
        footer.append(next, note); panel.append(heading, list, footer); root.append(toolbar, panel);
        let revealed = 0;
        function update() {
            count.textContent = revealed ? `${revealed} / ${items.length} hints revealed` : `Optional help · ${items.length} hints`;
            next.hidden = revealed >= items.length;
            if (revealed >= items.length) note.textContent = "All hints revealed. You can still earn the full reward.";
        }
        function reveal() {
            if (revealed >= items.length) return;
            list.append(make("li", "", items[revealed++])); update();
        }
        function setOpen(open) {
            panel.hidden = !open; toggle.setAttribute("aria-expanded", String(open));
            label.textContent = open ? "Hide hints" : revealed ? "View hints" : "Need a hint?";
        }
        function pauseForReading() {
            if (pauseIfRunning(mission)) note.textContent = "Game paused. Resume using the game controls when ready.";
        }
        toggle.addEventListener("click", () => {
            if (panel.hidden) { pauseForReading(); setOpen(true); if (!revealed) reveal(); }
            else setOpen(false);
        });
        next.addEventListener("click", () => { pauseForReading(); reveal(); if (next.hidden) toggle.focus({ preventScroll: true }); });
        // Prevent the climb/arcade keyboard shortcuts from consuming hint button activation.
        root.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter" || e.key.startsWith("Arrow")) e.stopPropagation(); });
        // The hint widget lives inside the existing game section, not the recovered memory.
        // Collapse and reset hints after completion; a replay is a fresh hint session.
        const section = root.closest("#puzzleSection, #familyPuzzle, #lovePuzzle, #roadGame, #eduGame, #hobGame, #futGame");
        if (section) new MutationObserver(() => {
            if (!section.hidden) return;
            revealed = 0; list.replaceChildren(); note.textContent = ""; setOpen(false); update();
        }).observe(section, { attributes: true, attributeFilter: ["hidden"] });
    }
    if (document.documentElement.classList.contains("room01-access-denied")) return;
    document.querySelectorAll("[data-room01-hints]").forEach(init);
})();
