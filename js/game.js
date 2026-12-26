// Oyun mantığı + çizim (Phaser sahnesi).
// Liman lokantası: 4 tezgâh üst üste. Popeye sağ uçta, kazandan ıspanak çorbası doldurup kâseyi tezgâhta sola kaydırır.
// Müşteri (korsan, martı, iri korsan) kapıdan girip Popeye'ye doğru yürür. Dolu kâseyi yakalayınca geri kayar:
// kapıdan çıkarsa servis tamam; çıkmazsa çorbayı içer, boş kâseyi geri kaydırır ve yürümeye devam eder.
// Can kaybı: müşteri tezgâhın sonuna ulaşırsa, dolu kâse sol uçtan düşerse, boş kâse yakalanmayıp sağ uçtan düşerse.
// Kapıdan çıkan müşteri bahşiş (çapa parası) bırakabilir; o ve ıspanak kutusu sağa kayar; yakalamak bonus, kaçırmak cezasız.
import { C, LAYOUT, laneY, CUSTOMERS, stageSpec } from './config.js';
import { SHEETS, F, UNIT, backTex, counterTex, doorTex, kettleTex, bowlTex, shardTex, puffTex, dropTex, glowCanvas, angryTex } from './art.js';

const HERO = 146; // Popeye'nin ekrandaki boyu
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Çizim katmanları: tezgâh i için taban i*100
const Z = { cust: 10, door: 12, hero: 15, kettle: 14, counter: 20, item: 30, fx: 40 };
const depth = (lane, k) => 1000 + lane * 100 + k;

export class GameScene extends Phaser.Scene {
  constructor(hooks) {
    super('game');
    this.hooks = hooks; // { input, audio, save, images, t, ui(state), ready(scene) }
    this.state = 'menu';
    this.score = 0;
    this.stage = 1;
    this.lives = C.lives;
    this.spec = null;
    this.progress = 0;
    this.left = 0;
  }

  // ---------- kurulum ----------
  create() {
    const { images } = this.hooks;
    for (const k of Object.keys(SHEETS))
      if (images[k] && !this.textures.exists(k))
        this.textures.addSpriteSheet(k, images[k], { frameWidth: SHEETS[k].cell, frameHeight: SHEETS[k].cell });
    this.anchor = {};
    this.tex('bowl1', () => bowlTex(true));
    this.tex('bowl0', () => bowlTex(false));
    this.tex('shard', shardTex);
    this.tex('puff', puffTex);
    this.tex('drop', dropTex);
    this.tex('door', doorTex);
    this.tex('kettle', kettleTex);
    this.tex('angry', angryTex);
    this.tex('glowG', () => glowCanvas('rgba(140,255,110,0.85)', 160));
    this.tex('glowY', () => glowCanvas('rgba(255,225,120,0.8)', 96));
    this.back = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(0);
    this.lanes = [];
    for (let i = 0; i < LAYOUT.lanes; i++) {
      const L = { i, y: laneY(i), doorT: 0, open: 0 };
      L.door = this.img('door').setDepth(depth(i, Z.door));
      L.kettle = this.img('kettle').setDepth(depth(i, Z.kettle));
      L.counter = this.add.image(0, 0, '__DEFAULT').setDepth(depth(i, Z.counter));
      L.shade = this.add.rectangle(0, 0, 10, 10, 0x0a0503, 0.55).setOrigin(0, 0).setDepth(depth(i, Z.item + 5));
      this.lanes.push(L);
    }
    this.heroGlow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setVisible(false).setScale(1.5);
    this.hero = this.sprite('hero', HERO).setFlipX(true);
    this.cloud = this.img('angry').setDepth(3e4).setVisible(false);
    this.dim = this.add.rectangle(0, 0, 2000, 720, 0x000000, 0).setOrigin(0, 0).setDepth(2.5e4);
    this.custs = [];
    this.items = []; // kâse, para, ıspanak kutusu
    this.fx = [];
    this.p = { lane: 0, state: 'idle', t: 0, power: 0, step: 0 };
    this.themeKey = '';
    this.layout();
    this.scale.on('resize', () => this.layout());
    this.hooks.ready(this);
  }

  /** Doku (bir kez üretilir); tuvalin ax / ay alanı görüntünün dayanak noktası olur */
  tex(name, make) {
    if (!this.textures.exists(name)) {
      const cv = make();
      this.textures.addCanvas(name, cv);
      this.anchor[name] = [cv.ax !== undefined ? cv.ax / cv.width : 0.5, cv.ay !== undefined ? cv.ay / cv.height : 1];
    }
    return name;
  }
  img(name) {
    const im = this.add.image(0, 0, name);
    const a = this.anchor[name];
    if (a) im.setOrigin(a[0], a[1]);
    return im;
  }
  /** Sprite sayfası karesi; boy = ekrandaki boy */
  sprite(kind, size, round = false) {
    const sheet = kind === 'hero' ? 'hero' : 'items';
    const im = this.add.image(0, 0, this.textures.exists(sheet) ? sheet : '__DEFAULT');
    im.setOrigin(0.5, round ? 0.5 : SHEETS[sheet].base / SHEETS[sheet].cell);
    im.setScale(size / UNIT);
    return im;
  }

  /** Ekran enine göre sabit parçalar (arka plan, tezgâh, kapı, kazan) */
  layout() {
    const W = (this.W = this.scale.width);
    this.dim.setSize(W, 720);
    this.counterR = W - LAYOUT.endFromRight; // yakalama çizgisi
    this.counterEnd = W - 222; // tezgâhın fiziksel sağ ucu
    this.heroX = W - LAYOUT.popeyeFromRight - 10;
    this.kettleX = W - LAYOUT.kettleFromRight;
    const len = this.counterEnd - LAYOUT.counterL;
    const ck = 'counter' + len;
    this.tex(ck, () => counterTex(len));
    for (const L of this.lanes) {
      L.counter.setTexture(ck).setOrigin(0, this.anchor[ck][1]).setPosition(LAYOUT.counterL - 4, L.y);
      L.door.setPosition(LAYOUT.doorX - 36, L.y + 24);
      L.kettle.setPosition(this.kettleX - 30, L.y - 6);
      L.shade.setPosition(0, L.y - 124).setSize(this.counterR + 10, 160);
    }
    this.themeKey = '';
    this.applyTheme();
  }
  applyTheme() {
    const theme = (this.spec || stageSpec(1)).theme;
    const key = 'back_' + theme.name + '_' + this.W;
    if (this.themeKey === key) return;
    this.themeKey = key;
    this.tex(key, () => backTex(this.W, theme));
    this.back.setTexture(key).setOrigin(0, 0);
  }

  // ---------- oyun akışı ----------
  start() {
    this.score = 0;
    this.lives = C.lives;
    this.stage = 1;
    this.nextLife = C.extraLifeEvery;
    this.used = false; // reklamla devam hakkı kullanıldı mı
    this.beginStage();
  }
  next() {
    this.stage++;
    this.beginStage();
  }
  /** Ödüllü reklamla devam: 1 can */
  continueGame() {
    this.used = true;
    this.lives = 1;
    this.resetFloor();
    this.mode('intro');
    this.timer = C.intro;
  }
  beginStage() {
    this.spec = stageSpec(this.stage);
    this.applyTheme();
    this.clearAll();
    this.spawned = 0;
    this.served = 0;
    this.tips = 0;
    this.catches = 0;
    this.livesAtStart = this.lives;
    this.canDone = !this.spec.spinach;
    this.canAt = rand(0.3, 0.65); // ıspanak kutusu bölümün bu kadarı servis edilince
    this.spawnT = 1.2;
    this.result = null;
    for (const L of this.lanes) {
      L.open = L.i < this.spec.lanes;
      L.shade.setVisible(!L.open);
      L.doorT = 0;
    }
    this.p.lane = Math.min(this.p.lane, this.spec.lanes - 1);
    Object.assign(this.p, { state: 'idle', t: 0, power: 0, step: 0 });
    this.progress = 0;
    this.left = this.spec.total;
    this.mode('intro');
    this.timer = C.intro;
  }
  mode(s) {
    this.state = s;
    this.hooks.ui(s);
  }
  clearAll() {
    for (const c of this.custs) this.dropCust(c);
    for (const it of this.items) it.img.destroy(), it.glow?.destroy();
    for (const f of this.fx) f.img.destroy();
    this.custs = [];
    this.items = [];
    this.fx = [];
    this.cloud.setVisible(false);
  }
  dropCust(c) {
    c.img.destroy();
    c.bowl?.destroy();
  }
  /** Can kaybından sonra: tezgâhtakiler gider, servis edilmemiş müşteriler sıraya geri döner */
  resetFloor() {
    const back = this.custs.filter((c) => c.state !== 'out').length;
    this.spawned -= back;
    for (const c of this.custs) this.dropCust(c);
    for (const it of this.items) it.img.destroy(), it.glow?.destroy();
    this.custs = [];
    this.items = [];
    this.cloud.setVisible(false);
    this.spawnT = 1.4;
    Object.assign(this.p, { state: 'idle', t: 0, power: 0 });
  }

  addScore(n, x, y, color) {
    if (!n) return;
    this.score += n;
    this.hooks.save.setHiScore(this.score);
    this.popup('+' + n, x, y, color);
    if (this.score >= this.nextLife) {
      this.nextLife += C.extraLifeEvery;
      this.lives++;
      this.hooks.audio.play('life');
      this.popup(this.hooks.t('extraLife'), this.heroX - 40, laneY(this.p.lane) - 150, '#9dffb0');
    }
  }
  popup(text, x, y, color = '#ffe27a', size = 32) {
    const img = this.add
      .text(x, y, text, { fontFamily: 'Lilita, Arial', fontSize: size + 'px', color, stroke: '#0a1835', strokeThickness: 7 })
      .setOrigin(0.5)
      .setDepth(3.1e4);
    this.fx.push({ img, x, y, vy: -60, life: 1.1, t: 0, text: true });
  }

  // ---------- döngü ----------
  update(_, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (['play', 'intro', 'dying', 'clearing'].includes(this.state)) this.tick(dt);
    if (this.spec) this.draw(dt);
  }

  tick(dt) {
    const inp = this.hooks.input;
    this.fxTick(dt);
    if (this.state === 'intro') {
      this.timer -= dt;
      const a = inp.take();
      if (a) this.control(a);
      if (this.timer <= 0) this.mode('play');
      return;
    }
    if (this.state === 'dying') {
      this.itemTick(dt, true);
      this.timer -= dt;
      if (this.timer <= 0) {
        this.lives--;
        this.resetFloor();
        if (this.lives <= 0) {
          this.overWhy = 'lives';
          this.mode('over');
        } else {
          this.mode('intro');
          this.timer = C.intro;
        }
      }
      return;
    }
    if (this.state === 'clearing') {
      this.timer -= dt;
      if (this.timer <= 0) this.mode('clear');
      return;
    }
    // play
    let a;
    while ((a = inp.take())) this.control(a);
    this.heroTick(dt);
    this.spawnTick(dt);
    this.custTick(dt);
    if (this.state !== 'play') return;
    this.itemTick(dt);
    if (this.state !== 'play') return;
    for (const L of this.lanes) L.doorT = Math.max(0, L.doorT - dt);
    this.progress = this.served / this.spec.total;
    this.left = this.spec.total - this.served;
    if (this.served >= this.spec.total && !this.custs.length && !this.items.some((it) => it.kind === 'empty' || it.kind === 'full'))
      this.beginClear();
  }

  /** Girdi: 'up' / 'dn' / 'sv' / 'lane0..3' */
  control(a) {
    const p = this.p;
    if (p.state === 'hurt' || p.state === 'eat') return;
    let to = p.lane;
    if (a === 'up') to = p.lane - 1;
    else if (a === 'dn') to = p.lane + 1;
    else if (a.startsWith('lane')) to = +a.slice(4);
    else if (a === 'sv') {
      if (this.state !== 'play') return;
      if (p.state === 'pour') {
        p.queued = true;
        return;
      }
      p.state = 'pour';
      p.t = C.pour;
      this.hooks.audio.play('fill', 0.35, 1.6);
      this.pourFx();
      return;
    }
    // tezgâh değiştir (kapalı tezgâhlar atlanır, uçtan öbür uca geçer)
    const n = this.spec.lanes;
    if (a === 'up' || a === 'dn') to = (to + n) % n;
    if (to < 0 || to >= n || to === p.lane) return;
    p.lane = to;
    p.step = 0.12;
    p.queued = false;
    if (p.state === 'pour') p.state = 'idle'; // doldururken yer değiştirince kâse bırakılır
  }

  heroTick(dt) {
    const p = this.p;
    p.step = Math.max(0, p.step - dt);
    p.power = Math.max(0, p.power - dt);
    if (p.t > 0) p.t -= dt;
    if (p.state === 'pour' && p.t <= 0) {
      this.launch(p.lane);
      p.state = 'serve';
      p.t = 0.14;
    } else if ((p.state === 'serve' || p.state === 'catch' || p.state === 'eat') && p.t <= 0) {
      p.state = 'idle';
      if (p.queued) {
        p.queued = false;
        this.control('sv');
      }
    }
  }

  launch(lane) {
    const x = this.counterR - 6;
    const full = this.item('full', lane, x, -C.fullSpeed, 'bowl1');
    if (this.p.power > 0) {
      full.super = true;
      full.glow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setDepth(depth(lane, Z.item - 1));
    }
    this.hooks.audio.play('slide', 0.7);
  }
  item(kind, lane, x, v, tex) {
    let img;
    if (tex === 'items') {
      // sprite sayfasından: para / ıspanak kutusu
      img = this.sprite('items', kind === 'coin' ? 30 : 42).setFrame(kind === 'coin' ? F.coin : F.spinach);
    } else img = this.img(tex);
    img.setDepth(depth(lane, Z.item));
    const it = { kind, lane, x, v, img, fall: null, puff: 0 };
    this.items.push(it);
    return it;
  }

  // ---------- müşteriler ----------
  spawnTick(dt) {
    const s = this.spec;
    if (this.spawned >= s.total) return;
    const onFloor = this.custs.filter((c) => c.state !== 'out').length;
    this.spawnT -= dt;
    if (!onFloor) this.spawnT = Math.min(this.spawnT, 0.5);
    if (this.spawnT > 0) return;
    const count = (i) => this.custs.filter((c) => c.lane === i && c.state !== 'out').length;
    const free = this.lanes.filter((L) => L.open && count(L.i) < s.perLane && !this.custs.some((c) => c.lane === L.i && c.x < LAYOUT.counterL + 70));
    if (!free.length) {
      this.spawnT = 0.3;
      return;
    }
    const min = Math.min(...free.map((L) => count(L.i)));
    const L = pick(free.filter((l) => count(l.i) === min || Math.random() < 0.35));
    const r = Math.random();
    const kind = r < s.gulls ? 'gull' : r < s.gulls + s.big ? 'big' : 'pirate';
    this.addCust(L.i, kind);
    this.spawned++;
    this.spawnT = s.gap * rand(0.7, 1.3);
  }
  addCust(lane, kind) {
    const T = CUSTOMERS[kind];
    const img = this.sprite('items', T.size).setDepth(depth(lane, Z.cust)).setAlpha(0);
    img.setFrame(kind === 'gull' ? F.gull.sit : F.pirate.stand);
    const c = { lane, kind, T, img, x: LAYOUT.doorX, state: 'in', t: 0.5, anim: Math.random() * 2, walkT: rand(0.4, 0.9), bowl: null };
    this.custs.push(c);
    this.lanes[lane].doorT = 0.7;
    this.hooks.audio.play('bell', 0.35);
  }

  custTick(dt) {
    const s = this.spec;
    const limit = this.counterR - 40;
    for (const c of this.custs) {
      c.anim += dt;
      switch (c.state) {
        case 'in':
          c.t -= dt;
          c.x += 90 * dt;
          if (c.t <= 0) c.state = 'walk';
          break;
        case 'walk':
        case 'wait': {
          // adım adım yürür: yürü, dur, yürü (martı sürekli seker)
          c.walkT -= dt;
          if (c.walkT <= 0) {
            if (c.kind === 'gull') c.walkT = 99;
            else if (c.state === 'walk') (c.state = 'wait'), (c.walkT = rand(0.35, 0.7));
            else (c.state = 'walk'), (c.walkT = rand(0.7, 1.1));
          }
          if (c.state === 'walk') c.x += s.walk * c.T.speed * dt;
          if (c.x >= limit) {
            c.x = limit;
            this.lose('reach', c);
            return;
          }
          break;
        }
        case 'push': {
          const d = C.pushSpeed * dt;
          c.x -= d;
          c.pushLeft -= d;
          if (c.x <= LAYOUT.counterL - 6) {
            c.state = 'out';
            c.t = 0.5;
            this.served++;
            this.lanes[c.lane].doorT = 0.8;
            this.addScore(C.scores.out * c.T.score, c.x + 40, laneY(c.lane) - c.T.size - 10);
            this.hooks.audio.play('bell', 0.5);
            if (c.kind === 'gull') this.hooks.audio.play('push', 0.6, 1.4);
            // giderken bahşiş bırakabilir: para tezgâhta Popeye'ye doğru kayar
            if (Math.random() < C.tipChance) {
              const lane = c.lane;
              this.later(0.35, () => this.state === 'play' && this.item('coin', lane, LAYOUT.counterL + 24, C.coinSpeed, 'items'));
            }
            this.canCheck();
          } else if (c.pushLeft <= 0) {
            c.state = 'drink';
            c.t = C.drink;
          }
          break;
        }
        case 'drink':
          c.t -= dt;
          if (c.t <= C.drink - 0.35 && !c.slurp) {
            c.slurp = true;
            this.hooks.audio.play('slurp', 0.6);
          }
          if (c.t <= 0) {
            c.slurp = false;
            c.bowl.destroy();
            c.bowl = null;
            c.state = 'walk';
            c.walkT = rand(0.5, 0.9);
            this.item('empty', c.lane, c.x + 26, s.empty, 'bowl0');
            this.hooks.audio.play('slide', 0.45, 0.85);
          }
          break;
        case 'out':
          c.t -= dt;
          c.x -= 110 * dt;
          break;
      }
    }
    this.custs = this.custs.filter((c) => {
      if (c.state === 'out' && c.t <= 0) {
        this.dropCust(c);
        return false;
      }
      return true;
    });
  }
  later(sec, fn) {
    this.time.delayedCall(sec * 1000, fn);
  }
  /** Bölümün belli bir kısmı servis edilince ıspanak kutusu bir tezgâhtan kayar */
  canCheck() {
    if (this.canDone || this.served < this.spec.total * this.canAt) return;
    this.canDone = true;
    const L = pick(this.lanes.filter((l) => l.open));
    const it = this.item('can', L.i, LAYOUT.counterL + 10, C.canSpeed, 'items');
    it.glow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(depth(L.i, Z.item - 1));
  }

  // ---------- tezgâhtaki nesneler ----------
  itemTick(dt, fallOnly = false) {
    const p = this.p;
    for (const it of this.items) {
      if (fallOnly && !it.fall) continue;
      if (it.fall) {
        const f = it.fall;
        f.vy += 1500 * dt;
        it.x += f.vx * dt;
        f.y += f.vy * dt;
        it.img.rotation += f.spin * dt;
        if (f.y >= f.floor) {
          it.dead = true;
          if (it.kind === 'full' || it.kind === 'empty') this.smash(it.x, f.floor);
          else if (it.kind === 'coin') this.hooks.audio.play('tip', 0.25, 0.7);
        }
        continue;
      }
      it.x += it.v * dt;
      if (it.kind === 'full') {
        // ilk müşteriye çarpar (geri kayan / içen müşteri kâseyi almaz)
        let hit = null;
        for (const c of this.custs)
          if (c.lane === it.lane && (c.state === 'walk' || c.state === 'wait') && c.x + 18 >= it.x && c.x - 30 < it.x)
            if (!hit || c.x > hit.x) hit = c;
        if (hit) {
          it.dead = true;
          hit.state = 'push';
          hit.pushLeft = it.super ? Infinity : C.push * hit.T.push;
          hit.bowl = this.img('bowl1').setDepth(depth(hit.lane, Z.cust + 1));
          this.addScore(C.scores.serve, hit.x + 10, laneY(hit.lane) - hit.T.size - 6, '#c8ff9a');
          this.hooks.audio.play('push', 0.7);
          continue;
        }
        if (it.x < LAYOUT.counterL - 2) this.startFall(it, -1);
      } else {
        // boş kâse, para, ıspanak kutusu sağa kayar; Popeye o tezgâhtaysa yakalar
        if (it.x >= this.counterR && p.lane === it.lane && p.state !== 'hurt' && !it.passed) {
          it.dead = true;
          this.grab(it);
          continue;
        }
        if (it.x >= this.counterR + 6) it.passed = true;
        if (it.x >= this.counterEnd - 4) this.startFall(it, 1);
      }
      // dolu kâseden buhar
      if (it.kind === 'full') {
        it.puff -= dt;
        if (it.puff <= 0) {
          it.puff = 0.12;
          this.puff(it.x + rand(-8, 8), laneY(it.lane) - 26, depth(it.lane, Z.item + 1));
        }
      }
    }
    this.items = this.items.filter((it) => {
      if (it.dead) it.img.destroy(), it.glow?.destroy();
      return !it.dead;
    });
  }
  startFall(it, dir) {
    if (it.fall) return;
    const y = laneY(it.lane);
    it.fall = { vx: dir * Math.abs(it.v) * 0.35, vy: -120, y, floor: y + LAYOUT.counterH + 84, spin: dir * 7 };
    it.img.setDepth(depth(it.lane, Z.counter + 2));
    if (it.kind === 'full') this.lose('miss', null, it);
    else if (it.kind === 'empty') this.lose('drop', null, it);
  }
  grab(it) {
    const y = laneY(it.lane) - 30;
    const sc = C.scores;
    if (it.kind === 'empty') {
      this.catches++;
      this.addScore(sc.catch, this.counterR - 10, y - 20);
      this.hooks.audio.play('catch', 0.8);
      this.p.state = 'catch';
      this.p.t = 0.16;
    } else if (it.kind === 'coin') {
      this.tips++;
      this.addScore(sc.tip, this.counterR - 10, y - 30, '#ffe066');
      this.hooks.audio.play('register', 0.8);
      this.sparkle(this.counterR, y, 0xffd84a, 12);
    } else if (it.kind === 'can') {
      this.addScore(sc.spinach, this.counterR - 10, y - 30, '#9dffb0');
      this.hooks.audio.play('pickup');
      this.p.state = 'eat';
      this.p.t = 0.7;
      this.p.power = C.power + 0.7;
      this.popup(this.hooks.t('power'), this.heroX - 60, y - 120, '#9dffb0', 40);
    }
  }

  /** Can kaybı: 'reach' müşteri sona ulaştı, 'miss' dolu kâse düştü, 'drop' boş kâse düştü */
  lose(why, c, it) {
    if (this.state !== 'play') return;
    this.loseWhy = why;
    this.mode('dying');
    this.timer = C.deathPause;
    this.p.state = 'hurt';
    this.p.t = C.deathPause;
    this.hooks.audio.play('die');
    if (c) {
      c.img.setFrame(c.kind === 'gull' ? F.gull.fly : F.pirate.jump);
      this.cloud.setVisible(true).setDepth(3e4).setPosition(c.x + 6, laneY(c.lane) - c.T.size - 4);
      this.hooks.audio.play('angry', 0.8);
    }
    const msg = this.hooks.t(why === 'reach' ? 'pReach' : why === 'miss' ? 'pMiss' : 'pDrop');
    const lane = c ? c.lane : it.lane;
    this.popup(msg, Math.min(this.W - 380, Math.max(260, c ? c.x : it.x)), laneY(lane) - 150, '#ff9a8a', 40);
  }
  beginClear() {
    const sc = C.scores;
    const perfect = this.lives === this.livesAtStart;
    this.result = { served: this.served, tips: this.tips, catches: this.catches, perfect };
    this.clearBonus = sc.clear + this.stage * sc.perStage + (perfect ? sc.perfect : 0);
    this.score += this.clearBonus;
    this.hooks.save.setHiScore(this.score);
    this.p.state = 'win';
    this.hooks.audio.play(perfect ? 'victory' : 'clear');
    this.hooks.audio.play('applause', 0.6);
    this.mode('clearing');
    this.timer = 1.8;
    for (let i = 0; i < 3; i++) this.later(i * 0.25, () => this.sparkle(this.heroX, laneY(this.p.lane) - 90, 0xffd84a, 14));
  }

  // ---------- efektler ----------
  pourFx() {
    const y = laneY(this.p.lane);
    for (let i = 0; i < 5; i++)
      this.later(i * 0.035, () => {
        const img = this.add.image(this.kettleX - 30, y - 12, 'drop').setDepth(depth(this.p.lane, Z.item + 1));
        this.fx.push({ img, x: this.kettleX - 30, y: y - 12, vx: rand(-30, 10), vy: rand(40, 120), g: 900, life: 0.18, t: 0 });
      });
  }
  puff(x, y, d) {
    const img = this.add.image(x, y, 'puff').setDepth(d).setAlpha(0.55).setScale(0.45);
    this.fx.push({ img, x, y, vx: rand(-8, 8), vy: -40, life: 0.8, t: 0, puff: true });
  }
  sparkle(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const img = this.add.circle(x, y, 3 + Math.random() * 3, color).setDepth(3e4);
      this.fx.push({ img, x, y, vx: rand(-160, 160), vy: rand(-320, -80), g: 700, life: 0.75, t: 0 });
    }
  }
  smash(x, y) {
    this.hooks.audio.play('glass', 0.9);
    for (let i = 0; i < 7; i++) {
      const img = this.add.image(x, y, i % 3 ? 'shard' : 'drop').setDepth(2.4e4).setRotation(Math.random() * 6);
      this.fx.push({ img, x, y, vx: rand(-180, 180), vy: rand(-380, -120), g: 1300, life: 0.9, t: 0, spin: rand(-10, 10) });
    }
  }
  fxTick(dt) {
    for (const f of this.fx) {
      f.t += dt;
      if (f.text) {
        f.y += f.vy * dt;
        f.img.setPosition(f.x, f.y).setAlpha(Math.min(1, (f.life - f.t) * 3));
        continue;
      }
      if (f.g) f.vy += f.g * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.spin) f.img.rotation += f.spin * dt;
      f.img.setPosition(f.x, f.y);
      if (f.puff) f.img.setScale(0.45 + f.t * 0.9).setAlpha(0.55 * (1 - f.t / f.life));
      else f.img.setAlpha(Math.min(1, (f.life - f.t) * 4));
    }
    this.fx = this.fx.filter((f) => {
      if (f.t >= f.life) f.img.destroy();
      return f.t < f.life;
    });
  }

  // ---------- çizim ----------
  draw(dt) {
    const now = this.time.now / 1000;
    const menu = this.state === 'menu';
    if (menu) this.fxTick(dt);
    for (const L of this.lanes) {
      // kapı: biri girip çıkarken açılır
      const open = L.doorT > 0 ? 1 : 0;
      L.open2 = (L.open2 || 0) + (open - (L.open2 || 0)) * Math.min(1, dt * 14);
      L.door.setScale(1 - 0.78 * L.open2, 1);
      // kazandan arada bir buhar
      if (this.state === 'play' && L.open && Math.random() < dt * 0.8) this.puff(this.kettleX - 6 + rand(-14, 14), L.y - 110, depth(L.i, Z.kettle));
    }
    // müşteriler
    for (const c of this.custs) {
      const y = laneY(c.lane) + 24;
      const im = c.img;
      let x = c.x,
        yy = y,
        rot = 0,
        flip = false;
      if (c.kind === 'gull') {
        if (c.state === 'push' || c.state === 'out') {
          im.setFrame(F.gull.fly);
          flip = true;
          yy -= 26 + Math.sin(c.anim * 20) * 4;
        } else {
          im.setFrame(F.gull.sit);
          yy -= Math.abs(Math.sin(c.anim * 9)) * 10;
        }
      } else if (c.state === 'push') {
        im.setFrame(F.pirate.jump);
        rot = -0.08;
      } else if (c.state === 'out') {
        im.setFrame(F.pirate.back);
        flip = true;
      } else if (c.state === 'walk' || c.state === 'in') {
        im.setFrame(Math.floor(c.anim * 6) % 2 ? F.pirate.walk : F.pirate.stand);
        yy -= Math.abs(Math.sin(c.anim * 9.4)) * 4;
      } else im.setFrame(F.pirate.stand);
      im.setPosition(x, yy).setRotation(rot).setFlipX(flip);
      im.setAlpha(c.state === 'in' ? Math.min(1, 1 - c.t / 0.5 + 0.2) : c.state === 'out' ? Math.max(0, c.t / 0.5) : 1);
      if (c.bowl) {
        const s = c.T.size;
        if (c.state === 'drink') {
          const k = 1 - c.t / C.drink;
          c.bowl.setTexture(k > 0.6 ? 'bowl0' : 'bowl1').setOrigin(0.5, 0.94);
          c.bowl.setPosition(x + s * 0.16, yy - s * (0.5 + 0.22 * Math.min(1, k * 4))).setRotation(-0.6 * Math.min(1, k * 4) + Math.sin(now * 12) * 0.05);
        } else c.bowl.setPosition(x + s * 0.26, yy - s * 0.42).setRotation(-0.1);
        if (c.kind === 'gull') c.bowl.setScale(0.8);
      }
    }
    // tezgâhtaki nesneler
    for (const it of this.items) {
      const y = it.fall ? it.fall.y : laneY(it.lane) + 1;
      it.img.setPosition(it.x, y);
      if (it.kind === 'coin' && !it.fall) it.img.setRotation(0);
      if (it.glow) it.glow.setPosition(it.x, y - 16).setAlpha(0.6 + Math.sin(now * 10) * 0.3);
    }
    // Popeye
    const p = this.p;
    const y = laneY(p.lane) + 28 - (p.step > 0 ? 18 * Math.sin((p.step / 0.12) * Math.PI) : 0);
    let fr = F.hero.stand,
      x = this.heroX,
      sz = HERO;
    switch (p.state) {
      case 'pour':
      case 'serve':
        fr = F.hero.push;
        x -= 8;
        break;
      case 'catch':
        fr = F.hero.flex;
        break;
      case 'eat':
        fr = F.hero.spinach;
        break;
      case 'hurt':
        fr = p.t > C.deathPause * 0.55 ? F.hero.fall : F.hero.dizzy;
        break;
      case 'win':
        fr = F.hero.win;
        break;
    }
    if (menu) fr = F.hero.stand;
    this.hero.setFrame(fr).setPosition(x, y).setDepth(depth(p.lane, Z.hero)).setScale(sz / UNIT);
    const pw = p.power > 0 && !menu;
    this.heroGlow.setVisible(pw).setPosition(x, y - 60).setDepth(depth(p.lane, Z.hero - 1));
    if (pw) this.heroGlow.setAlpha(p.power < 2 ? 0.4 + 0.4 * Math.sin(now * 20) : 0.7 + 0.2 * Math.sin(now * 8));
    // menüde hafif karartma yok, oyunda yok
    this.dim.setAlpha(0);
  }
}
