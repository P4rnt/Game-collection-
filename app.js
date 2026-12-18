// Game Collection — category-wise games list
const GAMES = [
  {
    id: "starfang",
    title: "Starfang",
    subtitle: "Retro Pixel Space Shooter",
    category: "space-shooter",
    categoryLabel: "🚀 Space Shooter",
    icon: "🚀",
    color: "linear-gradient(135deg,#0f0c29,#302b63,#24243e)",
    desc: "Retro pixel space shooter! Waves of enemies, 4 enemy types, boss fights, power-ups (Rapid, Triple, Shield), particles, sound effects aur mobile touch controls ke saath.",
    tags: ["Canvas", "Pixel Art", "Boss Fight", "Power-ups", "Mobile"],
    path: "games/space-shooter/starfang/index.html",
    controls: "WASD / Arrows + Space • Touch joystick on mobile • P = Pause • M = Mute"
  }
  // Future games yahan add karo:
  // { id:"...", title:"...", category:"arcade", ... }
];

const grid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('search');
const catFilter = document.getElementById('categoryFilter');
const noResult = document.getElementById('noResult');
const totalEl = document.getElementById('totalGames');

function render() {
  const q = searchInput.value.toLowerCase().trim();
  const cat = catFilter.value;
  const filtered = GAMES.filter(g => {
    const matchCat = cat === 'all' || g.category === cat;
    const matchQ = !q || (g.title + ' ' + g.subtitle + ' ' + g.desc + ' ' + g.tags.join(' ')).toLowerCase().includes(q);
    return matchCat && matchQ;
  });
  totalEl.textContent = filtered.length + (filtered.length === 1 ? ' Game' : ' Games');
  noResult.hidden = filtered.length > 0;
  grid.innerHTML = filtered.map(g => `
    <article class="card">
      <div class="card-thumb" style="background:${g.color}">
        <span>${g.icon}</span>
        <span class="cat-badge">${g.categoryLabel}</span>
      </div>
      <div class="card-body">
        <h3>${g.title}</h3>
        <p><strong>${g.subtitle}</strong><br>${g.desc}</p>
        <div class="tags">${g.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <p style="font-size:12px;color:#8a8aa3;margin-bottom:12px">🎮 ${g.controls}</p>
        <a class="play-btn" href="${g.path}">▶ Play Now</a>
      </div>
    </article>
  `).join('');
}
searchInput.addEventListener('input', render);
catFilter.addEventListener('change', render);
render();
