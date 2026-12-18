// STARFANG v2.0 — Retro Pixel Space Shooter (Improved)
// Canvas, delta-time, particles, power-ups, boss, touch controls, WebAudio SFX

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

// DOM
const scoreEl = document.getElementById('score');
const highEl = document.getElementById('high');
const livesEl = document.getElementById('lives');
const waveEl = document.getElementById('wave');
const startScreen = document.getElementById('startScreen');
const pauseScreen = document.getElementById('pauseScreen');
const overScreen = document.getElementById('overScreen');
const touchControls = document.getElementById('touchControls');

// State
let state = 'menu'; // menu | playing | paused | over
let score = 0, lives = 3, wave = 1;
let high = +(localStorage.getItem('starfang_high') || 0);
let shake = 0, flash = 0;
let lastTime = 0, spawnTimer = 0, waveTimer = 0;
let soundOn = true;

const player = { x: W/2, y: H-80, w: 36, h: 36, speed: 340, fireCd: 0, rapid: 0, triple: 0, shield: 0, invuln: 0 };
let bullets = [], enemies = [], particles = [], powerups = [], stars = [], boss = null;
let keys = {}, touch = { active:false, dx:0, dy:0, firing:false };

// Stars background
for (let i=0;i<120;i++) stars.push({x:Math.random()*W, y:Math.random()*H, s:Math.random()*2+0.5, v:20+Math.random()*80});

// Audio (WebAudio retro beeps)
let audioCtx = null;
function beep(freq, dur, type='square', vol=0.12) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch(e){}
}
const sfx = {
  shoot: ()=>beep(880,0.08,'square',0.06),
  boom: ()=>{beep(120,0.3,'sawtooth',0.15); beep(60,0.4,'square',0.1);},
  hit: ()=>beep(200,0.15,'square',0.12),
  power: ()=>{beep(660,0.1); setTimeout(()=>beep(990,0.15),80);},
  over: ()=>{beep(300,0.3,'sawtooth'); setTimeout(()=>beep(150,0.5,'sawtooth'),250);}
};

// Input
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (state==='menu') startGame(); else if (state==='over') startGame(); }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyM') toggleSound();
});
window.addEventListener('keyup', e => keys[e.code] = false);

// Touch joystick
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const fireBtn = document.getElementById('fireBtn');
if ('ontouchstart' in window) touchControls.classList.remove('hidden');

let joyId = null;
function joyMove(e) {
  const r = joystick.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  let dx = (e.touches[0].clientX - cx) / (r.width/2);
  let dy = (e.touches[0].clientY - cy) / (r.height/2);
  const len = Math.hypot(dx,dy);
  if (len > 1) { dx/=len; dy/=len; }
  touch.dx = dx; touch.dy = dy;
  stick.style.transform = `translate(calc(-50% + ${dx*30}px), calc(-50% + ${dy*30}px))`;
}
joystick.addEventListener('touchstart', e=>{ e.preventDefault(); joyId=e.changedTouches[0].identifier; touch.active=true; joyMove(e); }, {passive:false});
joystick.addEventListener('touchmove', e=>{ e.preventDefault(); joyMove(e); }, {passive:false});
joystick.addEventListener('touchend', ()=>{ touch.dx=0; touch.dy=0; touch.active=false; stick.style.transform='translate(-50%,-50%)'; });
fireBtn.addEventListener('touchstart', e=>{ e.preventDefault(); touch.firing=true; }, {passive:false});
fireBtn.addEventListener('touchend', ()=> touch.firing=false);

// Buttons
document.getElementById('startBtn').onclick = startGame;
document.getElementById('retryBtn').onclick = startGame;
document.getElementById('resumeBtn').onclick = togglePause;
document.getElementById('pauseBtn').onclick = togglePause;
document.getElementById('soundBtn').onclick = toggleSound;

function toggleSound(){ soundOn=!soundOn; document.getElementById('soundBtn').textContent = soundOn?'🔊':'🔇'; }
function togglePause(){
  if (state==='playing'){ state='paused'; pauseScreen.classList.remove('hidden'); }
  else if (state==='paused'){ state='playing'; pauseScreen.classList.add('hidden'); }
}

function startGame(){
  score=0; lives=3; wave=1; shake=0; flash=0;
  bullets=[]; enemies=[]; particles=[]; powerups=[]; boss=null;
  player.x=W/2; player.y=H-80; player.rapid=0; player.triple=0; player.shield=0; player.invuln=0; player.fireCd=0;
  spawnTimer=0; waveTimer=0;
  state='playing';
  startScreen.classList.add('hidden');
  overScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  updateHUD();
  beep(660,0.12); setTimeout(()=>beep(880,0.12),120);
}

function updateHUD(){
  scoreEl.textContent = score;
  highEl.textContent = high;
  livesEl.textContent = '❤️'.repeat(Math.max(0,lives)) || '💀';
  waveEl.textContent = wave;
}

// Enemy types
const ENEMY_TYPES = {
  drone:   { hp:1, speed:90,  size:28, score:50,  color:'#ff2a6d', shape:'diamond' },
  speeder: { hp:1, speed:200, size:22, score:80,  color:'#ffcc00', shape:'arrow' },
  tank:    { hp:5, speed:50,  size:44, score:150, color:'#b537f2', shape:'square' },
  gunner:  { hp:3, speed:70,  size:32, score:120, color:'#00ccff', shape:'circle', shoots:true }
};

function spawnEnemy(){
  const keysT = Object.keys(ENEMY_TYPES);
  // Wave 1: only drones; later waves unlock more
  let pool = ['drone'];
  if (wave>=2) pool.push('speeder');
  if (wave>=3) pool.push('gunner');
  if (wave>=4) pool.push('tank');
  const type = pool[Math.floor(Math.random()*pool.length)];
  const t = ENEMY_TYPES[type];
  enemies.push({
    type, x: 40+Math.random()*(W-80), y: -40,
    hp: t.hp, maxHp: t.hp, speed: t.speed*(0.8+Math.random()*0.4),
    size: t.size, score: t.score, color: t.color, shape: t.shape,
    shootCd: 1+Math.random()*2, t: Math.random()*Math.PI*2
  });
}

function spawnBoss(){
  boss = { x:W/2, y:-60, hp:30+wave*5, maxHp:30+wave*5, size:90, speed:40, shootCd:0.8, t:0 };
  beep(150,0.4,'sawtooth',0.15);
}

function spawnPowerup(x,y){
  const types = ['rapid','triple','shield','life'];
  const type = types[Math.floor(Math.random()*types.length)];
  powerups.push({x,y,type,t:0});
}

function explode(x,y,color,n=14){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, s=40+Math.random()*160;
    particles.push({x,y,vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:0.4+Math.random()*0.5, max:0.9, color, size:2+Math.random()*3});
  }
}

function shoot(){
  const baseCd = player.rapid>0 ? 0.12 : 0.22;
  if (player.fireCd>0) return;
  player.fireCd = baseCd;
  if (player.triple>0){
    bullets.push({x:player.x, y:player.y-20, vx:0, vy:-520});
    bullets.push({x:player.x-14, y:player.y-10, vx:-120, vy:-500});
    bullets.push({x:player.x+14, y:player.y-10, vx:120, vy:-500});
  } else {
    bullets.push({x:player.x, y:player.y-20, vx:0, vy:-520});
  }
  sfx.shoot();
}

function damagePlayer(){
  if (player.invuln>0) return;
  if (player.shield>0){ player.shield=0; player.invuln=1.2; explode(player.x,player.y,'#00ccff',10); sfx.hit(); return; }
  lives--; player.invuln=1.5; shake=12; flash=0.3; sfx.hit();
  explode(player.x,player.y,'#ff2a6d',20);
  updateHUD();
  if (lives<=0) gameOver();
}

function gameOver(){
  state='over'; sfx.over();
  const isNew = score>high;
  if (isNew){ high=score; localStorage.setItem('starfang_high', high); }
  document.getElementById('finalScore').textContent = score;
  document.getElementById('finalWave').textContent = wave;
  document.getElementById('newHigh').classList.toggle('hidden', !isNew);
  overScreen.classList.remove('hidden');
  updateHUD();
}

// Update
function update(dt){
  // stars always
  stars.forEach(s=>{ s.y+=s.v*dt; if(s.y>H){s.y=-2; s.x=Math.random()*W;} });
  if (state!=='playing') return;

  // timers
  player.fireCd-=dt; player.invuln-=dt;
  if (player.rapid>0) player.rapid-=dt;
  if (player.triple>0) player.triple-=dt;
  if (player.shield>0) player.shield-=dt;
  if (shake>0) shake=Math.max(0,shake-dt*30);
  if (flash>0) flash-=dt;

  // movement
  let mx=0,my=0;
  if (keys['ArrowLeft']||keys['KeyA']) mx-=1;
  if (keys['ArrowRight']||keys['KeyD']) mx+=1;
  if (keys['ArrowUp']||keys['KeyW']) my-=1;
  if (keys['ArrowDown']||keys['KeyS']) my+=1;
  if (touch.active){ mx=touch.dx; my=touch.dy; }
  const len=Math.hypot(mx,my)||1;
  player.x += (mx/len)*player.speed*dt;
  player.y += (my/len)*player.speed*dt;
  player.x=Math.max(20,Math.min(W-20,player.x));
  player.y=Math.max(20,Math.min(H-20,player.y));

  if (keys['Space']||touch.firing) shoot();

  // spawn
  spawnTimer-=dt;
  const spawnRate = Math.max(0.35, 1.1 - wave*0.08);
  if (spawnTimer<=0){ spawnEnemy(); spawnTimer=spawnRate*(0.6+Math.random()*0.8); }

  // wave progression: every 20s next wave; boss every 5 waves
  waveTimer+=dt;
  if (waveTimer>20){
    waveTimer=0; wave++;
    if (wave%5===0) spawnBoss();
    updateHUD();
  }

  // bullets
  bullets = bullets.filter(b=>{ b.x+=b.vx*dt; b.y+=b.vy*dt; return b.y>-20; });

  // enemies
  enemies.forEach(e=>{
    e.t+=dt*3;
    e.y+=e.speed*dt;
    e.x+=Math.sin(e.t)*30*dt;
    if (e.type==='gunner'){
      e.shootCd-=dt;
      if (e.shootCd<=0 && e.y>0 && e.y<H/2){ bullets.push({x:e.x,y:e.y+16,vx:0,vy:220,enemy:true}); e.shootCd=1.8; }
    }
    // hit player
    if (Math.abs(e.x-player.x)<(e.size/2+16) && Math.abs(e.y-player.y)<(e.size/2+16)){
      e.hp=0; damagePlayer();
    }
  });
  enemies = enemies.filter(e=>e.y<H+40 && e.hp>0);

  // boss
  if (boss){
    boss.t+=dt;
    if (boss.y<100) boss.y+=boss.speed*dt;
    else boss.x = W/2 + Math.sin(boss.t*0.8)*180;
    boss.shootCd-=dt;
    if (boss.shootCd<=0){
      bullets.push({x:boss.x-30,y:boss.y+30,vx:-60,vy:200,enemy:true});
      bullets.push({x:boss.x+30,y:boss.y+30,vx:60,vy:200,enemy:true});
      bullets.push({x:boss.x,y:boss.y+40,vx:0,vy:240,enemy:true});
      boss.shootCd=0.9;
    }
    if (Math.abs(boss.x-player.x)<60 && Math.abs(boss.y-player.y)<60) damagePlayer();
  }

  // bullet collisions
  bullets.forEach(b=>{
    if (b.enemy){
      if (Math.abs(b.x-player.x)<16 && Math.abs(b.y-player.y)<16){ b.y=-999; damagePlayer(); }
      return;
    }
    // vs enemies
    enemies.forEach(e=>{
      if (e.hp>0 && Math.abs(b.x-e.x)<e.size/2+4 && Math.abs(b.y-e.y)<e.size/2+4){
        b.y=-999; e.hp--; explode(b.x,b.y,e.color,4);
        if (e.hp<=0){ score+=e.score; explode(e.x,e.y,e.color,16); sfx.boom(); if(Math.random()<0.12) spawnPowerup(e.x,e.y); updateHUD(); }
      }
    });
    // vs boss
    if (boss && Math.abs(b.x-boss.x)<50 && Math.abs(b.y-boss.y)<50){
      b.y=-999; boss.hp--; explode(b.x,b.y,'#ffcc00',3);
      if (boss.hp<=0){ score+=1000; explode(boss.x,boss.y,'#ffcc00',40); shake=16; sfx.boom(); spawnPowerup(boss.x,boss.y); boss=null; updateHUD(); }
    }
  });
  bullets = bullets.filter(b=>b.y>-50);

  // powerups
  powerups.forEach(p=>{
    p.t+=dt; p.y+=80*dt;
    if (Math.abs(p.x-player.x)<28 && Math.abs(p.y-player.y)<28){
      p.y=9999;
      if (p.type==='rapid') player.rapid=8;
      if (p.type==='triple') player.triple=10;
      if (p.type==='shield') player.shield=10;
      if (p.type==='life'){ lives=Math.min(5,lives+1); }
      score+=25; sfx.power(); updateHUD();
    }
  });
  powerups = powerups.filter(p=>p.y<H+30);

  // particles
  particles.forEach(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt; });
  particles = particles.filter(p=>p.life>0);
}

// Draw helpers
function drawPlayer(){
  if (player.invuln>0 && Math.floor(player.invuln*10)%2===0) return; // blink
  ctx.save(); ctx.translate(player.x,player.y);
  // ship (pixel style)
  ctx.fillStyle='#00ffcc';
  ctx.fillRect(-4,-18,8,20); // body
  ctx.fillRect(-14,2,28,8);  // wings
  ctx.fillStyle='#00ccff';
  ctx.fillRect(-18,6,6,10); ctx.fillRect(12,6,6,10);
  ctx.fillStyle='#fff';
  ctx.fillRect(-3,-14,6,8); // cockpit
  ctx.fillStyle='#ffcc00';
  ctx.fillRect(-2,2,4,6);
  // flame
  ctx.fillStyle = Math.random()>0.5 ? '#ff8800' : '#ffcc00';
  ctx.fillRect(-3,10,6,6+Math.random()*6);
  ctx.restore();
  if (player.shield>0){
    ctx.strokeStyle='rgba(0,204,255,.7)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(player.x,player.y,26,0,Math.PI*2); ctx.stroke();
  }
}

function drawEnemy(e){
  ctx.save(); ctx.translate(e.x,e.y);
  ctx.fillStyle=e.color;
  const s=e.size;
  if (e.shape==='diamond'){ ctx.rotate(Math.PI/4); ctx.fillRect(-s/2,-s/2,s,s); }
  else if (e.shape==='arrow'){ ctx.beginPath(); ctx.moveTo(0,s/2); ctx.lineTo(-s/2,-s/2); ctx.lineTo(s/2,-s/2); ctx.closePath(); ctx.fill(); }
  else if (e.shape==='square'){ ctx.fillRect(-s/2,-s/2,s,s); ctx.fillStyle='#000'; ctx.fillRect(-s/4,-s/4,s/2,s/2); }
  else { ctx.beginPath(); ctx.arc(0,0,s/2,0,Math.PI*2); ctx.fill(); }
  ctx.fillStyle='#fff'; ctx.fillRect(-3,-3,6,6);
  ctx.restore();
  // hp bar
  if (e.maxHp>1){
    ctx.fillStyle='#333'; ctx.fillRect(e.x-16,e.y-e.size/2-10,32,4);
    ctx.fillStyle='#ff2a6d'; ctx.fillRect(e.x-16,e.y-e.size/2-10,32*(e.hp/e.maxHp),4);
  }
}

function drawBoss(){
  if (!boss) return;
  ctx.save(); ctx.translate(boss.x,boss.y);
  ctx.fillStyle='#ff2a6d'; ctx.fillRect(-45,-30,90,60);
  ctx.fillStyle='#ffcc00'; ctx.fillRect(-30,-45,60,20);
  ctx.fillStyle='#fff'; ctx.fillRect(-10,-10,20,20);
  ctx.fillStyle='#000'; ctx.fillRect(-5,-5,10,10);
  ctx.fillStyle='#b537f2'; ctx.fillRect(-55,10,15,25); ctx.fillRect(40,10,15,25);
  ctx.restore();
  // boss hp
  ctx.fillStyle='#333'; ctx.fillRect(W/2-150,12,300,12);
  ctx.fillStyle='#ff2a6d'; ctx.fillRect(W/2-150,12,300*(boss.hp/boss.maxHp),12);
  ctx.fillStyle='#fff'; ctx.font='12px monospace'; ctx.textAlign='center';
  ctx.fillText('⚠ BOSS ⚠', W/2, 36);
}

function drawPowerup(p){
  const colors={rapid:'#ffcc00',triple:'#ff2a6d',shield:'#00ccff',life:'#00ff88'};
  const labels={rapid:'R',triple:'T',shield:'S',life:'+'};
  ctx.save(); ctx.translate(p.x,p.y+Math.sin(p.t*5)*3);
  ctx.fillStyle=colors[p.type]; ctx.fillRect(-12,-12,24,24);
  ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.strokeRect(-12,-12,24,24);
  ctx.fillStyle='#000'; ctx.font='bold 14px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(labels[p.type],0,1);
  ctx.restore();
}

function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.save();
  if (shake>0) ctx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);
  // bg
  ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
  stars.forEach(s=>{ ctx.fillStyle='#fff'; ctx.globalAlpha=0.4+Math.sin(s.y*0.05)*0.3; ctx.fillRect(s.x,s.y,s.s,s.s); });
  ctx.globalAlpha=1;

  powerups.forEach(drawPowerup);
  enemies.forEach(drawEnemy);
  drawBoss();

  // bullets
  bullets.forEach(b=>{
    ctx.fillStyle=b.enemy?'#ff2a6d':'#00ffcc';
    ctx.fillRect(b.x-2,b.y-6,4,12);
  });

  drawPlayer();

  // particles
  particles.forEach(p=>{ ctx.globalAlpha=p.life/p.max; ctx.fillStyle=p.color; ctx.fillRect(p.x,p.y,p.size,p.size); });
  ctx.globalAlpha=1;

  ctx.restore();

  if (flash>0){ ctx.fillStyle=`rgba(255,0,60,${flash})`; ctx.fillRect(0,0,W,H); }
  if (state==='menu'){
    ctx.fillStyle='rgba(0,0,0,.4)'; ctx.fillRect(0,0,W,H);
  }
}

function loop(ts){
  const dt = Math.min(0.033, (ts-lastTime)/1000 || 0.016);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
updateHUD();
requestAnimationFrame(loop);
