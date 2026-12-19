# SmartTeacher
Onafhankelijke Chrome-extensie voor leerkrachten die examens nakijken bij hun Smartschool-klassen. Laat toe om heel eenvoudig en snel de punten in te voeren van de verschillende onderdelen (en desgewenst per subcategorie) van een examen. Door gebruik te maken van sneltoetsen is het eenvoudig om de punten per vraag in te geven of de fouten per onderdeel te verminderen van het totaal. 

Ga naar [toepassingen](#belangrijkste-toepassingen), [installatie](#installeren-en-gebruiken), [gebruiksscenario's](#gebruiksscenarios), [alle functionaliteiten](#functionaliteiten-in-detail), [privacy](#opslag-privacy-en-verwijderen), [updates](#updates-en-overstappen-naar-de-web-store) of [ontwikkeling](#ontwikkelen-controleren-en-verpakken).

## Belangrijkste toepassingen

| Toepassing | Wat je ermee doet |
| --- | --- |
| Examens vraag per vraag nakijken | Leg de vraagmaxima vast en voer behaalde punten in met één toets of een getal. |
| Fouten aftrekken | Start bij het onderdeelmaximum en registreer elke aftrek afzonderlijk. |
| Vaardigheden beoordelen | Koppel vragen aan subcategorieën zoals Kennis of Toepassing en bereken afzonderlijke subtotalen. Zelfs als de vragen van verschillende subcategorieën door elkaar staan, kan een score per subcategorie eenvoudig opgeslagen worden; |
| Parallelklassen nakijken | Gebruik één examen voor de hele groep en filter op één klas of alle klassen. |
| Bestaande resultaten analyseren | Laad Smartschool-evaluaties met beschikbare scores en vergelijk ze in tabel, grafiek of boxplot. |
| Rapportfeedback voorbereiden | Combineer vaste tekst met leerlingnaam en scores; kopieer, beluister, exporteer of verstuur het resultaat. |
| Werk hergebruiken en bewaren | Deel examenopbouw zonder resultaten of maak een volledige JSON-back-up van één examen. |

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

## Gebruiksscenario's

### Een examen nakijken voor parallelklassen

1. Selecteer de groep, **Klas → Alle**, het vak en het rapport.
2. Kies **+ Nieuwe evaluaties**, geef het examen een naam en voeg een onderdeel Taal toe met **Score per vraag tellen**. Voeg vragen en maxima toe, eventueel met subcategorieën.
3. Voeg Vertaling toe met **Telwijze → Fouten tellen** en maximum 20. Beide telwijzen kunnen in hetzelfde examen voorkomen.
4. Kies **Examen opslaan** en selecteer de eerste leerling. Voer bij Taal de behaalde punten in.
5. Typ bij Vertaling bijvoorbeeld `1,25` en druk op Enter voor een aftrek van 1,25 punt. Druk op Tab zodra het onderdeel volledig is nagekeken, ook bij nul fouten.
6. Druk op **X** om naar de volgende leerling te gaan. Je kunt tussendoor sluiten en in dezelfde context verder werken.
7. Open **Klasoverzicht**. Vergelijk alle klassen samen of selecteer één klas. Maak een volledige JSON-back-up en exporteer desgewenst Excel.
8. Wil je de onderdelen met scores in Smartschool aanmaken, kies dan **Publiceer in Smartschool → Evaluaties** en controleer de bevestiging.

### Bestaande Smartschool-evaluaties analyseren

1. Selecteer groep, vak en het bijbehorende rapport of de periode.
2. Kies **Importeren → Evaluaties laden uit Smartschool**. De import opent als apart examen in het klasoverzicht.
3. Kies **Grafiek → Score → Alle** voor onderdelen en totaal per leerling, of **Boxplot** voor de spreiding binnen de geselecteerde klassen.
4. Wissel tussen punten en percentages en exporteer het overzicht als Excel.

Een lokale wijziging wordt niet automatisch teruggestuurd. De publicatieroute maakt nieuwe evaluaties en vult bestaande Smartschool-evaluaties niet aan.

### Gepersonaliseerd vakcommentaar maken

1. Kijk de gewenste scores na en open **Klasoverzicht → Vakcommentaar**.
2. Geef de tekst een naam. Schrijf een begroeting en voeg met **Veld invoegen** bijvoorbeeld Voornaam, Totaalscore en Totaalmaximum toe. **Alle velden invoegen** maakt een resultatenoverzicht.
3. Kies **Tekst opslaan** en selecteer de tekst bij **Standaard voor dit rapport**.
4. Selecteer verschillende leerlingen om de ingevulde tekst te controleren. Kopieer een tekst of kies **Voorlezen**.
5. Exporteer **Vakcommentaar per leerling** als Excel, of kies **Publiceer in Smartschool → Vakcommentaar**. Deze publicatieroute stelt teksten voor de hele groep voor, ook als je één klas bekijkt. Controleer leerlingen en vervangingen vóór je opslaat.

## Functionaliteiten in detail

### Verbinding en werkruimte

De werkruimte opent in een apart tabblad vanuit de extensie. Houd de aangemelde Smartschool-tab open in hetzelfde Chrome-profiel. **Verbinden** zoekt een bruikbare schooltab; na verbinding verschijnt **Verbonden** met een vernieuwingsicoon. Klik daarop om opnieuw te verbinden. Je hoeft in SmartTeacher geen wachtwoord in te voeren en hebt toegang tot Skore nodig.

Het extensie-icoon is grijs zonder schooltab, oranje met een open schooltab en oranje met blauwe rand na een geslaagde verbinding. De interface is Nederlandstalig. De demo gebruikt fictieve leerlingen, afzonderlijke opslag en biedt geen Smartschool-import of publicatie.

De school, leerkracht, groep, het vak en het rapport bepalen welke lokale examens je ziet. **Klas → Alle** toont de hele groep; één klas kiezen filtert dezelfde examens en resultaten. Leerlingen staan per klas gegroepeerd, met nakijkvoortgang. Zoeken filtert alleen de leerlingenlijst links, niet het klasoverzicht of de exports. Selecteer een leerling om vanuit het klasoverzicht terug te keren naar nakijken.

### Examens beheren en opbouwen

Een nieuwe live context begint leeg. Je kunt meerdere examens bewaren en wisselen via de examenselector. **+ Nieuwe evaluaties** opent een leeg ontwerp. **Vragen instellen** bewerkt het geselecteerde examen in een ontwerp; annuleren, sluiten of Escape bewaart de eerdere opbouw. Alleen **Examen opslaan** bewaart het ontwerp.

Elk onderdeel heeft een naam, optionele afkorting en datum, een telwijze en een maximum. Een afkorting verschijnt bijvoorbeeld als **Woordenschat (WS)**. Onderdelen kunnen in de editor afzonderlijk worden in- en uitgeklapt. Vragen krijgen automatisch nummers vanaf 1 binnen elk onderdeel; vraagteksten worden niet opgeslagen. Je kunt vragen en onderdelen toevoegen en verwijderen. Verwijderen van inhoud met scores vraagt bevestiging. Een vraagmaximum mag niet lager zijn dan een al behaalde vraagscore.

Met **Subcategorieën gebruiken** krijgt elke vraag van dat onderdeel een categorie. Via **Subcategorieën beheren** voeg je namen toe, hernoem je ze of verwijder je ongebruikte categorieën. Namen zijn gedeeld binnen het examen; berekeningen gebeuren afzonderlijk per onderdeel. Uitschakelen verwijdert bij opslaan de categorie-indeling en categoriemaxima van dat onderdeel, met behoud van de vraagscores.

Bij **Snelinvoer** zonder subcategorieën voegt elke maximumtoets meteen een vraag toe. Met subcategorieën druk je eerst op de maximumtoets en daarna op de categorieletter. De eerste tien categorieën gebruiken `A Z E R T Y U I O P` in lijstvolgorde. Met Taal als eerste en Cultuur als tweede categorie maakt `h a l z` twee vragen: 0,5 punt Taal en 2 punten Cultuur. Backspace wist het wachtende maximum; Escape of focusverlies stopt snelinvoer. Voor andere maxima en meer categorieën gebruik je de gewone invoervelden.

**Fouten tellen** heeft alleen een positief onderdeelmaximum in stappen van 0,5 en geen vragen of subcategorieën. Een wijziging van telwijze kan vragen, categoriemaxima en resultaten van dat onderdeel verwijderen en vraagt bevestiging. Annuleren van de editor behoudt het opgeslagen examen.

**Evaluatie verwijderen** verwijdert na bevestiging het lokale examen met scores en sjablonen voor alle klassen van de groep. Dit verwijdert geen gegevens uit Smartschool.

### Nakijken met het toetsenbord

Selecteer een leerling om bij de eerste onbeantwoorde vraag of onafgeronde foutentelling te beginnen. De blauwe markering wijst de actieve rij aan. Klik op een rij om haar opnieuw te bewerken. Je ziet voortgang, totaal en subtotalen per onderdeel en categorie.

| Toets | Score per vraag tellen | Fouten tellen |
| --- | --- | --- |
| `h` | 0,5 punt | Trek 0,5 punt af |
| `j` | 1 punt | Trek 1 punt af |
| `k` | 1,5 punt | Trek 1,5 punt af |
| `l` | 2 punten | Trek 2 punten af |
| `m` | 2,5 punten | Trek 2,5 punten af |
| `ù` | 3 punten | Trek 3 punten af |
| `n` | 0 punten | Geen actie |
| Getal + Enter | Sla op en ga naar de volgende vraag | Voeg een aftrek toe en blijf op dit onderdeel |
| Tab of spatie | Gewone toetsenbordbediening | Bevestig het onderdeel en ga verder |
| Pijltjes | Vorige/volgende rij, ook over onderdeelgrenzen | Hetzelfde; bevestigt het onderdeel niet |
| Backspace / Delete | Wis de score zonder wachtende invoer | Wis het onderdeelresultaat zonder wachtende invoer |
| Ctrl/Cmd+Z | Maak een puntentellingswijziging ongedaan | Herstel een aftrek, verwijdering of afronding |
| `x` | Volgende leerling | Volgende leerling |

Numerieke invoer met komma of punt verschijnt eerst als voorbeeld en wordt pas met Enter verwerkt. Backspace bewerkt het voorbeeld; Escape of Delete annuleert het. Een vraagscore ligt tussen nul en het vraagmaximum. Een aftrek is positief en ondersteunt maximaal vier decimalen; de resterende score daalt nooit onder nul.

Bij vragen schuift een geaccepteerde score automatisch door. Bij foutentelling blijft de selectie staan en zie je elke aftrek afzonderlijk. Klik op een bedrag om alleen die fout te verwijderen. **Bevestig foutentelling met Tab of spatie**, ook bij een foutloos onderdeel. Tot dan is het resultaat voorlopig. Opnieuw aftrekken van een afgerond onderdeel maakt het weer voorlopig. Nul is nagekeken; leeg is niet nagekeken.

Na de laatste vraag of het laatste bevestigde onderdeel volgt een geluidssignaal en een controlemelding. Je blijft bij dezelfde leerling. Gebruik **Vorige leerling**, **Volgende leerling** of X om te wisselen. Er wordt niet van de laatste naar de eerste leerling gesprongen. Ongeldige invoer geeft een melding en, wanneer beschikbaar, een waarschuwingsgeluid. Nakijksneltoetsen zijn uitgeschakeld tijdens typen in velden en in dialoogvensters.

### Omrekenen en totalen

Bij vraagonderdelen gebruikt een leeg **Maximum onderdeel** de som van de vraagmaxima. Een ingevuld maximum rekent evenredig om, rondt naar boven af op een halve punt en begrenst op dat maximum. Het ingestelde maximum moet een positief veelvoud van 0,5 zijn.

Voorbeeld: 7/12 omgezet naar 10 wordt **6/10**; 4/8 omgezet naar 5 wordt **2,5/5**. Het examentotaal is **8,5/15**, de som van de omgerekende onderdelen. Foutentelonderdelen tellen met hun resterende punten mee.

Elke gebruikte subcategorie kan per onderdeel een eigen maximum krijgen. Die omrekening staat los van het onderdeeltotaal: 2/3 omgezet naar 5 wordt **3,5/5**, zonder het examentotaal te veranderen. Dezelfde categorie in twee onderdelen houdt afzonderlijke subtotalen.

Onvolledige totalen zijn voorlopig. Scores strikt onder 50% worden rood zodra er een resultaat is; exact 50% en nog niet begonnen onderdelen krijgen die markering niet. Het overzicht blijft tijdens het nakijken in beeld op grotere schermen.

### Klasanalyse

De tabel toont resultaten per onderdeel en totaal, met optionele subcategoriekolommen. De grafiek vergelijkt leerlingen voor de gekozen score; **Alle** toont alle onderdelen plus totaal per leerling. Elke balk gebruikt het eigen maximum. Punten/percentages wijzigen de grafische weergave; tabel en Excel blijven punten tonen.

Een streepje betekent geen score, een sterretje voorlopig. Gemiddelde en mediaan gebruiken alleen volledig nagekeken resultaten voor de betreffende kolom, inclusief nul. Een leerling kan dus wel meetellen voor één onderdeel en nog niet voor het totaal. Bij **Alle** in de grafiek gelden de statistieken bovenaan voor het totaal.

De boxplot groepeert volledig nagekeken scores per onderdeel en voor het totaal. Hij toont aantallen, minimum, kwartielen, mediaan, maximum en uitklapbaar **Alle scores**, inclusief herhalingen. De lijnen lopen tot waarnemingen binnen 1,5 interkwartielafstand; oranje stippen zijn uitschieters. Alle analyses volgen het klasfilter.

### Commentaarsjablonen, kopiëren en spraak

Via **Vakcommentaar** beheer je meerdere benoemde teksten per examen. Namen moeten uniek zijn; naam en tekst mogen niet leeg zijn. Je kunt teksten bewerken, opslaan en na bevestiging verwijderen. Bij **Standaard voor dit rapport** kies je één opgeslagen tekst of geen standaard. De standaard hoort bij het lokale examen; het doelrapport volgt de selectie in het hoofdvenster.

**Veld invoegen → Invoegen** plaatst op de cursorpositie een voornaam, score of maximum per onderdeel/subcategorie, of examentotaal/-maximum. **Alle velden invoegen** maakt een begroeting en resultatenoverzicht. Bijvoorbeeld:

```text
Dag {{Voornaam}},
Je behaalde {{Totaalscore}} op {{Totaalmaximum}}.
```

Gebruik de veldknoppen om scorevelden correct te koppelen. De leerlingkeuze toont dezelfde tekst met andere leerlinggegevens; je wijst geen aparte sjablonen per leerling toe. De kopieerknoppen kopiëren de oorspronkelijke sjabloontekst of het ingevulde voorbeeld. Ontbrekende scores of vervallen velden worden gemarkeerd; een onvolledig voorbeeld kan niet via de voorbeeldknop worden gekopieerd of voorgelezen.

**Voorlezen** gebruikt de opgeslagen standaardtekst en opent gepauzeerd bij de geselecteerde leerling. Kies **Afspelen / Pauzeren**. Handmatig wisselen stopt de spraak en blijft gepauzeerd. Na volledig afspelen leest Enter de volgende leerling voor; aan het einde sluit Enter de lezer. Sluiten stopt de spraak. Zonder lokale Nederlandse stem verschijnt een melding; installeer dan een Nederlandse systeemstem en probeer opnieuw. Er is geen online terugvalstem.

### Bestandsimport en exports

Kies **Exporteren → Kopiëren naar een andere groep of een ander rapport**. Kies de groep en het vak, selecteer het doelrapport of de periode en klik op **Kopiëren**. De kopie staat klaar zodra je die bestemming opent. Het bronexamen blijft open. Klassen binnen dezelfde groep delen hun examen voor hetzelfde vak en rapport.

Voor een ander browserprofiel kies je **Exporteren → Examenopbouw en vakcommentaar**. Open de bestemming en laad het JSON-bestand via **Importeren → Examenopbouw of back-up importeren**. Beide routes nemen de vragen, instellingen, sjablonen, invulvelden en standaardtekst mee. Leerlingkoppelingen en scores blijven achter.

**Importeren → Examenopbouw of back-up importeren** accepteert SmartTeacher-JSON van versie 1, maximaal 5 MB. Elke import maakt een apart examen met **(import)** achter de naam. Een opbouwbestand bevat geen resultaten. Een volledige back-up herstelt scores alleen in dezelfde school-/leerkracht-/groeps-/vak-/rapportcontext, inclusief ondersteunde oudere contextsleutels. In een andere context blijft alleen de opbouw met sjablonen over; de oorspronkelijke back-up en bestaande examens blijven bestaan.

| Keuze onder **Exporteren** | Inhoud | Bereik |
| --- | --- | --- |
| **Kopiëren naar een andere groep of een ander rapport** | Lokale kopie van opbouw en vakcommentaar | Andere groep, ander vak of ander rapport binnen SmartTeacher |
| **Examenopbouw en vakcommentaar** | JSON met onderdelen, vragen, categorieën, datums, maxima, sjablonen en standaardtekst; zonder scores of leerlingkoppelingen | Geselecteerd examen, herbruikbaar in een andere groep of een ander rapport |
| **Volledige back-up** | JSON met opbouw, sjablonen, contextsleutel en scores | Geselecteerd examen met **alle klassen in de groep**, ook onder een klasfilter |
| **Klasoverzicht in Excel** | XLSX met scores, maxima, optionele subcategorieën, gemiddelde en mediaan | Geselecteerde klas(sen) en instelling **Subcategorieën tonen** |
| **Vakcommentaar per leerling** | XLSX met klas, leerling, gekozen tekst, status en ingevuld commentaar | Geselecteerde klas(sen); onvolledige teksten krijgen een status en een leeg tekstveld |
| **Resultaten per leerling** | CSV met puntkomma's, vraagscores of onderdeelaftrek, subtotalen, maxima, datums, categorieën, totaal en voortgang | Geselecteerde klas(sen), onafhankelijk van de subcategorieweergave |

Exports worden lokaal gemaakt. Excel blijft een tabel wanneer je een grafiek of boxplot bekijkt. CSV en Excel kun je niet als back-up importeren. Een volledige back-up betreft één geselecteerd examen; exporteer elk belangrijk examen afzonderlijk. Opbouwbestanden bevatten wel jouw vrije tekst, dus controleer sjablonen vóór je ze deelt.

### Controle vóór schrijven naar Smartschool

De twee publicatieroutes zijn hierboven bij **Installeren en gebruiken** beschreven. Houd SmartTeacher en de Smartschool-tab open tijdens het versturen. De naam **Publiceer in Smartschool** betekent bij evaluaties dat er **niet-gepubliceerde** evaluaties worden aangemaakt; ze worden niet meteen zichtbaar voor leerlingen.

Het klasbereik verschilt per actie:

| Actie | Bereik en bestaande gegevens |
| --- | --- |
| Evaluaties laden | Leest evaluaties en beschikbare scores van de hele groep; maakt een apart lokaal examen |
| Evaluaties aanmaken | Maakt evaluaties voor de hele groep, maar verstuurt alleen definitieve onderdeelscores van de geselecteerde klas(sen); vult bestaande evaluaties niet aan |
| Publiceer → Vakcommentaar | Gebruikt de standaardtekst voor de hele groep; geldige teksten zijn aangevinkt, inclusief vervangingen |
| Vakcommentaar → Opslaan in Smartschool | Gebruikt de gekozen opgeslagen tekst en het klasfilter; bestaande teksten staan standaard uit |

Onderdelen zonder positief geheel maximum worden bij evaluatiepublicatie overgeslagen: een lokaal toegestaan maximum van bijvoorbeeld 7,5 is dus niet geschikt voor deze route. Onvolledige en te lange vakcommentaren worden overgeslagen. Controleer de doelcontext, geselecteerde leerlingen en vervangingen voordat je bevestigt. Bij een onderbreking stopt het versturen; controleer in Skore wat al is opgeslagen. Er is geen automatische herhaling of herstel van vervangen schoolteksten en SmartTeacher kan schoolwijzigingen niet ongedaan maken.

## Opslag, privacy en verwijderen

Examens, punten, omrekeninstellingen en sjablonen worden automatisch bewaard in `chrome.storage.local` van dit Chrome-profiel. Sluiten van het tabblad wist ze niet. Tijdelijke verbindingsgegevens staan in sessieopslag; de demo gebruikt afzonderlijke lokale websiteopslag. Er is geen Chrome Sync, ontwikkelaarsbackend, reclame of analytics.

Bij verbinden leest SmartTeacher onder meer school-/leerkrachtgegevens, klaslijsten en de puntenboekindeling via de aangemelde schooltab. Evaluaties en scores worden bij de expliciete import gelezen. Bij het controleren van vakcommentaar worden bestaande rapportteksten gelezen. Schrijven gebeurt na de betreffende bevestiging. De extensie vraagt `scripting`, `storage` en toegang tot Smartschool-subdomeinen in België en Nederland.

Bewaar exports en klembordteksten volgens je schoolafspraken: ze kunnen persoonsgegevens bevatten. Verwijderen van de extensie via `chrome://extensions` wist de opslag van die installatie. Exports, gedeelde kopieën en gegevens in Smartschool beheer je afzonderlijk. Eventuele oude klasrecords van vóór een opslagmigratie kunnen na het verwijderen van één examen achterblijven. Zie het volledige [privacybeleid](privacy.html).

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

`package.ps1` maakt en controleert `SmartTeacher.zip` met precies 18 bestanden: `manifest.json`, `background.js`, `toolbar.js`, `icon.js`, `bridge.js`, `core.js`, `comments.js`, `excel.js`, `app.html`, `app.js`, `styles.css`, `privacy.html`, `README.md`, `LICENSE` en `icons/icon-16.png`, `icons/icon-32.png`, `icons/icon-48.png`, `icons/icon-128.png`. Het script toont de SHA-256-hash; `npm run release:verify` controleert ook CRC's en exacte overeenkomst met de bronbestanden.

De werkruimte zit in `app.html`, `app.js` en `styles.css`; berekeningen en validatie in `core.js`, commentaar en spraak in `comments.js`, en XLSX-generatie in `excel.js`. `background.js` en `bridge.js` verzorgen de schoolverbinding, `toolbar.js` en `icon.js` de verbindingsiconen. `tests/` en `tools/` bevatten controles en ontwikkelhulpmiddelen. De repository bevat ook voorbeeldopbouw in `examen-import.json` en `ExamenOpbouw/`.

`AIGEN`, `AGENTS.md`, tests, tools, dependencies, storebestanden en voorbeeldexamens horen niet in de extensie-ZIP. Zie [store/SUBMISSION.md](https://github.com/myTselectionPublic/SmartTeacher/blob/main/store/SUBMISSION.md) voor de vermelding, machtigingsverantwoording, reviewer-instructies en nog te regelen publicatiestappen. `AIGEN/SmartTeacher.md` bevat de volledige herbouwspecificatie en het historische verzoekarchief.
