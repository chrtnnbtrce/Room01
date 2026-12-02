/* ==============================
   ROOM 01 - EXPLORE CONTROLLER
============================== */

(() => {

    const game = window.Room01Game;

    if (!game) {
        return;
    }

    /* ==============================
       HTML ELEMENTS
    ============================== */

    const hotspots =
        document.querySelectorAll("[data-mission]");

    const inventory =
        document.getElementById("inventoryItems");

    const counter =
        document.getElementById("componentCount");

    const objective =
        document.getElementById("currentObjective");

    const modal =
        document.getElementById("missionModal");

    const computer =
        document.getElementById("computerHotspot");

    const door =
        document.getElementById("doorHotspot");

    const journal =
        document.getElementById("journalBtn");

    const closeButton =
        document.getElementById("closeMissionBtn");

    const returnButton =
        document.getElementById("returnRoomBtn");

    /* ==============================
       INVENTORY ICONS
    ============================== */

    const lockIcon = `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="1.7"
             aria-hidden="true">

            <rect x="5" y="10"
                  width="14" height="12"
                  rx="2"/>

            <path d="M8 10V6
                     A4 4 0 0 1 16 6V10"/>

        </svg>
    `;

    /* ==============================
       RENDER INVENTORY
    ============================== */

    function renderInventory() {

        inventory.innerHTML = "";

        game.getMissions().forEach(mission => {

            const collected =
                game.isCompleted(mission.id);

            const slot =
                document.createElement("div");

            slot.className = collected
                ? "inventory-slot collected"
                : "inventory-slot";

            slot.title = mission.reward +
                (collected ? " - Collected" : " - Locked");

            slot.setAttribute(
                "aria-label",
                slot.title
            );

            if (collected) {
                const image = document.createElement('img');
                image.className = 'inventory-component-image';
                image.src = inventory.dataset.imageBase + mission.image;
                image.alt = mission.reward;
                image.draggable = false;
                image.addEventListener('error', () => { image.remove(); slot.insertAdjacentHTML('afterbegin', '<span class="inventory-fallback">&#10003;</span>'); }, { once: true });
                slot.appendChild(image);
            } else {
                slot.innerHTML = lockIcon;
            }

            const name =
                document.createElement("span");

            name.textContent = mission.shortName;

            slot.appendChild(name);

            const status = document.createElement('small');
            status.className = 'inventory-status';
            status.textContent = collected ? 'Collected' : 'Locked';
            slot.appendChild(status);
            inventory.appendChild(slot);

        });

    }

    /* ==============================
       UPDATE GAME INTERFACE
    ============================== */

    function updateRoom() {

        counter.textContent =
            game.getCollectedCount();

        renderInventory();

        const nextMission = game.getNextMission();
        hotspots.forEach(button => {
            const mission = game.getMission(button.dataset.mission);
            if (!mission) return;
            const completed = game.isCompleted(mission.id);
            const available = game.canAccessMission(mission.id);
            button.classList.toggle('completed', completed);
            button.classList.toggle('mission-locked', !available);
            button.classList.toggle('mission-next', available && !completed);
            button.querySelector('span').textContent = completed ? '✓' : mission.number;
            const state = completed ? 'Recovered' : available ? 'Available' : 'Locked';
            button.querySelector('small').textContent = `${mission.title} — ${state}`;
            button.setAttribute('aria-label', `${mission.title} — ${state}`);
            // Remove actual link for locked markers, including middle-click/context menu.
            if (button.matches('a')) {
                if (!button.dataset.originalHref) button.dataset.originalHref = button.getAttribute('href') || '';
                if (available) { button.setAttribute('href', button.dataset.originalHref); button.removeAttribute('role'); button.removeAttribute('tabindex'); }
                else { button.removeAttribute('href'); button.setAttribute('role', 'button'); button.setAttribute('tabindex', '0'); }
            }
        });

        const ready =
            game.canAssembleComputer();

        computer.classList.toggle(
            "available",
            ready
        );

        const booted = game.hasBootedComputer();
        const unlocked = game.isDoorUnlocked();
        const escaped = game.hasEscaped();
        journal.textContent = "Journal";
        journal.setAttribute("aria-label", "Open memory journal");
        door.classList.toggle("available", booted);
        door.querySelector("small").textContent = escaped ? "View Ending" : unlocked ? "Unlocked Door" : booted ? "Unlock Door" : "Locked Door";
        door.setAttribute("aria-label", escaped ? "Revisit escape ending" : unlocked ? "Unlocked exit door" : booted ? "Enter door combination" : "Locked exit door");
        objective.textContent = escaped ? "Story complete. Revisit your memories whenever you like." : unlocked ? "Door unlocked. Your final escape awaits."
            : booted ? "Use the recovered password at the bedroom door."
                : game.isComputerAssembled() ? "Computer assembled. Power on the system."
                    : ready ? "All components collected. Assemble the PC."
                        : nextMission ? `Mission ${String(nextMission.number).padStart(2, "0")} — ${nextMission.title}` : "Collect all seven computer components";
        if (journalDialog.open) renderJournal();

    }

    /* ==============================
       OPEN INFORMATION PANEL
    ============================== */

    function openPanel(
        label,
        title,
        gameTitle,
        description,
        reward
    ) {

        document.getElementById(
            "missionLabel"
        ).textContent = label;

        document.getElementById(
            "missionTitle"
        ).textContent = title;

        document.getElementById(
            "missionGame"
        ).textContent = gameTitle;

        document.getElementById(
            "missionDescription"
        ).textContent = description;

        document.getElementById(
            "missionReward"
        ).textContent = reward || "";

        window.Room01Audio?.play("paper");

        if (!modal.open) {

            modal.showModal();

        }

    }

    /* ==============================
    MISSION INTERACTIONS
 ============================== */

    function showLockedChallenge(id) {
        const reason = game.getAccessRequirement(id);
        if (!reason) return;
        const mission = game.getMission(id);
        const titles = { assembly: 'Computer Assembly', boot: 'Computer Startup', door: 'The Final Lock', ending: 'Beyond the Door', profile: 'Personal Profile' };
        openPanel('LOCKED FEATURE', mission?.title || titles[id] || 'Challenge locked', 'Access Denied', reason, 'STATUS: LOCKED');
    }
    hotspots.forEach(button => {
        button.addEventListener('click', event => {
            const id = button.dataset.mission;
            if (!game.canAccessMission(id)) { event.preventDefault(); showLockedChallenge(id); }
        });
        button.addEventListener('keydown', event => {
            if (!game.canAccessMission(button.dataset.mission) && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault(); showLockedChallenge(button.dataset.mission);
            }
        });
    });

    /* ==============================
       COMPUTER INTERACTION
    ============================== */

    computer.addEventListener("click", () => {

        const remaining =
            7 - game.getCollectedCount();

        if (game.canAssembleComputer()) {

            window.location.href = computer.dataset.url || "/ComputerAssembly";
            return;

        } else {

            openPanel(

                "LOCKED FEATURE",

                "Computer Assembly",

                "Missing Components",

                `Collect ${remaining} more computer ` +
                "components before assembling the PC.",

                "STATUS: LOCKED"

            );

        }

    });

    /* ==============================
       EXIT DOOR INTERACTION
    ============================== */

    door.addEventListener("click", () => {
        if (game.isDoorUnlocked()) {
            window.location.href = door.dataset.endingUrl || "/EscapeEnding";
            return;
        }
        if (game.hasBootedComputer()) {
            window.location.href = door.dataset.url || "/DoorLock";
            return;
        }
        const description = !game.canAssembleComputer()
            ? "Recover all seven components and assemble the computer to discover the password."
            : !game.isComputerAssembled() ? "Secure every computer component before powering on."
                : "Power on the assembled computer to recover the door password.";
        openPanel("EXIT", "The Locked Door", "Access Denied", description, "STATUS: LOCKED");
    });

    /* ==============================
       MEMORY JOURNAL PREVIEW
    ============================== */

    const journalDialog = document.getElementById("memoryJournal");
    const journalEntries = document.getElementById("journalEntries");
    const journalProfile = document.getElementById("journalProfile");
    const journalProfileUrl = journalProfile.getAttribute("href");
    const journalNode = window.Room01Utils.element;
    function renderJournal() {
        const missions = game.getMissions();
        const count = game.getCollectedCount();
        const focused = journalDialog.contains(document.activeElement) ? document.activeElement.dataset.journalLink : null;
        document.getElementById("journalCount").textContent = `${count} / ${missions.length}`;
        const progress = document.getElementById("journalProgress");
        progress.max = missions.length; progress.value = count;
        document.getElementById("journalObjective").textContent = "Current objective: " + objective.textContent.trim();
        journalEntries.replaceChildren();
        missions.forEach(mission => {
            const recovered = game.isCompleted(mission.id);
            const available = game.canAccessMission(mission.id);
            const state = recovered ? "recovered" : available ? "available" : "locked";
            const entry = journalNode("article", "journal-entry journal-" + state);
            const art = journalNode("div", "journal-art");
            if (recovered) {
                const image = journalNode("img", "journal-component");
                image.src = inventory.dataset.imageBase + mission.image;
                image.alt = mission.reward;
                image.draggable = false;
                image.addEventListener("error", () => { art.replaceChildren(journalNode("span", "journal-fallback", mission.shortName)); }, { once: true });
                art.append(image);
            } else if (available) {
                art.append(journalNode("span", "journal-number", String(mission.number).padStart(2, "0")));
            } else { art.innerHTML = lockIcon; }
            const copy = journalNode("div", "journal-copy");
            copy.append(journalNode("p", "journal-kicker", `CHAPTER ${String(mission.number).padStart(2, "0")} / ${recovered ? "RECOVERED" : available ? "AVAILABLE" : "LOCKED"}`));
            copy.append(journalNode("h3", "", recovered ? mission.chapterTitle : available ? mission.title : "Undiscovered Memory"));
            copy.append(journalNode("p", "journal-detail", recovered ? `${mission.title} · ${mission.reward} collected` : available ? mission.game : "Complete the preceding missions to unlock."));
            entry.append(art, copy);
            if (available) {
                const hotspot = Array.from(hotspots).find(el => el.dataset.mission === mission.id);
                const href = hotspot?.getAttribute("href") || hotspot?.dataset.originalHref;
                if (href) {
                    const link = journalNode("a", "journal-button", recovered ? "Read Memory →" : "Play Mission →");
                    link.href = href; link.dataset.journalLink = mission.id;
                    link.setAttribute("aria-label", (recovered ? "Read memory: " : "Play mission: ") + mission.title);
                    link.addEventListener("click", event => {
                        if (!game.canAccessMission(mission.id) || (recovered && !game.isCompleted(mission.id))) { event.preventDefault(); renderJournal(); }
                    });
                    entry.append(link);
                }
            } else { entry.append(journalNode("span", "journal-lock-label", "Locked")); }
            journalEntries.append(entry);
        });
        const escaped = game.hasEscaped();
        journalProfile.hidden = !escaped;
        if (escaped && journalProfileUrl) journalProfile.href = journalProfileUrl;
        else journalProfile.removeAttribute("href");
        if (focused) {
            const next = Array.from(journalEntries.querySelectorAll("[data-journal-link]")).find(el => el.dataset.journalLink === focused);
            (next || document.getElementById("journalClose")).focus({ preventScroll: true });
        }
    }
    journal.addEventListener("click", () => {
        renderJournal();
        window.Room01Audio?.play("paper");
        if (!journalDialog.open) journalDialog.showModal();
    });
    document.getElementById("journalClose").addEventListener("click", () => journalDialog.close());
    document.getElementById("journalReturn").addEventListener("click", () => journalDialog.close());
    journalDialog.addEventListener("close", () => journal.focus());
    journalProfile.addEventListener("click", event => {
        if (!game.hasEscaped()) { event.preventDefault(); renderJournal(); }
    });

    /* ==============================
       CLOSE MISSION PANEL
    ============================== */

    closeButton.addEventListener("click", () => {

        modal.close();

    });

    returnButton.addEventListener("click", () => {

        modal.close();

    });

    /* ==============================
       APPLY SAVED BRIGHTNESS
    ============================== */

    try {

        const settings = JSON.parse(
            localStorage.getItem("room01_settings")
            || "{}"
        );

        const brightness =
            Number.isFinite(settings?.brightness)

                ? Math.min(
                    100,
                    Math.max(0, settings.brightness)
                )

                : 50;

        const level =
            0.55 + (brightness / 100) * 0.9;

        document.querySelector(
            ".room-background"
        ).style.filter =
            `brightness(${level})`;

    } catch {



    }

    /* ==============================
       LISTEN FOR GAME PROGRESS
    ============================== */

    window.addEventListener(
        "room01:progressChanged",
        updateRoom
    );

    /* Initialize room */

    function updatePlayTime() {
        const el = document.getElementById('roomPlayTime');
        const stats = game.getCompletionStatistics();
        el.textContent = game.formatPlayingTime(stats.playingTimeMs);
        el.title = stats.partialTime ? 'Recorded since the statistics update' : 'Visible gameplay time';
    }
    updateRoom(); updatePlayTime();
    setInterval(updatePlayTime, 1000);
    window.addEventListener('room01:progressChanged', updatePlayTime);
    const requested = new URL(location.href);
    const locked = requested.searchParams.get('locked');
    if (locked) {
        requested.searchParams.delete('locked');
        history.replaceState(null, '', requested.href);
        showLockedChallenge(locked);
    }

})();
