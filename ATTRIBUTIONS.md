# Popeye Diner

E. C. Segar, Thimble Theatre (1929). Only the US public-domain early comic-strip sailor is used. Original logo, customers and levels. Trademark rights and copyright outside the US may vary. No endorsement implied.
An independent tribute to classic counter-serving arcade games; no code, artwork, sound or names from any other game are used.

Phaser 4.2.1 (MIT, lib/LICENSE.md). Lilita One from Google Fonts (assets/OFL.txt).
Platform modules and translation system adapted from JawkGames/popeyepaper.

## Artwork
assets/src (hero, items) were generated with OpenAI image generation for JawkGames/popeyecube and reused here. The diner (walls, portholes, counters, doors, soup kettles, bowls) and the cover are drawn in code (js/art.js).

## Audio (assets/audio, .ogg + .mp3)
Effects from Wyzowl SFX Kit (https://github.com/wyzowl/sfx-kit), CC0 1.0. Bowl breaking is synthesized in code (js/audio.js).

|File|Source|Use|
|---|---|---|
| slide | foley/foley-glass-slide | bowl slides on the counter |
| catch | foley/foley-glass-touch | empty bowl caught |
| fill | shape-changes/transform-fill | pouring soup |
| push | impacts/impact-light-firm | customer gets a bowl |
| slurp | pops/pop-medium-bubble | customer drinks |
| bell | everyday-props/props-shop-bell | door (customer in / out) |
| tip | money/money-coin-drop | coin falls |
| register | money/money-register | tip caught |
| angry | notifications/notification-failure-thud | customer reached Popeye |
| applause | celebration/celebration-applause-small | level done |
| pickup | notifications/notification-success-sparkle | spinach |
| die | notifications/notification-failure-fall | lose a life |
| clear | notifications/notification-success-fanfare | level done |
| victory | celebration/celebration-fireworks | perfect level |
| gameover | notifications/notification-failure-low | game over |
| life | notifications/notification-success-flourish | extra life |
| click | interface/click-button-medium | buttons |

Music: Harbor Run (harbor) — original instrumental made for Popeye Tank, CC0 1.0.
