
(() => {

    "use strict";

    const game = window.Room01Game;
    const data = window.Room01FamilyData;
    const $ = window.Room01Utils.byId;
    const status = $("familyStatus");

    if (!game || !data ||
        !Array.isArray(data.members) ||
        data.members.length < 2 ||
        new Set(data.members.map(m => m.id)).size !== data.members.length ||
        new Set(data.members.map(m => m.slotLabel || m.role)).size !== data.members.length) {

        status.textContent =
            "Family data or game state is missing. Check family-data.js and game-state.js.";

        return;
    }

    const members = data.members;
    const practice = data.practice !== false;

    const photoBase = new URL(
        "../images/family/",
        document.currentScript.src
    );

    let selected = null;
    let matched = new Set();
    let attempts = 0;
    let order = [];
    let finished = false;

    $("familyDemo").hidden = !practice;

    // ==============================
    // CREATE HTML ELEMENT
    // ==============================

    const element = window.Room01Utils.element;

    // ==============================
    // FAMILY PHOTOGRAPH
    // ==============================

    function portrait(member, frameTag = "div") {

        const frame = element(
            frameTag,
            "family-portrait"
        );

        const fallback = element(
            "span",
            "family-placeholder",
            member.photoCaption || member.name
        );

        frame.append(fallback);

        if (member.photo) {

            const image = document.createElement("img");

            image.alt = member.name;

            // Individual photograph adjustment.

            image.style.objectFit =
                member.id === "argus" ? "contain" : "cover";

            if (member.id === "argus") {
                image.style.backgroundColor = "#000000";
            }

            image.style.objectPosition =
                member.imagePosition || "center center";

            // Hide placeholder when photo loads.

            image.addEventListener("load", () => {

                fallback.hidden = true;

            });

            // Display placeholder if photo is missing.

            image.addEventListener("error", () => {

                image.remove();

                fallback.hidden = false;

            });

            image.src = new URL(
                encodeURIComponent(member.photo),
                photoBase
            ).href;

            frame.append(image);
        }

        return frame;
    }

    // ==============================
    // RENDER FAMILY TREE
    // ==============================

    function render() {

        $("familySlots").replaceChildren();
        $("familyCards").replaceChildren();

        const groups = [

            {
                id: "parents",
                label: "My parents"
            },

            {
                id: "siblings",
                label: "Me and my siblings"
            }

        ];

        groups.forEach(group => {

            const section = element(
                "section",
                "family-tree-group"
            );

            section.append(
                element(
                    "h3",
                    "family-group-title",
                    group.label
                )
            );

            const row = element(
                "div",
                "family-slot-row " + group.id
            );

            if (group.id === "siblings") {

                const me = element(
                    "div",
                    "family-self"
                );

                me.append(
                    element("strong", "", "Me"),
                    element("span", "", "My place in the family")
                );

                row.append(me);
            }

            members
                .filter(m => m.group === group.id)
                .forEach(member => {

                    const done = matched.has(member.id);

                    const slot = element(
                        "button",
                        "family-slot" +
                        (done ? " matched" : "")
                    );

                    slot.type = "button";

                    slot.disabled = done || finished;

                    slot.dataset.id = member.id;

                    slot.append(
                        element(
                            "strong",
                            "",
                            member.role
                        )
                    );

                    slot.append(
                        element(
                            "span",
                            "slot-label",
                            member.slotLabel
                        )
                    );

                    slot.append(
                        element(
                            "span",
                            "",
                            done
                                ? member.name + " ✓"
                                : "Empty slot"
                        )
                    );

                    slot.addEventListener(
                        "click",
                        () => match(member)
                    );

                    row.append(slot);

                });

            section.append(row);

            $("familySlots").append(section);

        });

        // ==============================
        // UNSORTED MEMORY CARDS
        // ==============================

        order.forEach(member => {

            const done = matched.has(member.id);

            const card = element(
                "button",
                "family-card" +
                (selected === member.id ? " selected" : "") +
                (done ? " used" : "")
            );

            card.type = "button";

            card.dataset.id = member.id;

            card.disabled = done || finished;

            card.setAttribute(
                "aria-pressed",
                String(selected === member.id)
            );

            card.append(

                portrait(member),

                element(
                    "strong",
                    "",
                    member.name
                ),

                element(
                    "span",
                    "family-clue",
                    done
                        ? "Matched ✓"
                        : member.clue
                )

            );

            card.addEventListener("click", () => {

                selected =
                    selected === member.id
                        ? null
                        : member.id;

                status.textContent = selected

                    ? "Now choose the correct relationship and memory."

                    : "Select a memory card.";

                render();

                const next = [
                    ...$("familyCards").children
                ].find(c =>
                    c.dataset.id === member.id
                );

                next?.focus({
                    preventScroll: true
                });

            });

            $("familyCards").append(card);

        });

        // Update game statistics.

        $("familyCount").textContent =
            `${matched.size} / ${members.length} matched`;

        $("familyMoves").textContent =
            `${attempts} ${attempts === 1 ? "attempt" : "attempts"}`;

        $("familyProgress").max = members.length;

        $("familyProgress").value = matched.size;

    }

    // ==============================
    // MATCH FAMILY MEMBER
    // ==============================

    function match(member) {

        if (finished || matched.has(member.id)) {
            return;
        }

        if (!selected) {

            status.textContent =
                "Select a memory card first.";

            return;
        }

        attempts++;

        if (selected === member.id) {

            matched.add(member.id);

            selected = null;

            status.textContent =
                "Correct! A memory has been restored.";

        } else {

            status.textContent =
                "Not quite. Read the clue and try another memory slot.";

        }

        // Check whether all members are matched.

        if (matched.size === members.length) {

            finished = true;

            const newlyCollected = !practice && game.completeMission("family");

            showSuccess();
            if (!practice) window.Room01MissionReward?.show("family", newlyCollected);

            window.Room01Audio?.play("paper");

        } else {

            render();

            const next = [

                ...$("familySlots").querySelectorAll("button")

            ].find(c =>

                c.dataset.id === member.id &&
                !c.disabled

            ) || [

                ...$("familyCards").children

            ].find(c => !c.disabled);

            next?.focus({
                preventScroll: true
            });

        }

    }

    // ==============================
    // SHOW FAMILY SCRAPBOOK
    // ==============================

    function showSuccess() {
        if (!practice && !game.isCompleted("family")) return;

        finished = true;

        $("familyPuzzle").hidden = true;

        $("familySuccess").hidden = false;

        $("familyIntro").textContent =
            "Different personalities, one family.";

        $("familyProfiles").replaceChildren();

        // Short scrapbook captions; the full stories remain in family-data.js.
        const albumCaptions = {
            eva: "My strength and encouragement.",
            argie: "Love beyond blood; he treats us as his own.",
            chester: "My goofy brother and confidant.",
            caeden: "My quiet Marvel movie buddy.",
            argaea: "My brave sister and birthday twin.",
            argeus: "The first sibling I cared for as a baby.",
            argus: "Our little blessing, still waiting to meet."
        };

        members.forEach(member => {
            const card = element("button", "family-person");
            card.type = "button";
            card.dataset.member = member.id;
            card.setAttribute("aria-pressed", "false");
            card.setAttribute("aria-controls", "familyAlbumDetail");

            const details = element("span", "family-person-details");
            details.append(
                element("strong", "family-person-name", member.name),
                element("small", "", member.role),
                element("span", "family-person-caption", (!practice && albumCaptions[member.id]) || member.slotLabel || member.personality || member.description || "")
            );
            card.append(portrait(member, "span"), details);
            card.addEventListener("click", () => showAlbumDetail(member, true));
            $("familyProfiles").append(card);
        });

        // Always open the recovered album on the group photograph.
        showAlbumDetail(null);

        // Motherboard reward.

        $("familyRewardLabel").textContent = practice

            ? "PRACTICE COMPLETE"

            : "ITEM COLLECTED";

        $("familyRewardText").textContent = practice

            ? "Personalize the family data to enable the permanent reward."

            : "Added to your inventory.";

        $("familyReward").classList.toggle(
            "earned",
            !practice
        );

        const heading = $("familySuccess")
            .querySelector("h2");

        heading.tabIndex = -1;

        heading.focus({
            preventScroll: true
        });

        document.querySelector(".family-scene")
            .scrollTop = 0;

    }


    // Reuse the original family data for the selected person's full memory.
    function showAlbumDetail(member, bringIntoView = false) {
        const detail = $("familyAlbumDetail");
        const figure = $("familyGroupPhotoBlock");
        const image = $("familyGroupPhoto");
        const fallback = $("familyAlbumPhotoFallback");
        const filename = member ? member.photo : data.familyPhoto;
        const caption = member
            ? `${member.name} — ${member.role}`
            : (practice ? (data.familyPhotoCaption || "Our family") : "My favorite people, my forever home.");
        const description = member
            ? (member.description || member.clue || member.personality || "")
            : (practice ? (data.favoriteMemory || "") : "Returning to Bohol, where we once lived, brought back our happiest memories and made our bond even more meaningful.");

        detail.classList.toggle("is-individual", Boolean(member));
        // Center only the five requested recovered-album portraits.
        image.classList.toggle("family-photo-centered",
            ["argie", "chester", "caeden", "argeus", "argaea"].includes(member?.id));
        $("familyGroupPhotoCaption").textContent = caption;
        $("familyMemoryLabel").textContent = member ? "WHY THEY ARE SPECIAL TO ME" : "A MEMORY I TREASURE";
        $("familyMemoryTitle").textContent = member ? member.name : "Back to Bohol";
        $("familyFavoriteText").textContent = description;
        $("familyFavorite").hidden = !description;
        $("familyShowGroup").setAttribute("aria-pressed", String(!member));
        $("familyProfiles").querySelectorAll("button[data-member]").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.member === member?.id));
        });

        // Use the full-size original image; never crop an individual portrait.
        image.onload = null;
        image.onerror = null;
        image.hidden = true;
        fallback.hidden = false;
        figure.hidden = false;
        image.alt = caption;
        if (filename) {
            const url = new URL(encodeURIComponent(filename), photoBase).href;
            const updatePhoto = () => {
                if (image.src !== url) return;
                const loaded = image.complete && image.naturalWidth > 0;
                image.hidden = !loaded;
                fallback.hidden = loaded;
            };
            image.onload = updatePhoto;
            image.onerror = updatePhoto;
            if (image.src !== url) image.src = url;
            updatePhoto();
        } else {
            image.removeAttribute("src");
        }

        // On a narrow screen the detail sits above the list.
        if (bringIntoView && window.matchMedia("(max-width: 760px)").matches) {
            detail.scrollIntoView({ block: "nearest", behavior: "instant" });
        }
    }


    // START OR RESTART THE GAME
    function start() {

        selected = null;

        matched = new Set();

        attempts = 0;

        finished = false;

        order = [...members];

        // Shuffle family memory cards.

        window.Room01Utils.shuffle(order);

        $("familyPuzzle").hidden = false;

        $("familySuccess").hidden = true;

        status.textContent =
            "Select a memory card to begin.";

        render();

        document.querySelector(".family-scene")
            .scrollTop = 0;

    }


    // EVENT LISTENERS
    $("familyReset").addEventListener(
        "click",
        start
    );

    $("familyReplay").addEventListener(
        "click",
        start
    );


    $("familyShowGroup").addEventListener("click", () => showAlbumDetail(null, true));


    // INITIALIZE MISSION
    if (!practice && game.isCompleted("family")) {

        showSuccess();

    } else {

        start();

    }

})();
