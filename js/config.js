// Popeye Diner — tüm ayarlar tek yerde.
import { deviceLanguage } from './lang/index.js';
export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false };

// AdMob kimlikleri (tek merkez). appId Android manifestine scripts/hazirla.js ile yazılır.
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~1634890419',
  interstitialId: 'ca-app-pub-7983529419004158/8008727070',
  rewardedId: 'ca-app-pub-7983529419004158/8503551091',
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/1195072568',
  isTestMode: false,
  interstitialCooldown: 100, // sn: iki geçiş reklamı arası en az
  afterRewardQuiet: 60, // sn: ödüllü reklamdan sonra geçiş reklamı yok
};

// Sahne yerleşimi (ekran yüksekliği 720 sabit, en W değişken: 960..1720)
export const LAYOUT = {
  lanes: 4,
  top: 206, // 1. tezgâhın üst yüzü (y)
  gap: 130, // tezgâhlar arası
  counterH: 30, // tezgâh ön panelinin boyu
  doorX: 118, // kapının ortası
  counterL: 178, // tezgâhın sol ucu (kâse buradan düşer)
  endFromRight: 292, // tezgâhın sağ ucu = W - bu
  popeyeFromRight: 252, // Popeye'nin durduğu x = W - bu
  kettleFromRight: 196, // kazanın ortası = W - bu
  uiColumn: 140, // sağdaki düğme sütunu
};
export const laneY = (i) => LAYOUT.top + i * LAYOUT.gap;

export const C = {
  surum: '0.02',
  lives: 3,
  pour: 0.2, // kâse doldurma süresi (sn)
  fullSpeed: 560, // dolu kâse hızı (px/sn, sola)
  emptySpeed: 190, // boş kâse hızı (sağa), bölümle artar
  coinSpeed: 240,
  canSpeed: 210,
  push: 170, // müşteri kâseyi alınca geri kayma mesafesi
  pushSpeed: 420,
  drink: 1.15, // içme süresi
  tipChance: 0.28,
  power: 7, // ıspanak gücü (sn)
  intro: 1.3,
  deathPause: 2.0,
  extraLifeEvery: 50000,
  scores: { serve: 50, out: 100, catch: 100, tip: 500, spinach: 300, clear: 1000, perStage: 250, perfect: 2000 },
};

// Müşteri türleri: hız çarpanı, itme çarpanı (Infinity = tek kâsede kapıdan çıkar), boy
export const CUSTOMERS = {
  pirate: { speed: 1, push: 1, size: 104, score: 1 },
  gull: { speed: 1.5, push: Infinity, size: 64, score: 1 },
  big: { speed: 0.75, push: 0.55, size: 126, score: 2 },
};

// Lokanta saatleri (bölüme göre döner): pencere dışındaki gök / deniz / iç ışık
export const THEMES = [
  { name: 'noon', sky: ['#7ccff5', '#c8ecff'], sea: '#2f8fc9', sun: '#fff3a8', light: null },
  { name: 'afternoon', sky: ['#f6b86a', '#ffe2a8'], sea: '#3a7fb0', sun: '#fff0b0', light: 'rgba(255,170,80,0.08)' },
  { name: 'evening', sky: ['#c4587a', '#f7a36b'], sea: '#33547e', sun: '#ffd27a', light: 'rgba(255,120,90,0.10)' },
  { name: 'night', sky: ['#0d1b3e', '#2b3f78'], sea: '#14284d', sun: '#f3f0d8', light: 'rgba(40,60,140,0.16)' },
];

export function stageSpec(stage) {
  const i = stage - 1;
  const hard = Math.min(1, i / 12); // 0..1
  return {
    theme: THEMES[i % THEMES.length],
    total: Math.min(40, 10 + i * 3), // bölümdeki müşteri sayısı
    lanes: stage === 1 ? 3 : 4, // açık tezgâh sayısı
    perLane: Math.min(4, 2 + Math.floor(i / 2)), // bir tezgâhta aynı anda en çok
    walk: 40 + hard * 40, // yürüme hızı (px/sn)
    gap: Math.max(0.75, 2.5 - i * 0.18), // iki müşteri geliş arası (sn)
    empty: C.emptySpeed + hard * 90,
    gulls: stage >= 3 ? 0.18 + hard * 0.15 : 0,
    big: stage >= 4 ? 0.12 + hard * 0.16 : 0,
    spinach: stage >= 2, // bölümde bir kez ıspanak kutusu kayar
  };
}
