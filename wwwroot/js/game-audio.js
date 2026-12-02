/* ==============================
   ROOM 01 - GAME AUDIO MANAGER
============================== */

(() => {

    const STORAGE_KEY = "room01_settings";

    const audioPath = new URL(
        "../audio/",
        document.currentScript.src
    );

    /* ==============================
       AUDIO FILES
    ============================== */

    const audio = {

        music: new Audio(
            new URL("menu-music.wav", audioPath).href
        ),

        rain: new Audio(
            new URL("rain-ambience.wav", audioPath).href
        ),

        hover: new Audio(
            new URL("button-hover.wav", audioPath).href
        ),

        click: new Audio(
            new URL("button-click.wav", audioPath).href
        ),

        paper: new Audio(
            new URL("paper-open.wav", audioPath).href
        )

    };

    /* ==============================
       AUDIO CONFIGURATION
    ============================== */

    audio.music.loop = true;
    audio.rain.loop = true;

    Object.values(audio).forEach(sound => {

        sound.preload = "auto";

    });

    let audioStarted = false;

    /* ==============================
       DEFAULT VOLUME SETTINGS
    ============================== */

    const defaults = {
        masterVolume: 80,
        musicVolume: 60,
        sfxVolume: 90
    };

    function normalizeVolume(value, fallback) {

        return Number.isFinite(value)
            ? Math.min(100, Math.max(0, value)) / 100
            : fallback / 100;

    }

    /* ==============================
       LOAD SAVED SETTINGS
    ============================== */

    function loadSettings() {

        try {

            const stored = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            return {
                ...defaults,
                ...(stored || {})
            };

        } catch {

            return { ...defaults };

        }

    }

    /* ==============================
       APPLY VOLUME SETTINGS
    ============================== */

    function applyVolume(settings) {

        const master = normalizeVolume(
            settings.masterVolume, 80
        );

        const music = normalizeVolume(
            settings.musicVolume, 60
        );

        const sfx = normalizeVolume(
            settings.sfxVolume, 90
        );

        audio.music.volume =
            master * music * 0.55;

        audio.rain.volume =
            master * sfx * 0.40;

        audio.hover.volume =
            master * sfx * 0.20;

        audio.click.volume =
            master * sfx * 0.60;

        audio.paper.volume =
            master * sfx * 0.65;

    }

    /* ==============================
       START BACKGROUND AUDIO
    ============================== */

    async function startAudio() {

        if (audioStarted &&
            !audio.music.paused &&
            !audio.rain.paused) {

            return;

        }

        audioStarted = true;

        applyVolume(loadSettings());

        try {

            await Promise.all([
                audio.music.play(),
                audio.rain.play()
            ]);

        } catch (error) {

            console.warn(
                "Audio playback unavailable:",
                error
            );

        }

    }

    /* ==============================
       PLAY SOUND EFFECT
    ============================== */

    function playSound(name) {

        const sound = audio[name];

        if (!sound || !audioStarted) {
            return;
        }

        sound.currentTime = 0;

        sound.play().catch(() => { });

    }

    /* ==============================
       BROWSER AUDIO ACTIVATION
    ============================== */

    document.addEventListener(
        "pointerdown",
        startAudio
    );

    document.addEventListener(
        "keydown",
        startAudio
    );

    /* ==============================
       BUTTON HOVER SOUND
    ============================== */

    document.querySelectorAll(
        ".menu-button, " +
        ".close-modal, " +
        ".speed-button, " +
        ".reset-settings"
    ).forEach(button => {

        button.addEventListener(
            "mouseenter",
            () => playSound("hover")
        );

    });

    /* ==============================
       BUTTON CLICK SOUND
    ============================== */

    document.addEventListener("click", event => {

        const button = event.target.closest(
            "button, .menu-button"
        );

        if (!button || button.disabled) {
            return;
        }

        playSound("click");

        /* Paper-opening sound for overlays */

        if (button.id === "howToPlayBtn" ||
            button.id === "settingsBtn") {

            playSound("paper");

        }

    });

    /* ==============================
       LISTEN FOR SETTINGS CHANGES
    ============================== */

    window.addEventListener(
        "room01:settingsChanged",
        event => {

            applyVolume(event.detail);

        }
    );

    /* ==============================
       REUSABLE AUDIO CONTROLLER
    ============================== */

    window.Room01Audio = {

        start: startAudio,

        play: playSound,

        applyVolume: applyVolume,

        pauseMusic() {
            audio.music.pause();
        },

        pauseAmbience() {
            audio.rain.pause();
        }

    };

    /* Initialize saved volume */

    applyVolume(loadSettings());

})();