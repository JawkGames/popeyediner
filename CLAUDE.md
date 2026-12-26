# Popeye Diner

JawkGames/popeyediner, ana dal main. Klasik tezgâh servis (bar servis) oyunu: Popeye liman lokantasında 4 tezgâhın sağ ucunda durur, bakır kazandan ıspanak çorbası doldurup kâseyi tezgâhta sola kaydırır. Korsanlar, martılar ve iri korsanlar kapıdan girip Popeye'ye doğru yürür. İçki yok (hedef yaş 13+). Mobil (Android, yatay) oyun; tarayıcı sürümü yalnız test içindir.

- Her değişiklikte `js/config.js` `C.surum` artırılır; `index.html` içindeki `?v=` değerleri de aynı sürüme getirilir. NOTLAR.md sürüm geçmişi güncellenir.
- Sözdizimi denetimi: `for f in js/*.js js/lang/*.js scripts/*.js; do node --check $f; done`.
- Kurallar (game.js başı): dolu kâse ilk yürüyen müşteriye çarpar, müşteri `C.push` kadar geri kayar; kapıdan çıkarsa servis tamam (bahşiş bırakabilir), çıkmazsa içer ve boş kâseyi sağa kaydırır. Can kaybı: müşteri tezgâh sonuna gelir / dolu kâse sol uçtan düşer / boş kâse yakalanmaz. Para ve ıspanak kutusu kaçarsa ceza yok. Ispanak: `C.power` sn her kâse müşteriyi kapıdan çıkarır.
- Yerleşim `LAYOUT` (config.js): yükseklik 720 sabit, en 960..1720; sağdaki `uiColumn` (140 px) düğme sütunu (▲ ▼ servis). Bir tezgâha dokunmak Popeye'yi oraya götürür (main.js).
- Bölüm kuralı `stageSpec` (config.js): müşteri sayısı, açık tezgâh, aynı anda en çok, hız, martı / iri korsan olasılığı, lokanta saati (`THEMES`).
- Yapı: `js/config.js` (ayarlar, `AD_CONFIG`), `js/game.js` (Phaser sahnesi), `js/art.js` (duvar, pencere, tezgâh, kapı, kazan, kâse, kapak; kodla çizim), `js/main.js` (menü, HUD, dokunma, yükleme ekranı), `js/input.js`, `js/ads.js` (AdMob), `js/audio.js` (3 dokunuşlu ses düğmesi; kâse kırılma sesi kodla), `js/lang/*` (16 dil).
- Görseller: Popeye Cube'un ChatGPT sayfaları (`assets/src/hero.png`, `items.png`), `python3 tools/sprites.py` ile `assets/sprites/` altına kesilir. Simge: `python3 tools/ikon.py`.
- Android: `scripts/hazirla.js` (paket com.jawk.popeyediner), `.github/workflows/derle.yml` (elle ya da `mobil` dalı). AdMob kimlikleri yalnız `AD_CONFIG` içinde.
