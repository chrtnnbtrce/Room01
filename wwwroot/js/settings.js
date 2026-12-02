/* ==============================
   ROOM 01 SETTINGS CONTROLLER
============================== */

(() => {

    const STORAGE_KEY = "room01_settings";

    /* Default Settings */

    const defaultSettings = {
        masterVolume: 80,
        musicVolume: 60,
        sfxVolume: 90,
        brightness: 50,
        subtitles: true,
        textSpeed: "normal"
    };

    /* HTML Elements */

    const settingsBtn =
        document.getElementById("settingsBtn");

    const settingsModal =
        document.getElementById("settingsModal");

    const closeSettingsBtn =
        document.getElementById("closeSettingsBtn");

    const settingsForm =
        document.getElementById("settingsForm");

    const resetSettingsBtn =
        document.getElementById("resetSettingsBtn");

    const status =
        document.getElementById("settingsStatus");

    const fullscreen =
        document.getElementById("fullscreen");


    const subtitles =
        document.getElementById("subtitles");

    const speedButtons =
        document.querySelectorAll(".speed-button");

    const background =
        document.querySelector(".menu-background");

    const rangeIds = [
        "masterVolume",
        "musicVolume",
        "sfxVolume",
        "brightness"
    ];

    let selectedSpeed = "normal";

    if (!settingsBtn || !settingsModal ||
        !settingsForm) {
        return;
    }

    /* ==============================
       LOAD SAVED SETTINGS
    ============================== */

    function loadSettings() {

        try {

            const stored =
                JSON.parse(
                    localStorage.getItem(STORAGE_KEY)
                ) || {};

            const result = { ...defaultSettings };

            rangeIds.forEach(id => {

                if (Number.isFinite(stored[id])) {

                    result[id] = Math.min(
                        100,
                        Math.max(0, stored[id])
                    );

                }

            });

            if (typeof stored.subtitles === "boolean") {
                result.subtitles = stored.subtitles;
            }

            if (["slow", "normal", "fast"]
                .includes(stored.textSpeed)) {

                result.textSpeed = stored.textSpeed;

            }

            return result;

        } catch {

            return { ...defaultSettings };

        }

    }

    /* ==============================
       UPDATE SLIDER APPEARANCE
    ============================== */

    function updateSlider(id) {

        const slider =
            document.getElementById(id);

        const output =
            document.getElementById(id + "Value");

        const value = slider.value;

        output.textContent = value + "%";

        slider.style.background =
            `linear-gradient(
                to right,
                #c6a16c ${value}%,
                #100c09 ${value}%
            )`;

    }

    /* ==============================
       UPDATE TOGGLE LABELS
    ============================== */

    function updateToggles() {


        document.getElementById(
            "fullscreenValue"
        ).textContent =
            fullscreen.checked ? "ON" : "OFF";

        document.getElementById(
            "subtitlesValue"
        ).textContent =
            subtitles.checked ? "ON" : "OFF";

    }

    /* ==============================
       SELECT TEXT SPEED
    ============================== */

    function setTextSpeed(speed) {

        selectedSpeed = speed;

        speedButtons.forEach(button => {

            const active =
                button.dataset.speed === speed;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

    }

    /* ==============================
       DISPLAY SETTINGS IN MODAL
    ============================== */

    function displaySettings(settings) {

        rangeIds.forEach(id => {

            document.getElementById(id).value =
                settings[id];

            updateSlider(id);

        });

        subtitles.checked = settings.subtitles;

        fullscreen.checked =
            Boolean(document.fullscreenElement);

        fullscreen.disabled =
            !document.fullscreenEnabled;

        setTextSpeed(settings.textSpeed);

        updateToggles();

    }

    /* ==============================
       APPLY BRIGHTNESS
    ============================== */

    function applyBrightness(value) {

        // 50% is the original image brightness.
        // The minimum stays visible.

        const level = 0.55 + (value / 100) * 0.9;

        if (background) {

            background.style.filter =
                `brightness(${level})`;

        }

    }

    /* ==============================
       APPLY SAVED PREFERENCES
    ============================== */

    function applySettings(settings) {

        applyBrightness(settings.brightness);

        // Audio and dialogue controllers will
        // listen for this event in future steps.

        window.dispatchEvent(
            new CustomEvent(
                "room01:settingsChanged",
                { detail: { ...settings } }
            )
        );

    }

    /* ==============================
       SLIDER EVENTS
    ============================== */

    rangeIds.forEach(id => {

        document.getElementById(id)
            .addEventListener("input", () => {

                updateSlider(id);

                if (id === "brightness") {

                    applyBrightness(
                        Number(
                            document.getElementById(id).value
                        )
                    );

                }

            });

    });

    /* ==============================
       TOGGLE EVENTS
    ============================== */

    fullscreen.addEventListener(
        "change",
        updateToggles
    );


    subtitles.addEventListener(
        "change",
        updateToggles
    );

    /* ==============================
       TEXT SPEED EVENTS
    ============================== */

    speedButtons.forEach(button => {

        button.addEventListener("click", () => {

            setTextSpeed(button.dataset.speed);

        });

    });

    /* ==============================
       OPEN SETTINGS
    ============================== */

    settingsBtn.addEventListener("click", () => {

        displaySettings(loadSettings());

        status.textContent = "";

        if (!settingsModal.open) {

            settingsModal.showModal();

        }

    });

    /* ==============================
       CLOSE SETTINGS
    ============================== */

    closeSettingsBtn.addEventListener("click", () => {

        settingsModal.close();

    });

    settingsModal.addEventListener("close", () => {

        // Restore saved brightness if the
        // player closes without saving.

        applySettings(loadSettings());

        settingsBtn.focus();

    });

    /* ==============================
       RESET DEFAULT SETTINGS
    ============================== */

    resetSettingsBtn.addEventListener("click", () => {

        displaySettings(defaultSettings);

        fullscreen.checked = false;

        updateToggles();

        applyBrightness(defaultSettings.brightness);

        status.textContent =
            "Default settings restored. Save to confirm.";

    });

    /* ==============================
       SAVE SETTINGS
    ============================== */

    settingsForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const settings = {

                masterVolume:
                    Number(document.getElementById(
                        "masterVolume"
                    ).value),

                musicVolume:
                    Number(document.getElementById(
                        "musicVolume"
                    ).value),

                sfxVolume:
                    Number(document.getElementById(
                        "sfxVolume"
                    ).value),

                brightness:
                    Number(document.getElementById(
                        "brightness"
                    ).value),

                subtitles: subtitles.checked,

                textSpeed: selectedSpeed

            };

            /* Store player preferences */

            try {

                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(settings)
                );

            } catch {

                status.textContent =
                    "Unable to save settings in this browser.";

                return;

            }

            applySettings(settings);

            /* Apply fullscreen preference */

            try {

                if (fullscreen.checked &&
                    !document.fullscreenElement) {

                    await document.documentElement
                        .requestFullscreen();

                } else if (!fullscreen.checked &&
                    document.fullscreenElement) {

                    await document.exitFullscreen();

                }

            } catch {

                status.textContent =
                    "Settings saved, but fullscreen is unavailable.";

                fullscreen.checked =
                    Boolean(document.fullscreenElement);

                updateToggles();

                return;

            }

            settingsModal.close();

        }
    );

    /* ==============================
       FULLSCREEN STATE
    ============================== */

    document.addEventListener(
        "fullscreenchange",
        () => {

            fullscreen.checked =
                Boolean(document.fullscreenElement);

            updateToggles();

        }
    );

    document.getElementById("resetGameProgressBtn")?.addEventListener("click", () => {
        if (!window.Room01Game) return;
        if (!window.confirm("Start a new game? This will clear all seven recovered memories, computer assembly, and ending progress on this browser. Your settings will stay the same.")) return;
        window.Room01Game.resetProgress();
        status.textContent = "Game progress reset. Select Start Game to begin again.";
    });

    /* ==============================
       INITIALIZE SETTINGS
    ============================== */

    const initialSettings = loadSettings();

    displaySettings(initialSettings);

    applySettings(initialSettings);

})();
