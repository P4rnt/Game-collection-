// PLAYFORGE — a focused, category-first game library.
const GAMES = [
  {
    id: 'starfang', title: 'STARFANG', category: 'space-shooter', categoryLabel: 'SPACE SHOOTER',
    path: 'games/space-shooter/starfang/index.html', genre: 'ARCADE SHOOTER',
    description: 'Lock in, launch out. Take on enemy waves, claim your power-ups and see how long you can hold the line.',
    players: '1 PLAYER', session: '5–10 MIN', status: 'READY TO PLAY'
  }
];
const CATEGORY_LABELS = {all:'All games','space-shooter':'Space shooter',arcade:'Arcade',puzzle:'Puzzle',action:'Action'};
const grid = document.querySelector('#gamesGrid');
const search = document.querySelector('#search');
const noResult = document.querySelector('#noResult');
const total = document.querySelector('#totalGames');
const tabs = document.querySelector('#categoryTabs');
let activeCategory = 'all';

function renderGames(){
  const query = search.value.trim().toLowerCase();
  const visible = GAMES.filter(game => {
    const categoryMatch = activeCategory === 'all' || game.category === activeCategory;
    const searchMatch = !query || `${game.title} ${game.genre} ${game.description} ${game.categoryLabel}`.toLowerCase().includes(query);
    return categoryMatch && searchMatch;
  });
  total.textContent = String(visible.length).padStart(2,'0');
  grid.hidden = visible.length === 0;
  noResult.hidden = visible.length !== 0;
  grid.innerHTML = visible.map((game,index) => `
    <article class="game-card" style="animation-delay:${index*80}ms">
      <a class="game-cover" href="${game.path}" aria-label="Play ${game.title}">
        <div class="cover-sky"></div><div class="cover-stars"></div><div class="cover-planet"></div><div class="cover-horizon"></div>
        <span class="cover-beam"></span><span class="cover-ship">▲</span>
        <span class="cover-label">${game.status}</span><span class="cover-index">PF / 001</span>
        <span class="cover-bottom"><span>${game.genre}</span><span>✦ &nbsp; ORIGINAL GAME</span></span>
      </a>
      <div class="game-info"><div class="game-title-row"><h3>${game.title}</h3><span class="game-type">${game.categoryLabel}</span></div>
        <p>${game.description}</p>
        <div class="game-meta"><span>${game.players}</span><i class="meta-dot"></i><span>${game.session} SESSION</span><i class="meta-dot"></i><span>FREE</span></div>
        <a class="play-link" href="${game.path}">Enter the game <span>↗</span></a>
      </div>
    </article>`).join('');
}
tabs.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeCategory = button.dataset.category;
  tabs.querySelectorAll('.filter-chip').forEach(chip => {
    const active = chip === button;
    chip.classList.toggle('selected', active);
    chip.setAttribute('aria-pressed', String(active));
  });
  renderGames();
});
search.addEventListener('input', renderGames);
document.addEventListener('keydown',event=>{
  if(event.key==='/' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){
    event.preventDefault(); search.focus();
  }
  if(event.key==='Escape' && document.activeElement===search){search.value='';search.blur();renderGames();}
});
document.querySelectorAll('[data-jump-category]').forEach(link=>link.addEventListener('click',()=>{
  const category=link.dataset.jumpCategory;
  const button=tabs.querySelector(`[data-category="${category}"]`);
  if(button) button.click();
}));
const menuToggle=document.querySelector('#menuToggle'), mainNav=document.querySelector('#mainNav');
menuToggle.addEventListener('click',()=>{
  const open=mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded',String(open));
  menuToggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
});
mainNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
  mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');
}));
// Subtle pointer parallax on the portal; fully omitted for touch / reduced-motion users.
const portal=document.querySelector('#portal');
if(portal && matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
  const hero=document.querySelector('.hero');
  hero.addEventListener('pointermove',event=>{
    const box=hero.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width-.5;
    const y=(event.clientY-box.top)/box.height-.5;
    portal.style.transform=`rotateY(${x*9}deg) rotateX(${-y*7}deg)`;
  });
  hero.addEventListener('pointerleave',()=>portal.style.transform='');
}
renderGames();
