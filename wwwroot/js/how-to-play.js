/* ==============================
   HOW TO PLAY CONTROLLER
============================== */

(() => {

    const howToPlayBtn =
        document.getElementById("howToPlayBtn");

    const howToPlayModal =
        document.getElementById("howToPlayModal");

    const closeHowToPlayBtn =
        document.getElementById("closeHowToPlayBtn");

    const gotItBtn =
        document.getElementById("gotItBtn");

    /* Check if all elements exist */

    if (!howToPlayBtn ||
        !howToPlayModal ||
        !closeHowToPlayBtn ||
        !gotItBtn) {

        return;
    }

    /* Open How to Play */

    howToPlayBtn.addEventListener("click", () => {

        if (!howToPlayModal.open) {

            howToPlayModal.showModal();

        }

    });

    /* Close using the X button */

    closeHowToPlayBtn.addEventListener("click", () => {

        howToPlayModal.close();

    });

    /* Close using GOT IT */

    gotItBtn.addEventListener("click", () => {

        howToPlayModal.close();

    });

    /* Close when clicking outside */

    howToPlayModal.addEventListener("click", (event) => {

        if (event.target === howToPlayModal) {

            const rect =
                howToPlayModal.getBoundingClientRect();

            const outside =
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom;

            if (outside) {

                howToPlayModal.close();

            }

        }

    });

    /* Restore focus when closed */

    howToPlayModal.addEventListener("close", () => {

        howToPlayBtn.focus();

    });

})();

