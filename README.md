# SmartTeacher
Onafhankelijke Chrome-extensie voor leerkrachten die examens nakijken bij hun Smartschool-klassen. Tel punten met Belgische AZERTY-sneltoetsen, bekijk klasstatistieken, maak vakcommentaar en exporteer JSON, CSV of Excel. SmartTeacher is geen officieel Smartschool-product.

## Installeren en gebruiken

Gebruik Chrome 120 of hoger. Voor lokale installatie: pak `SmartTeacher.zip` uit naar een vaste map, open `chrome://extensions`, schakel Ontwikkelaarsmodus in en kies **Uitgepakte extensie laden** bij de map met `manifest.json`.

Open je aangemelde Smartschool-tab, klik op SmartTeacher en kies richting/groep, klas, vak en rapport. Begin met **+ Nieuwe evaluaties** of **Importeren**. Zonder schoolaccount kun je **Probeer met voorbeeldgegevens** kiezen. Gebruik h/j/k/l/m/ù/n voor 0,5/1/1,5/2/2,5/3/0 punten, of een getal gevolgd door Enter. X gaat naar de volgende leerling.

Via **Klasoverzicht → Publiceer in Smartschool → Evaluaties** controleer je de school, de groep, de periode en de onderdelen. Pas na **Aanmaken en scores versturen** maakt SmartTeacher per onderdeel een niet-gepubliceerde evaluatie aan voor de hele groep. Kies **Alle** voor alle klassen of één klas voor alleen haar scores. Alleen volledig nagekeken onderdeelscores gaan mee, inclusief nul. Zonder datum geldt vandaag. Een bestaande naam op dezelfde datum en onderdelen zonder positief geheel maximum worden overgeslagen. Controleer na een onderbreking in Skore welke scores nog ontbreken. SmartTeacher vult bestaande evaluaties niet aan.

Kies **Klasoverzicht → Publiceer in Smartschool → Vakcommentaar** om de standaardtekst in te vullen voor alle leerlingen van de groep, ook als je één klas bekijkt. Alle geldige teksten zijn aangevinkt. De bevestigingsknop vermeldt hoeveel bestaande teksten worden vervangen. Vink een leerling uit om de huidige tekst te behouden. Zonder standaardtekst of gekozen rapport opent eerst de teksteditor. Je kunt ook via **Vakcommentaar → Opslaan in Smartschool** een andere opgeslagen tekst kiezen. Bij **Standaard voor dit rapport** kies je de tekst. Het doelrapport volgt de selectie in het hoofdvenster. Een periode wordt alleen automatisch gekoppeld als er precies één bijbehorend rapport is. Bekijk de ingevulde tekst per leerling en bevestig met **Vakcommentaar opslaan**. Bij rechtstreeks opslaan vanuit de teksteditor geldt het klasfilter en staan bestaande teksten standaard uit. Onvolledige en te lange teksten worden overgeslagen. Controleer bij onderbreking in Smartschool welke teksten al zijn opgeslagen.

SmartTeacher bewaart examens en scores lokaal in dit browserprofiel. Maak regelmatig een volledige JSON-back-up via **Exporteren**. **Examenopbouw** bevat geen resultaten; CSV en Excel zijn rapporten. Voorlezen vereist een lokale Nederlandse systeemstem en kiest geen online terugvalstem. Zie [privacy en gegevens verwijderen](privacy.html).

Kies in **Vragen instellen** per onderdeel de **Telwijze**. Bij **Score per vraag tellen** vul je per vraag een maximum en eventueel een subcategorie in. Bij **Fouten tellen** stel je alleen het onderdeelmaximum in. Met **h, j, k, l, m, ù** trek je telkens **0,5, 1, 1,5, 2, 2,5 of 3** punten af, tot minimaal nul. Je kunt ook een positief getal typen, bijvoorbeeld **1,25** of **4.5**, met maximaal vier decimalen. Druk op **Enter** om de aftrek toe te voegen en meteen de volgende fout in te voeren. Met **Ctrl+Z** maak je de laatste stap ongedaan. Druk op **Tab** of **spatie** om af te ronden en naar het volgende onderdeel te gaan. Doe dit ook zonder fouten om het maximum toe te kennen.

Onder **Fouten tellen** zie je elke aftrek apart. Klik op een bedrag om alleen die fout te verwijderen. **Ctrl+Z** zet de fout terug. Bij oudere resultaten zie je de eerder opgeslagen totale aftrek als één bedrag.

**+ Nieuwe evaluaties** opent een leeg ontwerp. Kies **Onderdeel toevoegen** en vul de naam in. Standaard voegt elke maximumtoets bij **Snelinvoer** meteen een vraag toe. Vink **Subcategorieën gebruiken** aan voor de onderdelen waarin elke vraag een subcategorie nodig heeft. Bovenaan verschijnt dan **Subcategorieën beheren**. Alleen in die onderdelen druk je na het maximum op de categorieletter. Het examen wordt pas bewaard wanneer je **Examen opslaan** kiest.

Kies **Importeren** en daarna **Evaluaties laden uit Smartschool** of **Examenopbouw of back-up importeren** (JSON). Bij een Smartschool-import opent het klasoverzicht. SmartTeacher maakt voor het gekozen vak en rapport een apart examen met één onderdeel **Fouten tellen** per puntenevaluatie. Naam, afkorting, datum en maximum worden overgenomen. SmartTeacher laadt ook de beschikbare scores voor de hele groep. Bij 7,25/10 zie je één aftrek van 2,75 punten. Een nul telt als nagekeken, de maximumscore heeft geen aftrek en ontbrekende scores blijven leeg. Is de rapportperiode niet eenduidig, selecteer dan de bijbehorende periode bij **Rapport / periode** en laad opnieuw.

In **Klasoverzicht** kies je **Tabel**, **Grafiek** of **Boxplot**. In de grafiek kun je resultaten vergelijken per leerling. Kies bij **Score** het totaal, een onderdeel of een zichtbare subcategorie. Met **Alle** zie je per leerling alle onderdelen en het totaal in één grafiek. Elke balk gebruikt het eigen maximum. Het gemiddelde en de mediaan bovenaan gelden voor het totaal. Met **Punten** en **Percentage** wissel je de weergave van de scores, het gemiddelde en de mediaan. Percentages worden afgerond op maximaal één decimaal. De balken tonen het percentage per leerling. Onder 50% is de balk rood. Een sterretje duidt een voorlopige score aan en een streepje een ontbrekende score. Gemiddelde en mediaan gebruiken alleen volledig nagekeken resultaten. Excel behoudt de tabelweergave.

**Boxplot** toont de spreiding van alle volledig nagekeken scores voor de geselecteerde klassen, per onderdeel en voor het totaal. Kies punten of percentages. De blauwe rechthoek loopt van het eerste tot het derde kwartiel. De donkere lijn geeft de mediaan aan. Oranje stippen markeren uitschieters. Onder **Alle scores** zie je ook hoe vaak dezelfde score voorkomt.

## Updates en overstappen naar de Web Store

Zie je na een update alleen de onderdelen zonder punten? Laad de extensie opnieuw via `chrome://extensions`, sluit het oude SmartTeacher-tabblad en open SmartTeacher opnieuw vanuit Smartschool. Kies opnieuw **Importeren** en **Evaluaties laden uit Smartschool**. Dit maakt een nieuw examen en laat eerder geïmporteerde examens ongemoeid. Kies **Alle** om de hele groep te bekijken.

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
npm run release:verify
```

Optioneel: stel `PUPPETEER_MODULE` in op een bestaande installatie en `BROWSER_PATH` op een geschikte Chromium-/Edge-browser. Voor een bestaande browser kun je vóór installatie `$env:PUPPETEER_SKIP_DOWNLOAD='true'` instellen. Browsertests gebruiken fictieve gegevens of onderschepte antwoorden; echte schooltoegang moet afzonderlijk worden gecontroleerd.

`package.ps1` maakt en controleert `SmartTeacher.zip` met uitsluitend de expliciete releasebestanden. Zie [store/SUBMISSION.md](https://github.com/myTselectionPublic/SmartTeacher/blob/main/store/SUBMISSION.md) voor de vermelding, machtigingsverantwoording, reviewer-instructies en nog te regelen publicatiestappen. De repository bevat ook `AIGEN/SmartTeacher.md` met de volledige herbouwspecificatie en het historische verzoekarchief; ontwikkelbestanden worden niet verpakt.
