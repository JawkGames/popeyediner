# Popeye Diner — notlar

## Kontroller
- Dokunmatik: bir tezgâha dokun = Popeye o tezgâha geçer; sağ sütunda ▲ ▼ ve yeşil kâse (servis).
- Klavye (test): ↑ ↓ / W S, servis Space / Enter / ← / J K, 1-4 tezgâh seç, P duraklat, O tam ekran.

## Puanlar (config.js `C.scores`)
| Olay | Puan |
|---|---|
| Kâse müşteriye ulaştı | 50 |
| Müşteri kapıdan çıktı | 100 (iri korsan 200) |
| Boş kâse yakalandı | 100 |
| Bahşiş parası | 500 |
| Ispanak kutusu | 300 |
| Bölüm sonu | 1000 + 250 × bölüm (+2000 can kaybetmeden) |
Her 50.000 puanda +1 can. Başlangıç 3 can. Ödüllü reklamla bir kez +1 can ile devam.

## Bölümler (`stageSpec`)
- 1. bölüm 3 tezgâh, sonra 4. Müşteri: 10 + 3 × (bölüm−1), en çok 40.
- 3. bölümden martı (hızlı, tek kâsede uçar gider), 4. bölümden iri korsan (birden çok kâse ister).
- 2. bölümden her bölümde bir ıspanak kutusu kayar (7 sn süper kâse).
- Lokanta saati 4 bölümde bir döner: öğle, ikindi, akşam, gece (pencere dışı).

## AdMob
| Birim | Kimlik |
|---|---|
Ana yayıncı hesabı (pub-7983529419004158).
| Uygulama | ca-app-pub-7983529419004158~1634890419 |
| Geçiş | ca-app-pub-7983529419004158/8008727070 |
| Ödüllü | ca-app-pub-7983529419004158/8503551091 |
| Ödüllü geçiş | ca-app-pub-7983529419004158/1195072568 |

## Sürüm geçmişi
- v0.02 (2026-12-26): tarayıcıda (raw.githack) ana ekranda kalma düzeltildi: test sunucusu görselleri başka kökenden verdiği için tuval kirleniyor, sahne açılmıyordu; sprite sayfaları artık CORS ile (`crossOrigin`) yükleniyor.
- v0.01: ilk sürüm, AdMob gerçek kimlikleri. Oyun mantığı Node'da sahte Phaser ile botla denendi (çökme yok, 15 dk); tarayıcıda oynanarak denenmedi.
