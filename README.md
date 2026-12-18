# SmartTeacher
Onafhankelijke Chrome-extensie voor leerkrachten die examens nakijken bij hun Smartschool-klassen. Tel punten met Belgische AZERTY-sneltoetsen, bekijk klasstatistieken, maak vakcommentaar en exporteer JSON, CSV of Excel. SmartTeacher verstuurt geen punten naar Smartschool en is geen officieel Smartschool-product.

## Installeren en gebruiken

Gebruik Chrome 120 of hoger. Voor lokale installatie: pak `SmartTeacher.zip` uit naar een vaste map, open `chrome://extensions`, schakel Ontwikkelaarsmodus in en kies **Uitgepakte extensie laden** bij de map met `manifest.json`.

Open je aangemelde Smartschool-tab, klik op SmartTeacher en kies richting/groep, klas, vak en rapport. Begin met **Nieuw examen** of **Importeren**. Zonder schoolaccount kun je **Probeer met voorbeeldgegevens** kiezen. Gebruik h/j/k/l/m/ù/n voor 0,5/1/1,5/2/2,5/3/0 punten, of een getal gevolgd door Enter. X gaat naar de volgende leerling.

Examens en scores blijven in dit browserprofiel. Maak regelmatig een volledige JSON-back-up via **Exporteren**. **Examenopbouw** bevat geen resultaten; CSV en Excel zijn rapporten. Voorlezen vereist een lokale Nederlandse systeemstem en kiest geen online terugvalstem. Zie [privacy en gegevens verwijderen](privacy.html).

## Updates en overstappen naar de Web Store

Exporteer vóór een update alle belangrijke examens als volledige JSON-back-up. Werk een uitgepakte installatie bij in dezelfde map en klik op **Opnieuw laden**. Een Web Store-installatie kan een ander extensie-ID hebben en deelt dan geen opslag met de uitgepakte installatie. Bewaar de oude installatie tot je in dezelfde Smartschool-context je back-ups hebt geïmporteerd en gecontroleerd. Een andere school-/leerkracht-/rapportcontext importeert alleen de opbouw en wist scores uit die import; het origineel blijft bestaan. Sla bewaarde exports veilig op.

## Ontwikkelen, controleren en verpakken

De extensie zelf heeft geen dependencies of compilatiestap. Node.js 24 wordt gebruikt voor tests. Browsercontroles en assetgeneratie gebruiken Puppeteer als lokaal ontwikkelhulpmiddel:

```powershell
npm install --no-save --package-lock=false puppeteer
npm test
node tests/browser.mjs
node tests/extension.mjs
npm run store:assets
.\package.ps1
```

Optioneel: stel `PUPPETEER_MODULE` in op een bestaande installatie en `BROWSER_PATH` op een geschikte Chromium-/Edge-browser. Voor een bestaande browser kun je vóór installatie `$env:PUPPETEER_SKIP_DOWNLOAD='true'` instellen. Browsertests gebruiken fictieve gegevens of onderschepte antwoorden; echte schooltoegang moet afzonderlijk worden gecontroleerd.

`package.ps1` maakt en controleert `SmartTeacher.zip` met uitsluitend de expliciete releasebestanden. Zie [store/SUBMISSION.md](https://github.com/myTselectionPublic/SmartTeacher/blob/main/store/SUBMISSION.md) voor de vermelding, machtigingsverantwoording, reviewer-instructies en nog te regelen publicatiestappen. De repository bevat ook `AIGEN/SmartTeacher.md` met de volledige herbouwspecificatie en het historische verzoekarchief; ontwikkelbestanden worden niet verpakt.
