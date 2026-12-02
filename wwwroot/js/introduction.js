/* ==============================
   ROOM 01 - INTRODUCTION
============================== */

(() => {

    const STORAGE_KEY = "room01_settings";

    /* HTML Elements */

    const dialogue =
        document.getElementById("introDialogue");

    const skipButton =
        document.getElementById("skipDialogueBtn");

    const sceneCaption =
        document.getElementById("sceneCaption");

    const background =
        document.querySelector(".menu-background");

    if (!dialogue || !skipButton) {
        return;
    }

    /* ==============================
       LOAD PLAYER SETTINGS
    ============================== */

    function loadSettings() {

        const defaults = {
            brightness: 50,
            subtitles: true,
            textSpeed: "normal"
        };

        try {

            return {
                ...defaults,
                ...JSON.parse(
                    localStorage.getItem(STORAGE_KEY)
                    || "{}"
                )
            };

        } catch {

            return defaults;

        }
    }

    const settings = loadSettings();

    /* ==============================
       APPLY BRIGHTNESS
    ============================== */

    const brightness =
        Number.isFinite(settings.brightness)
            ? Math.min(100, Math.max(0,
                settings.brightness))
            : 50;

    if (background) {

        const level =
            0.55 + (brightness / 100) * 0.9;

        background.style.filter =
            `brightness(${level})`;

    }

    /* ==============================
       APPLY SUBTITLE PREFERENCE
    ============================== */

    if (sceneCaption) {

        sceneCaption.hidden =
            settings.subtitles === false;

    }

    /* ==============================
       TEXT SPEED SETTINGS
    ============================== */

    const textSpeeds = {
        slow: 65,
        normal: 30,
        fast: 12
    };

    const typingDelay =
        textSpeeds[settings.textSpeed] || 30;

    const reduceMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

    /* ==============================
       PREPARE TYPEWRITER
    ============================== */

    const paragraphs = Array.from(
        dialogue.querySelectorAll("p")
    );

    const messages = paragraphs.map(
        paragraph => paragraph.textContent
            .trim()
            .replace(/\s+/g, " ")
    );

    let timer = null;
    let paragraphIndex = 0;
    let characterIndex = 0;
    let finished = false;

    /* Keep a readable copy for
       assistive technologies */

    function prepareParagraphs() {

        paragraphs.forEach((paragraph, index) => {

            paragraph.textContent = "";

            const fullText =
                document.createElement("span");

            fullText.textContent = messages[index];

            fullText.style.position = "absolute";
            fullText.style.width = "1px";
            fullText.style.height = "1px";
            fullText.style.overflow = "hidden";
            fullText.style.clipPath = "inset(50%)";

            paragraph.appendChild(fullText);

            const animatedText =
                document.createElement("span");

            animatedText.className = "animated-text";

            animatedText.setAttribute(
                "aria-hidden", "true"
            );

            const remainingText =
                document.createElement("span");

            remainingText.className =
                "typewriter-pending";

            remainingText.textContent =
                messages[index];

            remainingText.setAttribute(
                "aria-hidden", "true"
            );

            paragraph.appendChild(animatedText);
            paragraph.appendChild(remainingText);

        });
    }

    /* ==============================
       TYPEWRITER ANIMATION
    ============================== */

    function typeNextCharacter() {

        if (finished) {
            return;
        }

        if (paragraphIndex >= paragraphs.length) {

            finishDialogue();
            return;

        }

        const paragraph =
            paragraphs[paragraphIndex];

        const message =
            messages[paragraphIndex];

        const animatedText =
            paragraph.querySelector(".animated-text");

        const remainingText =
            paragraph.querySelector(
                ".typewriter-pending"
            );

        characterIndex++;

        animatedText.textContent =
            message.slice(0, characterIndex);

        remainingText.textContent =
            message.slice(characterIndex);

        if (characterIndex >= message.length) {

            paragraphIndex++;
            characterIndex = 0;

            timer = setTimeout(
                typeNextCharacter,
                220
            );

        } else {

            timer = setTimeout(
                typeNextCharacter,
                typingDelay
            );

        }
    }

    /* ==============================
       FINISH OR SKIP DIALOGUE
    ============================== */

    function finishDialogue() {

        finished = true;

        clearTimeout(timer);

        paragraphs.forEach((paragraph, index) => {

            paragraph.textContent =
                messages[index];

        });

        skipButton.hidden = true;
    }

    skipButton.addEventListener(
        "click",
        finishDialogue
    );

    /* ==============================
       START INTRODUCTION
    ============================== */

    if (reduceMotion) {

        finishDialogue();

    } else {

        prepareParagraphs();

        skipButton.hidden = false;

        timer = setTimeout(
            typeNextCharacter,
            500
        );

    }

})();