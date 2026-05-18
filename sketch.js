let p1, p2, boss;
let healthPack = null;
let trap = null; 
let gameState = "PLAY"; // PLAY, ROUND_OVER, BOSS_INTRO, BOSS_FIGHT, GAME_OVER

// 紀錄勝場
let p1Wins = 0;
let p2Wins = 0;
let winnerOfPVP = null;

// --- 錄影相關變數 ---
let canvasElement;
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvasElement = canvas.elt;
  resetGame();

  let btn = createButton('開始/停止 錄影');
  btn.position(10, 80);
  btn.mousePressed(toggleRecording);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(50);
  stroke(100);
  line(0, height - 20, width, height - 20);

  if (gameState === "PLAY") {
    updateCommonElements();
    p1.update(p2);
    p2.update(p1);
    
    p1.display();
    p2.display();
    
    checkCollisions(p1, p2);
    drawUI();

    if (p1.hp <= 0) endRound("P2");
    if (p2.hp <= 0) endRound("P1");

  } else if (gameState === "ROUND_OVER") {
    showRoundResult();
  } else if (gameState === "BOSS_INTRO") {
    showBossIntro();
  } else if (gameState === "BOSS_FIGHT") {
    updateCommonElements();
    let player = winnerOfPVP === "P1" ? p1 : p2;
    
    player.update(boss);
    boss.update(player);
    
    player.display();
    boss.display();
    
    checkCollisions(player, boss);
    drawBossUI(player);

    if (player.hp <= 0) { gameState = "GAME_OVER"; winnerOfFinal = "BOSS"; }
    if (boss.hp <= 0) { gameState = "GAME_OVER"; winnerOfFinal = "PLAYER"; }
  } else if (gameState === "GAME_OVER") {
    showGameOver();
  }
}

// --- 邏輯拆解 ---

function updateCommonElements() {
  if (random(100) < 0.5 && healthPack === null) healthPack = new HealthPack();
  if (trap === null && random(100) < 0.8) trap = new MovingTrap();

  if (trap) {
    trap.update();
    if (trap) trap.display();
  }
  if (healthPack) healthPack.display();
}

function checkCollisions(pa, pb) {
  if (healthPack) {
    if (healthPack.checkPickup(pa)) { pa.hp = min(100, pa.hp + 25); healthPack = null; }
    else if (healthPack && healthPack.checkPickup(pb)) { pb.hp = min(100, pb.hp + 25); healthPack = null; }
  }
  if (trap) {
    if (trap.checkTrigger(pa)) { pa.stun(800); trap = null; }
    else if (trap && trap.checkTrigger(pb)) { pb.stun(800); trap = null; }
  }
}

function endRound(winner) {
  if (winner === "P1") p1Wins++;
  else p2Wins++;

  if (p1Wins === 2 || p2Wins === 2) {
    winnerOfPVP = (p1Wins === 2) ? "P1" : "P2";
    gameState = "BOSS_INTRO";
  } else {
    gameState = "ROUND_OVER";
  }
}

// --- UI 畫面 ---

function drawUI() {
  // P1 UI
  drawHPBar(40, 20, p1.hp, "P1: WASD+JK", p1Wins);
  // P2 UI
  drawHPBar(width - 350, 20, p2.hp, "P2: Arrow+12", p2Wins, true);
  
  if (isRecording) { fill(255, 0, 0); ellipse(width/2, 30, 15, 15); }
}

function drawHPBar(x, y, hp, label, wins, alignRight = false) {
  fill(30); rect(x, y, 310, 55, 5);
  fill(255, 0, 0); rect(x + 5, y + 32, 300, 15);
  fill(0, 255, 0); rect(x + 5, y + 32, max(0, hp * 3), 15);
  fill(255); textSize(16); textAlign(alignRight ? RIGHT : LEFT);
  text(label, alignRight ? x + 305 : x + 5, y + 22);
  // 顯示勝場星星
  fill(255, 200, 0);
  for(let i=0; i<wins; i++) ellipse(alignRight ? (x + 290 - i*20) : (x + 15 + i*20), y + 65, 12, 12);
}

function drawBossUI(player) {
  drawHPBar(40, 20, player.hp, "PLAYER (Final Survival)", 0);
  // BOSS 血條在上方中間
  fill(30); rect(width/2 - 250, 20, 500, 40, 5);
  fill(255, 0, 0); rect(width/2 - 245, 45, 490, 10);
  fill(150, 0, 255); rect(width/2 - 245, 45, boss.hp * 0.49, 10);
  fill(255); textAlign(CENTER); text("ELITE MONSTER (BOSS)", width/2, 38);
}

function showRoundResult() {
  fill(0, 150); rect(0,0,width,height);
  fill(255); textAlign(CENTER); textSize(40);
  text("本局結束！按下 'N' 進入下一局", width/2, height/2);
  if (keyIsDown(78)) { // 'N'
    resetPositions();
    gameState = "PLAY";
  }
}

function showBossIntro() {
  fill(0); rect(0,0,width,height);
  fill(255, 0, 0); textAlign(CENTER); textSize(50);
  text("挑戰者: " + winnerOfPVP + " 獲得最終勝利！", width/2, height/2 - 50);
  fill(255); textSize(30);
  text("但是... 真正的威脅正在靠近...", width/2, height/2 + 20);
  text("按下 'B' 面對終極怪物", width/2, height/2 + 80);
  if (keyIsDown(66)) { // 'B'
    startBossFight();
  }
}

function showGameOver() {
  fill(0, 200); rect(0,0,width,height);
  fill(255); textAlign(CENTER); textSize(60);
  let msg = (winnerOfFinal === "PLAYER") ? "恭喜你擊敗了怪物！真正的傳奇！" : "你被怪物吞噬了...";
  text(msg, width/2, height/2);
  textSize(20); text("按下 'R' 鍵重新開始整個遊戲", width/2, height/2 + 70);
  if (keyIsDown(82)) resetGame();
}

// --- 遊戲初始化 ---

function resetGame() {
  p1Wins = 0; p2Wins = 0;
  p1 = new Player(150, height - 100, color(50, 150, 255), {
    up: 87, down: 83, left: 65, right: 68, atk: 74, def: 75 
  });
  p2 = new Player(width - 200, height - 100, color(255, 80, 80), {
    up: UP_ARROW, down: DOWN_ARROW, left: LEFT_ARROW, right: RIGHT_ARROW, 
    atk: 97, def: 98
  });
  healthPack = null; trap = null; gameState = "PLAY";
}

function resetPositions() {
  p1.hp = 100; p2.hp = 100;
  p1.x = 150; p1.y = height - 100;
  p2.x = width - 200; p2.y = height - 100;
  healthPack = null; trap = null;
}

function startBossFight() {
  let p = (winnerOfPVP === "P1") ? p1 : p2;
  p.hp = 100;
  p.x = 100;
  boss = new BossMonster();
  gameState = "BOSS_FIGHT";
}

// --- 類別定義 ---

class BossMonster {
  constructor() {
    this.x = width - 300; this.y = height / 2;
    this.w = 120; this.h = 120;
    this.hp = 1000; // 超厚血量
    this.speed = 3.5;
    this.isAttacking = false;
    this.atkTimer = 0;
  }
  update(target) {
    // 追蹤玩家邏輯
    if (this.x < target.x) this.x += this.speed;
    else this.x -= this.speed;
    if (this.y < target.y) this.y += this.speed;
    else this.y -= this.speed;

    // 隨機衝刺攻擊
    if (random(100) < 1 && !this.isAttacking) {
      this.isAttacking = true;
      this.atkTimer = 30;
      this.speed = 10;
    }
    if (this.isAttacking) {
      this.atkTimer--;
      if (this.atkTimer <= 0) {
        this.isAttacking = false;
        this.speed = 3.5;
      }
      // 觸摸傷害
      if (collide(this.x, this.y, this.w, this.h, target)) {
        if (!target.isDefending) target.hp -= 0.5; 
      }
    }
  }
  display() {
    fill(100, 0, 150);
    rect(this.x, this.y, this.w, this.h, 10);
    // 眼睛
    fill(255, 255, 0);
    let eyeSize = sin(frameCount * 0.1) * 10 + 20;
    ellipse(this.x + 30, this.y + 40, eyeSize, eyeSize);
    ellipse(this.x + 90, this.y + 40, eyeSize, eyeSize);
    if (this.isAttacking) {
      fill(255, 0, 0, 150);
      rect(this.x - 10, this.y - 10, this.w + 20, this.h + 20, 10);
    }
  }
}

// (Player, HealthPack, MovingTrap, collide 函數與之前大致相同，但在 Player.checkHit 中需加入對 Boss 的傷害計算)
// 為了精簡空間，以下是 Player 修改處：
// 在 Player.checkHit(target) 中，如果 target 是 BossMonster，傷害要降低(因為Boss血厚)
// target.hp -= (target instanceof BossMonster) ? 5 : 12;

// --- 其餘錄影相關函數維持原樣 ---
function toggleRecording() { /* ... */ }
function startRecording() { /* ... */ }
function stopRecording() { /* ... */ }
function saveVideo() { /* ... */ }
function collide(ox, oy, os, os2, p) {
  return (ox < p.x + p.w && ox + os > p.x && oy < p.y + p.h && oy + os2 > p.y);
}

class HealthPack {
  constructor() {
    this.x = random(100, width - 100);
    this.y = random(150, height - 100);
    this.size = 25;
  }
  display() {
    fill(255); rect(this.x, this.y, this.size, this.size, 5);
    fill(0, 200, 0); rect(this.x+10, this.y+4, 5, 17); rect(this.x+4, this.y+10, 17, 5);
  }
  checkPickup(p) { return collide(this.x, this.y, this.size, this.size, p); }
}

class MovingTrap {
  constructor() {
    this.x = random(100, width - 100);
    this.y = random(150, height - 150);
    this.size = 20;
    this.vx = random(-3, 3);
    this.vy = random(-3, 3);
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    if (this.x < 0 || this.x > width - this.size) this.vx *= -1;
    if (this.y < 0 || this.y > height - this.size - 20) this.vy *= -1;
  }
  display() {
    push(); translate(this.x + 10, this.y + 10); rotate(frameCount * 0.2);
    fill(255, 150, 0); rect(-10, -10, 20, 20, 3);
    pop();
  }
  checkTrigger(p) { return collide(this.x, this.y, this.size, this.size, p); }
}

class Player {
  constructor(x, y, col, keys) {
    this.x = x; this.y = y; this.w = 50; this.h = 80;
    this.color = col; this.keys = keys; this.hp = 100;
    this.speed = 6; this.isAttacking = false; this.isDefending = false;
    this.atkTimer = 0; this.stunUntil = 0; this.dir = (x < width/2) ? 1 : -1; 
  }
  stun(duration) { this.stunUntil = millis() + duration; this.isAttacking = false; }
  update(opponent) {
    if (millis() < this.stunUntil) return;
    this.isDefending = keyIsDown(this.keys.def);
    if (!this.isDefending) {
      if (keyIsDown(this.keys.left)) { this.x -= this.speed; this.dir = -1; }
      if (keyIsDown(this.keys.right)) { this.x += this.speed; this.dir = 1; }
      if (keyIsDown(this.keys.up)) this.y -= this.speed;
      if (keyIsDown(this.keys.down)) this.y += this.speed;
    }
    this.x = constrain(this.x, 0, width - this.w);
    this.y = constrain(this.y, 0, height - this.h - 20);
    if (keyIsDown(this.keys.atk) && !this.isAttacking && !this.isDefending) {
      this.isAttacking = true; this.atkTimer = 12; this.checkHit(opponent);
    }
    if (this.isAttacking) { this.atkTimer--; if (this.atkTimer <= 0) this.isAttacking = false; }
  }
  checkHit(target) {
    let atkRange = 80;
    let atkX = (this.dir === 1) ? this.x + this.w : this.x - atkRange;
    if (collide(atkX, this.y, atkRange, this.h, target)) {
      if (target.isDefending) return; 
      let dmg = (target instanceof BossMonster) ? 8 : 15;
      target.hp -= dmg;
      if (!(target instanceof BossMonster)) target.x += this.dir * 40;
    }
  }
  display() {
    push();
    if (this.isDefending) { stroke(255); strokeWeight(3); noFill(); ellipse(this.x+25, this.y+40, 90, 90); }
    noStroke(); fill(millis() < this.stunUntil ? 100 : this.color);
    rect(this.x, this.y, this.w, this.h, 5);
    if (this.isAttacking) { fill(255, 255, 0); rect(this.dir === 1 ? this.x + 50 : this.x - 40, this.y + 30, 40, 20); }
    pop();
  }
}