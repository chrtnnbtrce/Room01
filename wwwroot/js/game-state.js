/* ==============================
   ROOM 01 - SHARED GAME STATE
============================== */

(() => {

    const STORAGE_KEY = "room01_progress";
    // Each entry is a mission ID and the number of securing actions required.
    const assemblyCounts = { family: 4, about: 1, education: 2, boyfriend: 4, hobbies: 2, travel: 1, future: 4 };
    function cleanAssembly(raw) {
        const result = {};
        for (const [id, count] of Object.entries(assemblyCounts)) {
            const item = raw?.[id];
            if (item?.placed === true) result[id] = {
                placed: true,
                secured: [...new Set(Array.isArray(item.secured) ? item.secured : [])]
                    .filter(n => Number.isInteger(n) && n >= 0 && n < count)
            };
        }
        // All parts other than the motherboard require a secured board.
        if (result.family?.secured.length !== assemblyCounts.family) {
            for (const id of Object.keys(assemblyCounts)) if (id !== 'family') delete result[id];
        }
        return result;
    }

    /* ==============================
       MISSION DATABASE
    ============================== */

    const missions = [

        {
            id: "about",
            number: 1,
            chapterTitle: "Beyond the Photograph",
            title: "About Me",
            game: "Photo Reconstruction",
            description:
                "Rearrange the scrambled photograph " +
                "to reveal my identity and personal story.",
            reward: "CPU (Processor)",
            shortName: "CPU",
            image: "cpu.png"
        },

        {
            id: "family",
            number: 2,
            chapterTitle: "The People I Call Home",
            title: "My Family",
            game: "Complete the Family Tree",
            description:
                "Match my family members to their " +
                "correct names and relationships.",
            reward: "Motherboard",
            shortName: "MB",
            image: "motherboard.png"
        },

        {
            id: "boyfriend",
            number: 3,
            chapterTitle: "A Story Still Unfolding",
            title: "My Suitor and I",
            game: "Our Story Timeline",
            description:
                "Arrange our meaningful memories in " +
                "chronological order to discover a story still unfolding.",
            reward: "Power Supply Unit",
            shortName: "PSU",
            image: "psu.png"
        },

        {
            id: "travel",
            number: 4,
            chapterTitle: "Miles of Memories",
            title: "Places I've Been",
            game: "The Memory Road Trip",
            description:
                "Drive through three destinations, avoid obstacles, " +
                "and collect the memory postcards.",
            reward: "Network Adapter",
            shortName: "Wi-Fi",
            image: "network-adapter.png"
        },

        {
            id: "education",
            number: 5,
            chapterTitle: "Chapters of My Growth",
            title: "Education",
            game: "The Academic Climb",
            description:
                "Jump across books, collect four graduation caps, " +
                "and reach the final flag.",
            reward: "RAM (Memory)",
            shortName: "RAM",
            image: "ram.png"
        },

        {
            id: "hobbies",
            number: 6,
            chapterTitle: "The Little Things That Make Me, Me",
            title: "Hobbies and Favorites",
            game: "The Arcade of Little Joys",
            description:
                "Stop the moving indicator inside the gold zone " +
                "to recover five of my favorite things.",
            reward: "Graphics Card (GPU)",
            shortName: "GPU",
            image: "gpu.png"
        },

        {
            id: "future",
            number: 7,
            chapterTitle: "The Woman I Am Becoming",
            title: "Dreams and Future Plans",
            game: "Decode My Future",
            description:
                "Decode four binary messages " +
                "to reveal my dreams and ambitions.",
            reward: "Solid State Drive",
            shortName: "SSD",
            image: "ssd.png"
        }

    ];

    /* ==============================
       LOAD GAME PROGRESS
    ============================== */

    function loadProgress(fallback = null) {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
                || "{}"
            );

            const completed = Array.isArray(saved?.completedMissions) ? saved.completedMissions : [];
            const allCollected = missions.every(m => completed.includes(m.id));
            const assembly = allCollected ? cleanAssembly(saved?.assembly) : {};
            const booted = allCollected && saved?.computerBooted === true &&
                Object.entries(assemblyCounts).every(([id, count]) => assembly[id]?.secured.length === count);
            const unlocked = booted && saved?.doorUnlocked === true;

            return {

                runId: typeof saved?.runId === "string" ? saved.runId : "legacy",
                completedMissions:
                    [...new Set(completed)].filter(id =>
                        missions.some(m => m.id === id)
                    ),
                assembly,
                computerBooted: booted,
                doorUnlocked: unlocked,
                escapeCompleted: unlocked && saved?.escapeCompleted === true

            };

        } catch {

            return fallback || {
                runId: "legacy", completedMissions: [], assembly: {}, computerBooted: false, doorUnlocked: false, escapeCompleted: false
            };

        }

    }

    let progress = loadProgress();
    let storageAvailable = true;
    function refreshProgress() {
        if (storageAvailable) progress = loadProgress(progress);
    }

    /* ==============================
       SAVE GAME PROGRESS
    ============================== */

    function saveProgress() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(progress)
            );
            storageAvailable = true;

        } catch (error) {
            storageAvailable = false;

            console.warn(
                "Unable to save game progress.",
                error
            );

        }

        window.dispatchEvent(
            new CustomEvent(
                "room01:progressChanged"
            )
        );

    }

    /* ==============================
       CHECK COMPLETED MISSIONS
    ============================== */

    function isCompleted(missionId) {

        return progress.completedMissions
            .includes(missionId);

    }

    /* ==============================
       COMPLETE A MISSION
    ============================== */

    // Old completed missions stay accessible, even if earned out of order.
    function getNextMission() {
        const next = missions.find(m => !isCompleted(m.id));
        return next ? { ...next } : null;
    }
    function canAccessMission(id) {
        return missions.some(m => m.id === id) &&
            (isCompleted(id) || getNextMission()?.id === id);
    }
    function getAccessRequirement(id) {
        const mission = missions.find(m => m.id === id);
        if (mission) {
            if (canAccessMission(id)) return null;
            const next = getNextMission();
            return `Complete Mission ${String(next.number).padStart(2, '0')} — ${next.title} first. Missions unlock in order.`;
        }
        switch (id) {
            case 'assembly': return canAssembleComputer() ? null : 'Recover all seven computer components before assembling the PC.';
            case 'boot': return isComputerAssembled() ? null : 'Install and secure all seven components before powering on the computer.';
            case 'door': return hasBootedComputer() ? null : 'Power on the assembled computer and recover the access code first.';
            case 'ending': return isDoorUnlocked() ? null : 'Unlock the bedroom door with the recovered access code first.';
            case 'profile': return hasEscaped() ? null : 'Complete the escape ending to unlock the full personal profile.';
            default: return 'This challenge is not available.';
        }
    }
    function completeMission(missionId) {
        refreshProgress();

        const mission = missions.find(
            item => item.id === missionId
        );

        if (!mission || isCompleted(missionId) || !canAccessMission(missionId)) {

            return false;

        }

        progress.completedMissions.push(
            missionId
        );

        saveProgress();

        return true;

    }

    /* ==============================
       COLLECTED COMPONENTS
    ============================== */

    function getCollectedComponents() {

        return missions.filter(
            mission => isCompleted(mission.id)
        );

    }

    function getCollectedCount() {

        return getCollectedComponents().length;

    }

    function canAssembleComputer() {

        return getCollectedCount() === missions.length;

    }

    /* ==============================
       RESET GAME
    ============================== */

    function resetProgress() {
        stopPlayClock(false);
        clockFallback = null;
        progress = {
            runId: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
            completedMissions: [], assembly: {}, computerBooted: false, doorUnlocked: false, escapeCompleted: false
        };

        saveProgress();

    }

    /* ==============================
       PUBLIC GAME STATE
    ============================== */

    function getAssemblyProgress() {
        return canAssembleComputer() ? cleanAssembly(progress.assembly) : {};
    }
    function isPartSecured(id) {
        return Object.hasOwn(assemblyCounts, id) && getAssemblyProgress()[id]?.secured.length === assemblyCounts[id];
    }
    function isComputerAssembled() {
        return canAssembleComputer() && Object.keys(assemblyCounts).every(isPartSecured);
    }
    function placeComponent(id) {
        refreshProgress();
        if (!canAssembleComputer() || !Object.hasOwn(assemblyCounts, id)) return false;
        const next = getAssemblyProgress();
        if (next[id]) return false;
        if (id !== 'family' && !isPartSecured('family')) return false;
        next[id] = { placed: true, secured: [] };
        progress.assembly = next;
        saveProgress();
        return true;
    }
    function secureComponent(id, index) {
        refreshProgress();
        const next = getAssemblyProgress();
        if (!next[id] || !Number.isInteger(index) || index < 0 || index >= assemblyCounts[id] || next[id].secured.includes(index)) return false;
        next[id].secured.push(index);
        progress.assembly = next;
        saveProgress();
        return true;
    }
    function resetAssembly() {
        refreshProgress();
        progress.assembly = {};
        progress.computerBooted = false;
        progress.doorUnlocked = false;
        progress.escapeCompleted = false;
        saveProgress();
    }

    function hasBootedComputer() {
        return isComputerAssembled() && progress.computerBooted === true;
    }
    function completeComputerBoot() {
        refreshProgress();
        if (!isComputerAssembled()) return false;
        if (!progress.computerBooted) { progress.computerBooted = true; progress.doorUnlocked = false; progress.escapeCompleted = false; saveProgress(); }
        return true;
    }

    function isDoorUnlocked() {
        return hasBootedComputer() && progress.doorUnlocked === true;
    }
    function unlockDoor(code) {
        refreshProgress();
        if (!hasBootedComputer() || String(code).trim().toUpperCase() !== "BSIT") return false;
        if (!progress.doorUnlocked) { progress.doorUnlocked = true; progress.escapeCompleted = false; saveProgress(); }
        return true;
    }

    function hasEscaped() {
        return isDoorUnlocked() && progress.escapeCompleted === true;
    }
    function completeEscape() {
        refreshProgress();
        if (!isDoorUnlocked()) return false;
        if (!progress.escapeCompleted) {
            stopPlayClock(true);
            progress.escapeCompleted = true; saveProgress();
        }
        return true;
    }

    /* Active gameplay clock. Separate storage avoids triggering page reloads on every tick. */
    const CLOCK_KEY = 'room01_play_clock';
    let clockFallback = null, clockWritable = true, clockStart = null, clockRun = null;
    let clockTimer = null, clockPageActive = false;
    function readClock() {
        let saved = null;
        if (clockWritable) {
            try { saved = JSON.parse(localStorage.getItem(CLOCK_KEY) || 'null'); }
            catch { saved = clockFallback; }
        } else saved = clockFallback;
        return saved?.runId === progress.runId && Number.isFinite(saved.ms) && saved.ms >= 0
            ? saved : null;
    }
    function writeClock(value) {
        clockFallback = value;
        try { localStorage.setItem(CLOCK_KEY, JSON.stringify(value)); clockWritable = true; }
        catch { clockWritable = false; }
    }
    function ensureClock() {
        const existing = readClock();
        if (existing) return existing;
        // Old completed saves have no reconstructable timing data.
        if (hasEscaped()) return null;
        const value = { runId: progress.runId, ms: 0, end: 0, partial: getCollectedCount() > 0 };
        writeClock(value);
        return value;
    }
    function clockEligible() {
        const path = location.pathname.replace(/\/$/, '').toLowerCase();
        if (path.endsWith('/exploreroom')) return true;
        const routes = { aboutme: 'about', myfamily: 'family', lovestory: 'boyfriend', places: 'travel', education: 'education', hobbies: 'hobbies', future: 'future', computerassembly: 'assembly', computerboot: 'boot', doorlock: 'door', escapeending: 'ending' };
        const route = routes[path.split('/').pop()];
        return !!route && getAccessRequirement(route) === null;
    }
    function flushPlayClock() {
        if (clockStart === null) return;
        const start = clockStart, run = clockRun, now = Date.now();
        clockStart = now;
        refreshProgress();
        if (run !== progress.runId || hasEscaped()) { clockStart = null; return; }
        const record = ensureClock();
        if (!record) return;
        // Merge overlapping visible intervals from multiple tabs; cap long gaps from sleep/throttling.
        const from = Math.max(start, now - 2500, Number(record.end) || 0);
        const delta = Math.max(0, now - from);
        if (delta > 0) writeClock({ ...record, ms: record.ms + delta, end: now });
    }
    function stopPlayClock(flush = true) {
        if (flush) flushPlayClock();
        clockStart = null; clockRun = null;
    }
    function syncPlayClock() {
        refreshProgress();
        const allowed = clockPageActive && !document.hidden && !hasEscaped() && clockEligible();
        if (!allowed) { stopPlayClock(false); return; }
        if (clockStart === null || clockRun !== progress.runId) {
            ensureClock(); clockStart = Date.now(); clockRun = progress.runId;
        }
    }
    function getCompletionStatistics() {
        const record = readClock();
        return {
            playingTimeMs: record ? record.ms : (hasEscaped() ? null : 0),
            partialTime: !!record?.partial, completedMissions: getCollectedCount(),
            collectedComponents: getCollectedCount(), totalMissions: missions.length, escaped: hasEscaped()
        };
    }
    function formatPlayingTime(ms) {
        if (ms === null) return 'Not recorded';
        const seconds = Math.floor(Math.max(0, ms) / 1000);
        return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
            .map(n => String(n).padStart(2, '0')).join(':');
    }
    function initPlayClock() {
        clockPageActive = true;
        syncPlayClock();
        clockTimer = setInterval(() => { syncPlayClock(); flushPlayClock(); }, 1000);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopPlayClock(true); else syncPlayClock();
        });
        window.addEventListener('pagehide', () => { stopPlayClock(true); clockPageActive = false; });
        window.addEventListener('pageshow', () => { clockPageActive = true; syncPlayClock(); });
        window.addEventListener('room01:progressChanged', syncPlayClock);
    }

    window.Room01Game = {

        getMissions() {
            return missions.map(m => ({ ...m }));
        },

        getMission(id) {
            const mission =
                missions.find(m => m.id === id);

            return mission
                ? { ...mission }
                : null;
        },

        getCompletionStatistics, formatPlayingTime,
        hasStartedGame() { return getCollectedCount() > 0 || readClock() !== null; },
        isCompleted, getNextMission, canAccessMission, getAccessRequirement,
        completeMission,
        getCollectedComponents,
        getCollectedCount,
        canAssembleComputer,
        resetProgress,
        getAssemblyProgress, isPartSecured, isComputerAssembled,
        placeComponent, secureComponent, resetAssembly,
        hasBootedComputer, completeComputerBoot, isDoorUnlocked, unlockDoor, hasEscaped, completeEscape

    };

    /* Restore progress when returning
       using the browser Back button. */

    window.addEventListener("pageshow", () => {

        refreshProgress();

        window.dispatchEvent(
            new CustomEvent(
                "room01:progressChanged"
            )
        );

    });

    window.addEventListener("storage", event => {
        if (event.key !== STORAGE_KEY && event.key !== null) return;
        refreshProgress();
        window.dispatchEvent(new CustomEvent("room01:progressChanged"));
    });

    if (typeof document !== "undefined" && typeof setInterval === "function") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initPlayClock, { once: true });
        else initPlayClock();
    }
})();
