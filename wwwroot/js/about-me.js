/* ==============================
   ROOM 01 - ABOUT ME MINI-GAME
============================== */

(() => {

    const MISSION_ID = "about";
    const GRID_SIZE = 3;
    const TOTAL_PIECES = 9;

    const game = window.Room01Game;

    const board =
        document.getElementById("puzzleBoard");

    const moveCount =
        document.getElementById("moveCount");

    const correctCount =
        document.getElementById("correctCount");

    const progressFill =
        document.getElementById("puzzleProgressFill");

    const status =
        document.getElementById("puzzleStatus");

    const shuffleBtn =
        document.getElementById("shuffleBtn");

    const puzzleSection =
        document.getElementById("puzzleSection");

    const successSection =
        document.getElementById("successSection");

    if (!board || !game) {
        return;
    }

    const imageUrl = board.dataset.image;

    let pieces = [];
    let selectedIndex = null;
    let moves = 0;
    let completed = false;
    let imageReady = false;

    /* ==============================
       CREATE SHUFFLED PIECES
    ============================== */

    function shufflePieces() {

        pieces = Array.from(
            { length: TOTAL_PIECES },
            (_, index) => index
        );

        // Fisher-Yates shuffle

        window.Room01Utils.shuffle(pieces);

        // Prevent an already solved puzzle.

        if (pieces.every((piece, index) =>
            piece === index)) {

            [pieces[0], pieces[1]] =
                [pieces[1], pieces[0]];

        }

    }

    /* ==============================
       RENDER PHOTO PUZZLE
    ============================== */

    function renderBoard(focusIndex = null) {

        board.innerHTML = "";

        pieces.forEach((piece, index) => {

            const button =
                document.createElement("button");

            button.type = "button";
            button.className = "puzzle-piece";

            const row =
                Math.floor(piece / GRID_SIZE);

            const column =
                piece % GRID_SIZE;

            const x =
                column * 100 / (GRID_SIZE - 1);

            const y =
                row * 100 / (GRID_SIZE - 1);

            button.style.backgroundImage =
                `url("${imageUrl}")`;

            button.style.backgroundPosition =
                `${x}% ${y}%`;

            button.setAttribute(
                "aria-label",
                `Photo tile ${index + 1}`
            );

            button.setAttribute(
                "aria-pressed",
                String(selectedIndex === index)
            );

            if (selectedIndex === index) {

                button.classList.add("selected");

            }

            button.addEventListener("click", () => {

                selectPiece(index);

            });

            board.appendChild(button);

        });

        if (focusIndex !== null) {

            board.children[focusIndex]?.focus();

        }

    }

    /* ==============================
       SELECT AND SWAP PIECES
    ============================== */

    function selectPiece(index) {

        if (completed || !imageReady) {
            return;
        }

        // Select the first puzzle piece.

        if (selectedIndex === null) {

            selectedIndex = index;

            status.textContent =
                "Select another piece to swap.";

            renderBoard(index);

            return;
        }

        // Deselect the same piece.

        if (selectedIndex === index) {

            selectedIndex = null;

            status.textContent =
                "Select two pieces to swap.";

            renderBoard(index);

            return;
        }

        // Swap the two selected pieces.

        [pieces[selectedIndex], pieces[index]] =
            [pieces[index], pieces[selectedIndex]];

        selectedIndex = null;

        moves++;

        status.textContent =
            "Keep going. Restore the photograph.";

        renderBoard(index);

        updateProgress();

        checkCompletion();

    }

    /* ==============================
       UPDATE PUZZLE PROGRESS
    ============================== */

    function updateProgress() {

        const correct = pieces.filter(
            (piece, index) => piece === index
        ).length;

        moveCount.textContent = moves;

        correctCount.textContent =
            `${correct} / ${TOTAL_PIECES}`;

        progressFill.style.width =
            `${correct / TOTAL_PIECES * 100}%`;

    }

    /* ==============================
       CHECK PUZZLE COMPLETION
    ============================== */

    function checkCompletion() {

        const solved = pieces.every(
            (piece, index) => piece === index
        );

        if (solved && !completed) {

            completed = true;

            // Award the CPU only after solving.

            const newlyCollected = game.completeMission(MISSION_ID);

            status.textContent =
                "Photograph restored successfully!";

            shuffleBtn.disabled = true;

            window.Room01Audio?.play("paper");

            setTimeout(() => { showSuccess(); window.Room01MissionReward?.show(MISSION_ID, newlyCollected); }, 650);

        }

    }

    /* ==============================
       SHOW PERSONAL INFORMATION
    ============================== */

    function showSuccess() {
        if (!game.isCompleted("about")) return;

        completed = true;

        puzzleSection.hidden = true;

        successSection.hidden = false;

        const heading = successSection.querySelector("h2");

        heading.tabIndex = -1;
        heading.focus();

    }

    /* ==============================
       RESTART PUZZLE
    ============================== */

    function startPuzzle() {

        if (!imageReady || completed) {
            return;
        }

        selectedIndex = null;
        moves = 0;

        shufflePieces();

        renderBoard();

        updateProgress();

        status.textContent =
            "Select two pieces to swap their positions.";

    }

    shuffleBtn.addEventListener(
        "click",
        startPuzzle
    );

    /* ==============================
       INITIALIZE MISSION
    ============================== */

    if (game.isCompleted(MISSION_ID)) {

        // Already completed players can
        // revisit the unlocked profile.

        showSuccess();
    }

    document.getElementById('aboutReplay').addEventListener('click', () => {
        completed = false;
        successSection.hidden = true;
        puzzleSection.hidden = false;
        if (imageReady) { shuffleBtn.disabled = false; startPuzzle(); }
        else status.textContent = 'Loading photograph...';
        document.querySelector('.about-scene')?.scrollTo(0, 0);
    });
    const image = new Image();

    image.onload = () => {

        imageReady = true;

        if (!completed) { shuffleBtn.disabled = false; startPuzzle(); }

    };

    image.onerror = () => {

        status.textContent =
            "Photograph not found. Add about-me.jpg " +
            "inside wwwroot/images.";

    };

    image.src = imageUrl;

})();
