(() => {
    "use strict";
    // Keep the existing internal ID so stored progress remains compatible.
    const MISSION_ID = "boyfriend";
    const game = window.Room01Game;
    const data = window.Room01LoveData;
    const $ = window.Room01Utils.byId;
    const status = $("loveStatus");
    if (!game || !Array.isArray(data?.events) || data.events.length < 2 ||
        new Set(data.events.map(e => e.id)).size !== data.events.length || !Array.isArray(data.scrapbook)) {
        status.textContent = "Mission data or game state is missing. Check the script files.";
        return;
    }
    const events = data.events;
    const photoBase = new URL("../images/love-story/", document.currentScript.src);
    let deck, slots, selected, attempts, finished;
    const node = window.Room01Utils.element;
    // Built-in decorative SVG icons. No external library or image files required.
    function memoryIcon(event) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.5");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("class", "love-memory-icon");
        const icons = {
            message: ["M20 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.7-.8L3 21l1.8-4.8A8.5 8.5 0 1 1 20 11.5Z", "M8 11.5h7"],
            conversation: ["M14 3H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2l3 3v-3h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z", "M19 8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1v3l-3-3h-2", "M7 7h5M7 10h4"],
            music: ["M9 18V5l12-2v13M9 9l12-2", "M9 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0ZM21 16a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0Z"],
            heart: ["M20.8 4.8a5.2 5.2 0 0 0-7.4 0L12 6.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z", "M5.8 12h3l1.5-3 3 6 1.5-3H18"]
        };
        for (const d of icons[event.icon] || icons.heart) {
            const path = document.createElementNS(ns, "path");
            path.setAttribute("d", d);
            svg.append(path);
        }
        return svg;
    }
    function photo(filename, fallbackText, cls) {
        const frame = node("div", cls);
        const fallback = node("span", "love-placeholder", fallbackText);
        frame.append(fallback);
        if (filename) {
            const img = node("img");
            img.alt = fallbackText;
            img.addEventListener("load", () => { fallback.hidden = true; });
            img.addEventListener("error", () => { img.remove(); fallback.hidden = false; });
            img.src = new URL(encodeURIComponent(filename), photoBase).href;
            frame.append(img);
        }
        return frame;
    }
    function render(focusId) {
        $("loveSlots").replaceChildren();
        $("loveCards").replaceChildren();
        slots.forEach((id, index) => {
            const item = node("li", "love-step");
            item.append(node("span", "love-number", String(index + 1).padStart(2, "0")));
            const button = node("button", "love-slot" + (id ? " filled" : ""));
            button.type = "button";
            button.id = `loveSlot${index}`;
            const event = events.find(e => e.id === id);
            const details = node("div", "love-slot-details");
            details.append(node("strong", "", event?.title || "Place a memory here"), node("span", "", event ? "Select to remove" : "Empty slot"));
            if (event) button.append(memoryIcon(event));
            button.append(details);
            button.setAttribute("aria-label", `Position ${index + 1}: ${event?.title || "empty"}`);
            button.addEventListener("click", () => place(index));
            item.append(button);
            $("loveSlots").append(item);
        });
        deck.forEach(event => {
            const used = slots.includes(event.id);
            const card = node("button", "love-card" + (selected === event.id ? " selected" : "") + (used ? " used" : ""));
            card.type = "button";
            card.id = `loveCard-${event.id}`;
            card.disabled = used || finished;
            card.setAttribute("aria-pressed", String(selected === event.id));
            const iconFrame = node("div", "love-card-icon");
            iconFrame.append(memoryIcon(event));
            card.append(iconFrame, node("strong", "", event.title), node("span", "", used ? "Placed in timeline" : event.clue));
            card.addEventListener("click", () => {
                selected = selected === event.id ? null : event.id;
                status.textContent = selected ? "Choose an empty timeline slot." : "Select a memory to begin.";
                render(card.id);
            });
            $("loveCards").append(card);
        });
        const count = slots.filter(Boolean).length;
        $("loveCount").textContent = `${count} / ${events.length} placed`;
        $("loveAttempts").textContent = `${attempts} ${attempts === 1 ? "attempt" : "attempts"}`;
        $("loveProgress").max = events.length;
        $("loveProgress").value = count;
        $("loveCheck").disabled = count !== events.length || finished;
        if (focusId) $(focusId)?.focus({ preventScroll: true });
    }
    function place(index) {
        if (finished) return;
        if (slots[index]) {
            const removed = slots[index];
            slots[index] = null;
            status.textContent = "Memory returned to the deck.";
            render(`loveCard-${removed}`);
        } else if (selected) {
            slots[index] = selected;
            selected = null;
            status.textContent = slots.every(Boolean) ? "All memories placed. Check your timeline!" : "Memory placed. Select the next one.";
            render(`loveSlot${index}`);
        } else {
            status.textContent = "Select a memory card first.";
        }
    }
    function check() {
        if (finished || !slots.every(Boolean)) return;
        attempts++;
        if (!events.every((event, index) => event.id === slots[index])) {
            status.textContent = "Not quite the right order. Remove and rearrange memories, then try again.";
            render("loveCheck");
            return;
        }
        finished = true;
        const newlyCollected = game.completeMission(MISSION_ID);
        showSuccess();
        window.Room01MissionReward?.show(MISSION_ID, newlyCollected);
        window.Room01Audio?.play("paper");
    }
    function showSuccess() {
        if (!game.isCompleted("boyfriend")) return;
        finished = true;
        $("lovePuzzle").hidden = true;
        $("loveSuccess").hidden = false;
        const scrapbook = $("loveScrapbook");
        scrapbook.replaceChildren();
        // Reuse the existing scrapbook entries; the full stories remain in the archive.
        const story = title => data.scrapbook.find(entry => entry.title === title)?.text || "";
        const firstSentence = text => text.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() || text;
        const photos = data.scrapbook.filter(entry => entry.type === "photo");
        const memories = [
            { photo: photos[0], caption: "Where it all began", title: "An Unexpected Beginning", text: story("How Our Story Began") + " " + story("Beyond My First Impression") },
            { photo: photos[1], caption: "A moment with you", title: "A Moment Worth Keeping", text: firstSentence(story("The First Time We Met")) + " " + story("The Beginning of His Courtship") },
            { icon: "heart", caption: "Who He Is.", title: "Meet My Suitor — Dyjay", text: story("Meet My Suitor — Dyjay") },
            { icon: "message", caption: "The Little Things.", title: "Why He Is Special", text: firstSentence(story("What Makes Him Special")) + " " + firstSentence(story("My Favorite Little Things")) + " " + (story("My Favorite Little Things").match(/He also reminds me[^.]*\./)?.[0] || "") }
        ];
        const buttons = [];
        function selectMemory(index) {
            const memory = memories[index];
            buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
            $("loveMemoryNumber").textContent = `MEMORY ${String(index + 1).padStart(2, "0")} / 04`;
            $("loveMemoryTitle").textContent = memory.title;
            $("loveMemoryText").textContent = memory.text;
        }
        memories.forEach((memory, index) => {
            const button = node("button", "love-board-piece " + (memory.photo ? "love-board-photo" : "love-board-note"));
            button.type = "button";
            button.setAttribute("aria-controls", "loveMemoryTitle loveMemoryText");
            if (memory.photo) {
                button.append(photo(memory.photo.photo, memory.photo.fallback, "love-board-image"));
            } else {
                button.append(memoryIcon(memory));
            }
            button.append(node("span", "love-board-caption", memory.caption));
            if (!memory.photo) button.append(node("span", "love-note-label", "Read my note"));
            button.addEventListener("click", () => selectMemory(index));
            buttons.push(button);
            scrapbook.append(button);
        });
        selectMemory(0);
        const heading = $("loveSuccess").querySelector("h2");
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        document.querySelector(".love-scene").scrollTop = 0;
    }
    function start() {
        deck = [...events];
        window.Room01Utils.shuffle(deck);
        if (deck.every((e, i) => e.id === events[i].id)) [deck[0], deck[1]] = [deck[1], deck[0]];
        slots = Array(events.length).fill(null);
        selected = null; attempts = 0; finished = false;
        $("lovePuzzle").hidden = false;
        $("loveSuccess").hidden = true;
        status.textContent = "Select a memory to begin.";
        render();
        document.querySelector(".love-scene").scrollTop = 0;
    }
    $("loveCheck").addEventListener("click", check);
    $("loveReset").addEventListener("click", start);
    $("loveReplay").addEventListener("click", start);
    if (game.isCompleted(MISSION_ID)) showSuccess(); else start();
})();
