export function year(iso) {
  return Number(iso.slice(0, 4));
}

export function quarter(iso) {
  const month = Number(iso.slice(5, 7));
  return 'Q' + Math.ceil(month / 3);
}

export function activityMatches(activity, state) {
  if (state.year !== 'all' && year(activity.date) !== state.year) return false;
  if (state.quarter !== 'all' && quarter(activity.date) !== state.quarter) return false;
  if (state.category !== 'all' && activity.category !== state.category) return false;
  return true;
}

export const CATEGORIES = ['Public Speaking', 'Education', 'University Partnership'];

export function score(person, state) {
  const activities = person.activities.filter(a => activityMatches(a, state));
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, 0]));
  let total = 0;
  for (const a of activities) {
    total += a.points;
    counts[a.category] += 1;
  }
  return { total, counts, activities };
}

export function rankedPeople(people, state) {
  const scored = [];
  for (const p of people) {
    const s = score(p, state);
    if (s.total > 0) {
      scored.push({ ...p, total: s.total, counts: s.counts, activities: s.activities });
    }
  }
  scored.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  scored.forEach((p, i) => { p.rank = i + 1; });
  return scored;
}

export function applySearch(ranked, query) {
  const q = (query ?? '').trim().toLowerCase();
  if (!q) return ranked;
  return ranked.filter(p =>
    p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q)
  );
}

export const ICONS = {
  star: `<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7L10 1.5z"/></svg>`,
  podium: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v6"/><circle cx="12" cy="11" r="2"/><path d="M5 21h14"/><path d="M8 21v-5h8v5"/><path d="M3 21l3-7"/><path d="M21 21l-3-7"/></svg>`,
  cap: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-4 10 4-10 4-10-4z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v5"/></svg>`,
  partnership: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-2.5 2.5-4 5-4s5 1.5 5 4"/><path d="M11 20c0-2.5 2.5-4 5-4s5 1.5 5 4"/></svg>`,
  chevron: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>`,
};

export const CATEGORY_ICONS = {
  'Public Speaking': ICONS.podium,
  'Education': ICONS.cap,
  'University Partnership': ICONS.partnership,
};

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));
}

export function renderPodium(top3) {
  // Visual order: rank 2 left, rank 1 center, rank 3 right.
  const slots = [top3[1], top3[0], top3[2]];
  const klass = ['podium__col--second', 'podium__col--first', 'podium__col--third'];
  const numKlass = ['2', '1', '3'];
  const badgeKlass = ['silver', 'gold', 'bronze'];

  return slots.map((person, i) => {
    if (!person) {
      // Missing slot: keep layout stable with an empty placeholder.
      return `<div class="podium__col ${klass[i]}"></div>`;
    }
    const isFirst = numKlass[i] === '1';
    const pillClass = isFirst ? 'podium__pill--gold' : 'podium__pill--default';
    return `
      <div class="podium__col ${klass[i]}">
        <div class="podium__avatar-wrap">
          <img class="podium__avatar" src="./${escapeHTML(person.avatar)}" alt="" />
          <span class="podium__badge podium__badge--${badgeKlass[i]}">${numKlass[i]}</span>
        </div>
        <h3 class="podium__name">${escapeHTML(person.name)}</h3>
        <p class="podium__meta">${escapeHTML(person.role)} (${escapeHTML(person.code)})</p>
        <span class="podium__pill ${pillClass}">
          <span class="podium__star">${ICONS.star}</span>
          ${person.total}
        </span>
        <div class="podium__block">
          <span class="podium__block-num">${numKlass[i]}</span>
        </div>
      </div>
    `;
  }).join('');
}

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}-${MONTHS_SHORT[Number(m) - 1]}-${y}`;
}

export function renderActivities(activities) {
  if (!activities || activities.length === 0) {
    return `<p class="empty">No activities for the current filter.</p>`;
  }
  const rows = activities.map(a => `
    <tr>
      <td>[${escapeHTML(a.prefix)}] ${escapeHTML(a.title)}</td>
      <td><span class="chip">${escapeHTML(a.category)}</span></td>
      <td>${escapeHTML(formatDate(a.date))}</td>
      <td><span class="points">+${a.points}</span></td>
    </tr>
  `).join('');
  return `
    <table class="activities">
      <thead>
        <tr>
          <th>ACTIVITY</th>
          <th>CATEGORY</th>
          <th>DATE</th>
          <th>POINTS</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function renderRow(person, isOpen) {
  const cats = CATEGORIES
    .filter(c => (person.counts?.[c] ?? 0) > 0)
    .map(c => `
      <div class="row__cat" title="${escapeHTML(c)}">
        ${CATEGORY_ICONS[c]}
        <span class="row__cat-count">${person.counts[c]}</span>
      </div>
    `).join('');

  return `
    <article class="row${isOpen ? ' is-open' : ''}" data-id="${escapeHTML(person.id)}">
      <div class="row__main">
        <span class="row__rank">${person.rank}</span>
        <img class="row__avatar" loading="lazy" src="./${escapeHTML(person.avatar)}" alt="" />
        <div class="row__text">
          <span class="row__name">${escapeHTML(person.name)}</span>
          <span class="row__meta">${escapeHTML(person.role)} (${escapeHTML(person.code)})</span>
        </div>
        <div class="row__cats">${cats}</div>
        <div class="row__total">
          <span class="row__total-label">TOTAL</span>
          <span class="row__total-value">${ICONS.star}${person.total}</span>
        </div>
        <button class="row__chevron" type="button" aria-label="Toggle activity details" aria-expanded="${isOpen ? 'true' : 'false'}" data-toggle="${escapeHTML(person.id)}">
          ${ICONS.chevron}
        </button>
      </div>
      <div class="row__expanded">
        <p class="expanded-label">RECENT ACTIVITY</p>
        ${renderActivities(person.activities)}
      </div>
    </article>
  `;
}

// ==== DOM glue (browser only) ====
if (typeof document !== 'undefined') {
  const state = {
    year: 'all',
    quarter: 'all',
    category: 'all',
    query: '',
  };

  // Single-open accordion: only one row may be expanded at a time.
  let expandedId = null;

  let people = [];
  let dom = null;

  function debounce(fn, ms) {
    let t = null;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  function render() {
    const ranked = rankedPeople(people, state);
    const visible = applySearch(ranked, state.query);

    dom.podium.innerHTML = renderPodium(ranked.slice(0, 3));

    if (visible.length === 0) {
      dom.rows.innerHTML = '';
      dom.empty.classList.remove('hidden');
    } else {
      dom.rows.innerHTML = visible.map(p => renderRow(p, expandedId === p.id)).join('');
      dom.empty.classList.add('hidden');
    }
  }

  async function init() {
    dom = {
      podium: document.getElementById('podium'),
      rows:   document.getElementById('rows'),
      empty:  document.getElementById('empty'),
      year:   document.getElementById('filter-year'),
      quarter:document.getElementById('filter-quarter'),
      category:document.getElementById('filter-category'),
      search: document.getElementById('filter-search'),
    };

    try {
      const res = await fetch('./data.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      people = await res.json();
    } catch (err) {
      dom.rows.innerHTML = `<p class="empty">Failed to load data: ${escapeHTML(err.message)}</p>`;
      return;
    }

    dom.year.addEventListener('change', () => {
      state.year = dom.year.value === 'all' ? 'all' : Number(dom.year.value);
      render();
    });
    dom.quarter.addEventListener('change', () => { state.quarter = dom.quarter.value; render(); });
    dom.category.addEventListener('change', () => { state.category = dom.category.value; render(); });

    dom.search.addEventListener('input', debounce(() => {
      state.query = dom.search.value;
      render();
    }, 150));

    dom.rows.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-toggle]');
      if (!btn) return;
      const id = Number(btn.dataset.toggle);
      const willOpen = expandedId !== id;

      // Close any currently-open row first.
      if (expandedId !== null) {
        const oldRow = dom.rows.querySelector(`.row.is-open`);
        if (oldRow) {
          oldRow.classList.remove('is-open');
          const oldBtn = oldRow.querySelector('[data-toggle]');
          if (oldBtn) oldBtn.setAttribute('aria-expanded', 'false');
        }
        expandedId = null;
      }

      // Open the clicked row, unless the user clicked the row that was already open.
      if (willOpen) {
        expandedId = id;
        btn.closest('.row').classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });

    render();
  }

  init();
}
