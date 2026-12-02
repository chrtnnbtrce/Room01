/* ROOM 01 — a two-page autobiography with a physical sheet turn. */
(() => {
    'use strict';
    const game = window.Room01Game;
    const $ = window.Room01Utils.byId;
    const node = window.Room01Utils.element;
    const root = $('profileChapters'), pages = $('profPages');
    const prev = $('profPrev'), next = $('profNext'), contents = $('profContents');
    const imageRoot = root.dataset.images;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = matchMedia('(max-width: 700px)');
    const f = window.Room01FamilyData, l = window.Room01LoveData, t = window.Room01TravelData;
    const e = window.Room01EducationData, d = window.Room01FutureData;
    const image = (folder, file) => file ? `${folder}/${file}` : '';
    const chapterPhotos = (folder, entries) => (entries || []).filter(v => v.photo).map(v => ({ path: image(folder, v.photo), caption: v.name || v.label || v.caption || v.title }));
    // These short, first-person chapter summaries are intentionally separate from the full mission stories.
    const chapters = [
        { id: 'about', label: 'About Me', title: 'Beyond the Photograph', kicker: 'Where my story began', photos: [{ path: 'about-me.jpg', caption: 'A little piece of my childhood.' }], intro: 'I am straightforward and joyful. Although I may seem unapproachable at first, I care about other people’s feelings and enjoy meaningful conversations.', details: [['The basics', '20 years old · May 2, 2006. BS Information Technology student.'], ['My strength', 'I stand up for myself and know my worth.'], ['Still growing', 'I am learning to manage my overthinking and protect my inner peace.'], ['Little joys', 'Flowers, time alone, and staying true to myself.']], quote: 'Every suffering has a reason.' },
        { id: 'family', label: 'My Family', title: 'Our Little World', kicker: 'The people I call home', photos: [{ path: image('family', f?.familyPhoto), caption: 'My favorite people, my forever home.' }], intro: 'My family is full of laughter, stories, and honest conversations. I treasure the way we can share our feelings and be ourselves with one another.', details: [['My parents', 'My mother Eva encourages me, and my stepfather Argie treats us as his own.'], ['My siblings', 'Chester, Caeden, Argaea, Argeus and Argus each hold a special place in my heart.'], ['Back to Bohol', 'Revisiting our former home brought us closer and reminded me of the life we shared.']], quote: 'Home is the people I love.' },
        { id: 'suitor', label: 'My Suitor and I', title: 'Little Pieces of Us', kicker: 'A story still unfolding', photos: chapterPhotos('love-story', l?.scrapbook), intro: 'My suitor Dyjay and I first connected through an unexpected message on Threads. What began as a conversation slowly became something meaningful.', details: [['Beyond first impressions', 'He seemed unapproachable at first, but I discovered how loving and understanding he is.'], ['The courtship', 'In the first week of November, he sang to me and asked if he could court me.'], ['The little things', 'He remembers small details, reassures me, wakes me up and supports my studies.']], quote: 'Our story is still being written.' },
        { id: 'travel', label: 'Places I’ve Been', title: 'The Roads I Took', kicker: 'Miles of memories', photos: chapterPhotos('places', t?.destinations), intro: 'Travel brings me peace, freedom and happiness, especially when I can share those moments with people I love.', details: [['Bohol · May 2026', 'Returning with my family reminded me of how I had grown and where our bond began.'], ['Anjo World · February 2025', 'With my cousins, I faced my fear of heights and made joyful memories.'], ['Cordova · April 2025', 'A beach trip with friends became a day of laughter and honest conversations.']], quote: 'It is not just where I go, but who I share it with.' },
        { id: 'education', label: 'Education', title: 'A Stairway to My Dreams', kicker: 'The chapters that shaped me', photos: chapterPhotos('education', e?.chapters), intro: 'Each school has taught me something different, from building friendships to finding the courage to believe in myself.', details: [['Elementary · 2010–2018', 'Tabunoc Elementary School — childhood friendships and simple joys.'], ['Junior High · 2018–2022', 'St. Scholastica’s Academy — resilience and self-worth.'], ['Senior High · 2022–2024', 'Santa Monica Institute and ACT Bulacao — STEM, courage and growth.'], ['College · 2024–Present', 'Asian College of Technology — pursuing BS Information Technology and building my future.']], quote: 'Still learning. Still growing. Still becoming.' },
        { id: 'hobbies', label: 'Hobbies and Favorites', title: 'The Cabinet of Little Joys', kicker: 'Happiness in the ordinary', photos: [], intro: 'My favorite things are the simple comforts that help me recharge, express myself and enjoy life at my own pace.', details: [['Cozy days', 'Sleeping, bed rotting, cooking and window shopping.'], ['Comfort food', 'Shawarma and ice cream.'], ['My soundtrack', 'Palagi — TJ Monterde.'], ['Entertainment', 'Marvel movies, The Glory and Mobile Legends.'], ['My aesthetic', 'Black and white, tulips and roses, smoky and baddie makeup, and baddie clothing.']], quote: 'Happiness lives in the little things.' },
        { id: 'future', label: 'Dreams and Future Plans', title: 'The Museum of My Future', kicker: 'Memories I have yet to make', photos: chapterPhotos('future', d?.dreams), intro: 'I dream of a successful life where I can travel freely, enjoy the world and share that happiness with the people I love.', details: [['My dream career', 'Although I study IT, becoming a civil engineer is still a dream I carry.'], ['Explore the world', 'I hope to experience Japan and Canada and travel without constantly worrying about the budget.'], ['For my family', 'I want to give my siblings the life they deserve and share my success with my loved ones.'], ['My future self', 'I promise to keep going through challenges and enjoy the journey.']], quote: 'One day, these will no longer be just dreams.' }
    ];
    let current = 0, ready = false, turn = null;
    const pad = n => String(n).padStart(2, '0');
    function makePage(side, number, content) {
        const sheet = node('article', `prof-paper prof-${side}`);
        const inner = node('div', 'prof-paper-inner'); inner.append(...content);
        sheet.append(inner, node('span', 'prof-folio', pad(number)));
        return sheet;
    }
    function heading(kicker, title) {
        return [node('small', 'prof-eyebrow', kicker), node('h2', 'prof-paper-title', title)];
    }
    function figure(p) {
        const fig = node('figure', 'prof-photo');
        const img = node('img'); img.alt = p.caption || 'A personal memory';
        img.src = imageRoot + p.path.split('/').map(encodeURIComponent).join('/');
        img.addEventListener('error', () => { fig.classList.add('prof-photo-missing'); img.hidden = true; $('profileError').hidden = false; }, { once: true });
        fig.append(img, node('figcaption', '', p.caption)); return fig;
    }
    function spread(i) {
        if (i === 0) {
            const toc = node('nav', 'prof-toc'); toc.setAttribute('aria-label', 'Table of contents');
            chapters.forEach((c, j) => {
                const b = node('button', 'prof-toc-link'); b.type = 'button'; b.dataset.spread = String(j + 1);
                const title = node('span', 'prof-toc-title'); title.append(node('strong', '', c.title), node('small', '', c.label));
                b.append(node('span', 'prof-toc-number', pad(j + 1)), title, node('span', 'prof-toc-dots'), node('span', 'prof-toc-folio', pad((j + 1) * 2 + 1))); toc.append(b);
            });
            const letter = node('div', 'prof-letter');
            letter.append(node('p', '', 'Dear Reader,'), node('p', '', 'Thank you for coming this far and taking the time to discover the little pieces of my life.'), node('p', '', 'Behind every puzzle you solved and every memory you recovered is a part of who I am. From the people I love to the dreams I carry, each chapter holds something meaningful to me.'), node('p', '', 'I hope that through this journey, you’ve gotten to know me beyond first impressions.'), node('p', '', 'Thank you for being part of my story, even for a little while.'), node('p', 'prof-signature', 'With love,\nChretienne'));
            return [makePage('left', 1, [...heading('THE PERSONAL COLLECTION', 'Table of Contents'), node('p', 'prof-subtitle', 'Chretienne Beatrice A. Neri'), toc]), makePage('right', 2, [...heading('A LITTLE NOTE FROM ME', 'Before you turn the page…'), letter])];
        }
        const c = chapters[i - 1];
        const gallery = node('div', `prof-gallery count-${c.photos.length}`);
        // Only these chapters use portrait frames, including on the turning sheet.
        if (['about', 'travel', 'education', 'future'].includes(c.id)) {
            gallery.classList.add('prof-gallery-portrait');
        }
        for (const p of c.photos.filter(p => p.path)) gallery.append(figure(p));
        if (!c.photos.length) {
            const keepsakes = node('div', 'prof-keepsakes');
            [['☾', 'Cozy days'], ['♬', 'Music'], ['♡', 'Little joys'], ['✿', 'Flowers'], ['◇', 'Personal style']].forEach(([symbol, label]) => { const item = node('div', 'prof-keepsake'); item.append(node('span', '', symbol), node('small', '', label)); keepsakes.append(item); }); gallery.append(keepsakes);
        }
        const list = node('dl', 'prof-summary');
        for (const [label, text] of c.details) { const group = node('div', 'prof-summary-row'); group.append(node('dt', '', label), node('dd', '', text)); list.append(group); }
        const link = node('a', 'prof-original', 'Revisit original memory ↗'); link.href = root.dataset[c.id];
        return [makePage('left', i * 2 + 1, [...heading(`CHAPTER ${pad(i)} / ${c.label}`, c.title), node('p', 'prof-subtitle', c.kicker), gallery]), makePage('right', i * 2 + 2, [...heading('A PIECE OF MY STORY', c.label), node('p', 'prof-intro', c.intro), list, node('blockquote', 'prof-quote', c.quote), link])];
    }
    function controls() {
        prev.disabled = Boolean(turn) || current === 0; next.disabled = Boolean(turn) || current === chapters.length;
        contents.disabled = Boolean(turn) || current === 0;
        $('profPage').textContent = `Pages ${pad(current * 2 + 1)}–${pad(current * 2 + 2)} / 16`;
        root.setAttribute('aria-busy', String(Boolean(turn)));
    }
    function show(i) { pages.replaceChildren(...spread(i)); current = i; controls(); }
    function finishTurn() {
        if (!turn) return;
        const target = turn.target; clearTimeout(turn.timer); turn.sheet.remove(); turn = null;
        pages.removeAttribute('inert'); show(target);
    }
    function choose(i) {
        if (!ready || !game.hasEscaped() || turn || i < 0 || i > chapters.length || i === current) return;
        if (reducedMotion.matches || narrow.matches) { show(i); return; }
        const forward = i > current, old = [...pages.children], incoming = spread(i);
        const sheet = node('div', `prof-turn ${forward ? 'forward' : 'backward'}`); sheet.setAttribute('aria-hidden', 'true'); sheet.setAttribute('inert', '');
        const front = (forward ? old[1] : old[0]).cloneNode(true), back = (forward ? incoming[0] : incoming[1]).cloneNode(true);
        front.classList.add('prof-turn-face', 'front'); back.classList.add('prof-turn-face', 'back');
        sheet.append(front, back);
        // Reveal the stationary target page underneath the moving sheet.
        if (forward) old[1].replaceWith(incoming[1]); else old[0].replaceWith(incoming[0]);
        pages.setAttribute('inert', ''); root.append(sheet); turn = { target: i, sheet, timer: null }; controls();
        sheet.addEventListener('transitionend', ev => { if (ev.target === sheet && ev.propertyName === 'transform') finishTurn(); });
        turn.timer = setTimeout(finishTurn, 1050);
        requestAnimationFrame(() => requestAnimationFrame(() => { if (turn?.sheet === sheet) sheet.classList.add('is-turned'); }));
    }
    function updateStats() {
        const stats = game.getCompletionStatistics(); $('profMemoryCount').textContent = `${stats.completedMissions}/${stats.totalMissions}`;
        $('profComponentCount').textContent = `${stats.collectedComponents}/${stats.totalMissions}`;
        $('profPlayTime').textContent = game.formatPlayingTime(stats.playingTimeMs); $('profTimeNote').hidden = !stats.partialTime;
    }
    function refresh() {
        const allowed = game?.hasEscaped() === true; $('profileLocked').hidden = allowed; $('profileContent').hidden = !allowed;
        if (allowed) { if (!ready) { ready = true; show(0); } updateStats(); }
        else { if (turn) { clearTimeout(turn.timer); turn.sheet.remove(); turn = null; } pages.removeAttribute('inert'); pages.replaceChildren(); ready = false; }
    }
    pages.addEventListener('click', ev => { const b = ev.target.closest('[data-spread]'); if (b) choose(Number(b.dataset.spread)); });
    prev.addEventListener('click', () => choose(current - 1)); next.addEventListener('click', () => choose(current + 1)); contents.addEventListener('click', () => choose(0));
    document.addEventListener('keydown', ev => { if (!ready || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.target.closest('input,textarea,select,[contenteditable]')) return; if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); choose(current + (ev.key === 'ArrowRight' ? 1 : -1)); } });
    narrow.addEventListener('change', finishTurn); reducedMotion.addEventListener('change', finishTurn);
    refresh(); window.addEventListener('room01:progressChanged', refresh); window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', ev => { if (ev.key === 'room01_progress' || ev.key === null) location.reload(); });
})();
