# Oefensite

Oefensite voor de 1ste graad. Meerkeuzevragen, zelf typen, flitskaarten en live battles voor 7 vakken.

- Live: https://oefenen-51d4y7.freebuff.site
- Preview: https://oefenen-51d4y7-preview.freebuff.site

## Bestanden

- `public/index.html` — de pagina en alle stijl (CSS).
- `public/data/app.js` — alle schermen en de logica. Verhoog na elke wijziging de versie in `index.html` (`data/app.js?v=13` wordt `v=14`). Anders houdt de browser de oude versie.
- `public/data/<vak>.js` — de vragen per vak: `nw`, `ak`, `en`, `ge`, `go`, `nl`, `fr`.
- `public/data/subjects.js` — de lijst van de vakken.
- `worker.js` — de server: accounts, vrienden, chat, groepen en battles. De database is D1.
- `sites.oefenen.manifest.json` (in de bovenmap) — de instellingen voor publiceren.

## Afspraken

- Frans is streng: accenten moeten juist zijn. De andere vakken gebruiken de losse `similar`-controle.
- Namen en chatberichten gaan door een filter voor ongepaste woorden.
- Wachtwoorden worden gehasht met PBKDF2. Zet nooit echte wachtwoorden of sleutels in de code of in een commit.
- Test eerst op de preview-site. Zet pas daarna de echte site aan.

## Samenwerken

1. Maak een privé-repository op GitHub.
2. Zet deze map (`oefenen-site/`) en `sites.oefenen.manifest.json` daarin.
3. Voeg je helper toe als collaborator.
4. De helper maakt een branch, wijzigt de code en stuurt een pull request.
5. Jij kijkt de wijziging na en publiceert.

Alleen de eigenaar van de Freebuff-site kan publiceren. Een helper kan wel de code wijzigen en een pull request sturen.

## Publiceren

De site hoort bij de Freebuff-site `oefenen-51d4y7`. Publiceren kan alleen vanuit Freebuff met het juiste account: eerst naar preview, daar testen, daarna productie aanzetten.

## Testaccounts

Er staan testaccounts in de database van de preview en de echte site. Verwijder ze als de site klaar is voor gebruik.
