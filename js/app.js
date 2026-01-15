// Safe startup
try {
    // Check Data
    if (typeof PRAYER_TEXTS === 'undefined') {
        console.warn('PRAYER_TEXTS missing. Using empty defaults.');
        window.PRAYER_TEXTS = { shacharit: '', mincha: '', arvit: '' };
    }

    const MAJOR_KEYWORDS = ['ברכות השחר', 'פרשת התמיד', 'פטום הקטורת', 'הודו', 'אשרי', 'קריאת שמע', 'עמידה', 'תחנון', 'עלינו לשבח', 'תפילין'];

    // --- Core Logic ---
    window.formatPrayerText = function (rawText) {
        if (!rawText) return { html: '<p>Loading...</p>', sections: [] };
        if (rawText.length < 50) return { html: '<p class="prayer-instruction">No text found (Check data.js).</p>', sections: [] };

        const sections = [];
        let sectionIndex = 0;
        let html = '';

        const lines = rawText.split('\n');
        for (let line of lines) {
            line = line.trim().replace(/<[^>]*>/g, ''); // strip html
            if (!line) continue;

            // Header Detection
            let isHeader = false;
            if (line.length < 50 && !line.includes('.') && !line.includes(':')) {
                isHeader = true;
            }
            if (line.includes('עמידה') && line.length < 20) isHeader = true;

            if (isHeader) {
                const id = 'sec-' + sectionIndex++;
                const title = line.replace(/[\[\]]/g, '');

                // Add to Nav?
                const isMajor = MAJOR_KEYWORDS.some(k => title.includes(k) || (k === 'עמידה' && title.includes('שמונה עשרה')));
                if (isMajor) sections.push({ id, title, isMajor: true });

                html += `<h3 id="${id}" class="prayer-header">${title}</h3>`;
            } else if (line.startsWith('(') || line.includes('אומרים')) {
                html += `<div class="prayer-instruction">${line}</div>`;
            } else {
                html += `<p class="prayer-paragraph">${line}</p>`;
            }
        }
        return { html, sections };
    };

    // State
    window.appState = {
        fontSize: 1.6,
        theme: 'parchment', // 'parchment', 'light', 'dark'
        isCentered: false,
        isFullWidth: false
    };

    // Global Functions (Window)
    window.toggleTheme = function () {
        // Cycle: Parchment -> Light -> Dark -> Parchment
        const modes = ['parchment', 'light', 'dark'];
        let nextIndex = (modes.indexOf(window.appState.theme) + 1) % modes.length;
        window.appState.theme = modes[nextIndex];

        const b = document.body;
        const btn = document.getElementById('theme-btn');

        // Remove all theme classes first
        b.classList.remove('theme-parchment', 'theme-light', 'theme-dark');

        // Add new class
        b.classList.add('theme-' + window.appState.theme);

        // Update Button Icon
        if (window.appState.theme === 'parchment') {
            if (btn) btn.textContent = '📜'; // Scroll
        } else if (window.appState.theme === 'light') {
            if (btn) btn.textContent = '☀️'; // Sun
        } else {
            if (btn) btn.textContent = '🌙'; // Moon
        }
    };

    window.adjustFont = function (delta) {
        window.appState.fontSize = Math.max(1.0, window.appState.fontSize + delta);
        document.documentElement.style.setProperty('--font-size-base', window.appState.fontSize + 'rem');
    };

    window.toggleAlign = function () {
        window.appState.isCentered = !window.appState.isCentered;
        const el = document.querySelector('.prayer-content');
        const btn = document.getElementById('align-btn');
        if (el) {
            if (window.appState.isCentered) { el.classList.add('text-center'); if (btn) btn.textContent = '➡️'; }
            else { el.classList.remove('text-center'); if (btn) btn.textContent = '↔️'; }
        }
    };

    window.toggleWidth = function () {
        window.appState.isFullWidth = !window.appState.isFullWidth;
        const el = document.querySelector('.prayer-content-wrapper'); // wrapper has max-width
        const btn = document.getElementById('width-btn');
        if (el) {
            el.style.maxWidth = window.appState.isFullWidth ? '100%' : '';
            if (btn) btn.textContent = window.appState.isFullWidth ? '📄' : '↔';
        }
    };

    window.setupView = function (viewId) {
        if (viewId === 'store') { window.open('https://elit-express.square.site'); return; }

        // Hide all
        document.querySelectorAll('.view').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));

        // Show Back
        const back = document.getElementById('back-btn');
        if (back) back.classList.remove('hidden');

        // Logic
        if (['shacharit', 'mincha', 'arvit'].includes(viewId)) {
            const pv = document.getElementById('prayer-view');
            pv.classList.remove('hidden'); pv.classList.add('active');

            // Render
            const raw = PRAYER_TEXTS[viewId];
            const processed = window.formatPrayerText(raw);
            const container = document.getElementById('prayer-text');

            document.getElementById('page-title').textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);

            // Nav Bar
            let nav = '';
            const navItems = processed.sections; // .filter(s => s.isMajor) ?? logic inside formatPrayerText
            // Wait, formatPrayerText filters sections? No, it pushes to sections only if isMajor?
            // Let's check formatPrayerText above.
            // Yes: `if (isMajor) sections.push(...)`. So sections array IS curated.

            if (navItems.length > 0) {
                nav = '<div class="prayer-nav">' + navItems.map(s =>
                    `<button onclick="document.getElementById('${s.id}').scrollIntoView({behavior:'smooth',block:'center'})">${s.title}</button>`
                ).join('') + '</div>';
            }

            container.innerHTML = nav + `<div class="prayer-content">${processed.html}</div>`;

            // Reapply settings
            if (window.appState.isCentered) window.toggleAlign(); // Toggle twice to reset? No just re-add class
            if (window.appState.isCentered) document.querySelector('.prayer-content').classList.add('text-center');

            window.scrollTo(0, 0);

        } else {
            // Generic
            const el = document.getElementById(viewId + '-view');
            if (el) { el.classList.remove('hidden'); el.classList.add('active'); }
            document.getElementById('page-title').textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);
        }
    };

    window.goHome = function () {
        document.querySelectorAll('.view').forEach(el => el.classList.add('hidden'));
        document.getElementById('home-view').classList.remove('hidden');
        document.getElementById('home-view').classList.add('active');
        document.getElementById('back-btn').classList.add('hidden');
        document.getElementById('page-title').textContent = 'Siddur Edot HaMizrach';
    };

    // Init
    document.addEventListener('DOMContentLoaded', function () {
        const d = document.getElementById('current-date');
        if (d) d.textContent = new Date().toDateString();

        // Initial Theme
        document.body.classList.add('theme-parchment');
        const btn = document.getElementById('theme-btn');
        if (btn) btn.textContent = '📜';
    });

} catch (e) {
    alert('CRITICAL APP ERROR: ' + e.message);
}
