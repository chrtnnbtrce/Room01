/* ==============================
   ROOM 01 - ENTER ROOM
============================== */

(() => {

    const STORAGE_KEY = "room01_settings";

    const background =
        document.querySelector(
            ".doorway-background"
        );

    const enterRoomBtn =
        document.getElementById("enterRoomBtn");

    const transition =
        document.getElementById("sceneTransition");

    let entering = false;

    /* ==============================
       LOAD SAVED SETTINGS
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

    /* ==============================
       APPLY BRIGHTNESS
    ============================== */

    const settings = loadSettings();

    const brightness =
        Number.isFinite(settings.brightness)
            ? Math.min(
                100,
                Math.max(0, settings.brightness)
            )
            : 50;

    if (background) {

        const level =
            0.55 + (brightness / 100) * 0.9;

        background.style.filter =
            `brightness(${level})`;

    }

    /* ==============================
       ENTER ROOM TRANSITION
    ============================== */

    if (enterRoomBtn && transition) {

        enterRoomBtn.addEventListener(
            "click",
            event => {

                // Preserve normal modified-click behavior.
                if (event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey) {
                    return;
                }

                event.preventDefault();

                if (entering) {
                    return;
                }

                entering = true;

                const destination =
                    enterRoomBtn.href;

                // Play existing game sound.

                window.Room01Audio?.play("click");

                // Fade the screen to black.

                const reduceMotion =
                    window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches;

                const animate = !reduceMotion;
                if (animate) transition.classList.add("active");

                // Navigate to the next Razor Page.

                setTimeout(() => {

                    window.location.href =
                        destination;

                }, animate ? 900 : 0);

            }
        );

        // Restore state if browser Back is used.

        window.addEventListener("pageshow", () => {

            entering = false;

            transition.classList.remove("active");

        });

    }

})();