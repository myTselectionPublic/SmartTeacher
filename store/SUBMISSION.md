# SmartTeacher 2.0.0 — Chrome Web Store submission

This is the copy-and-paste submission kit. It does not publish the extension or deploy a website. Upload `SmartTeacher.zip`, not the repository or a ZIP of the whole folder.

## Store listing (Dutch)

**Name:** SmartTeacher

**Summary (also in manifest):** Werkt enkel voor leerkrachten! Voer snel punten in, bewaar vakcommentaren in Smartschool en exporteer het klasoverzicht.

**Suggested category:** Education, if available in the dashboard. **Language:** Dutch. **Price:** Free. **Initial distribution recommendation:** Unlisted pilot, then public after teacher validation. Publisher chooses countries and visibility.

**Detailed description:**

Werkt enkel voor leerkrachten! Tel snel en eenvoudig evalutatie punten per onderdeel, vraag en categorie met behulp van snelle toetsenbord ingave. Sla de punten en vakcommentaren (incl. punten per onderdeel) eenvoudig op in Smartschool in het gewenste rapport. Toon en exporteer het klasoverzicht per evaluatie of van alle vakken in tabel, grafiek en boxplot.

• Snel punten invoeren met h, j, k, l, m, ù en n, of een getal gevolgd door Enter.
• Score per vraag of fouten tellen per onderdeel, met bewerkbare aftrekken en numerieke invoer.
• Examenonderdelen, optionele subcategorieën en omrekening van punten instellen.
• Klasoverzicht als tabel, grafiek of boxplot, met gemiddelden, medianen en punten of percentages.
• Bestaande puntenevaluaties en beschikbare scores uit Smartschool laden.
• Vakcommentaar opbouwen met velden voor namen, punten en maxima.
• Commentaar voorlezen met een lokale Nederlandse systeemstem.
• Examenopbouw en back-ups bewaren als JSON. Resultaten exporteren naar CSV of Excel. Het klasoverzicht van alle vakken kun je opslaan als Excel of PDF. Ook vanuit Grafiek en Boxplot exporteer je de onderliggende tabel.

Voor je eigen klassen heb je een bestaande Smartschool-aanmelding en toegang tot Skore nodig. Open je aangemelde schooltab en klik op SmartTeacher. Je kunt de functies ook zonder schoolaccount proberen met fictieve voorbeeldgegevens.

Examens, punten en sjablonen worden lokaal bewaard in je browserprofiel. SmartTeacher heeft geen eigen backend, advertenties of analytics. Via Klasoverzicht kun je na bevestiging nieuwe evaluaties, definitieve onderdeelscores en vakcommentaar naar je Smartschool-omgeving sturen. Exporteren en kopiëren gebeuren op jouw verzoek. Maak regelmatig een JSON-back-up.

Voorlezen vereist een Nederlandse stem die de browser als lokaal meldt. Zonder geschikte lokale stem start het voorlezen niet.

SmartTeacher is een onafhankelijke extensie en is niet verbonden aan of goedgekeurd door Smartschool. Gebruik de extensie volgens de afspraken van je school. Raadpleeg het privacybeleid voor de gebruikte gegevens, opslag en verwijdering.

## Assets to upload

Extract `dist/SmartTeacher-2.0.0-store-kit.zip` first. Use the existing SmartTeacher listing and check that the dashboard version is lower than 2.0.0. Upload the inner `SmartTeacher.zip` as the extension. Replace the listing graphics separately in the order below. Use the Dutch summary and description above. Keep the verification record private.

| Field | File | Size |
| --- | --- | --- |
| Extension/store icon | `store-assets/store-icon-128.png` | 128×128 PNG, transparent padding |
| Small promotional tile | `store-assets/promo-440x280.png` | 440×280 PNG |
| Marquee | `store-assets/marquee-1400x560.png` | 1400×560 PNG |
| Screenshot 1: scoring | `store-assets/01-scoring-1280x800.png` | 1280×800 PNG |
| Screenshot 2: class overview | `store-assets/02-class-overview-1280x800.png` | 1280×800 PNG |
| Screenshot 3: comments | `store-assets/03-comments-1280x800.png` | 1280×800 PNG |
| Screenshot 4: percentage graph | `store-assets/04-graph-1280x800.png` | 1280×800 PNG |
| Screenshot 5: all-subject boxplots | `store-assets/05-subjects-1280x800.png` | 1280×800 PNG |

The original promotional artwork uses the extension icon, shortcut keys, a scored report and a feedback bubble. Screenshots show the actual interface in a fresh browser profile with fictional demo pupils, scores entered by keyboard and simulated school responses. Capture runs locally at 1600×1000 and 0.8 device scale. No school login, real pupil data or publishing action is involved. Rebuild with `npm run store:assets`.

### Wat is er nieuw in 2.0.0?

Voer punten of fouten in met het toetsenbord. Maak vakcommentaar met de voornaam en deelscores van elke leerling. Controleer je evaluaties en commentaren voordat je ze in Smartschool opslaat. Vergelijk de resultaten van een klas in een tabel, grafiek of boxplot. Via **Vak → Alle** bekijk je de resultaten voor alle vakken en download je de tabel als Excel of PDF.

## Privacy practices — ready-to-paste answers

**Single purpose:** Help teachers grade exams for their Smartschool classes, calculate results, produce class reports and feedback locally, and submit new evaluations, completed section scores and report comments to Smartschool after confirmation.

**scripting:** Execute a bundled RPC adapter inside the teacher's signed-in Smartschool tab. This reuses the site's existing authenticated session to load the teacher's navigation, roster, evaluation headings and available pupil scores. The five gradebook reads are supplemented by read-only class council access when Vak → Alle is selected. This reads the class dashboard, report list and selected report for each selected class. After explicit confirmation, saveEvaluation creates unpublished evaluations and saveGrade submits completed section scores to the selected school. The extension also reads report comment fields for conflict checks and uses saveType only for explicitly confirmed subject comments.

**storage:** Save exam definitions, scores, comment templates and selected exam in chrome.storage.local for persistence across workspace reloads. Keep tab connection state and the generated favicon in chrome.storage.session. No chrome.storage.sync is used.

**Host access (both Smartschool patterns):** Find the user's Smartschool tabs and execute those reads and confirmed submissions on the selected school's HTTPS origin. Schools have different subdomains under smartschool.be or smartschool.nl, so access is limited to these two services. The extension does not inspect unrelated websites or gather general browsing history.

**Remote code:** No. All executable code is bundled in the ZIP. Smartschool responses are processed as data. The class council dashboard and report markup are parsed in inert templates and only text and identifiers are used. There are no CDN scripts, remote libraries, eval or remote executable imports in the extension. Browser tooling remains outside the ZIP.

**Data usage:** Disclose personally identifiable information (names and teacher/pupil identifiers) and website content (rosters, class/course/report/evaluation information and imported pupil scores, class council results across subjects and locally entered exam results/comments). The extension discovers school tab URLs for its functionality; explain this limited URL handling if the dashboard asks about browsing information. It does not collect general browsing history, passwords, authentication tokens, financial/health data, private messages, location or interaction analytics. It reuses the existing school session for authenticated reads and teacher-confirmed evaluation, grade and report comment submissions. It does not extract cookies. Do not select a blanket “does not handle user data” answer: local processing must also be disclosed. Match the live dashboard definitions when selecting categories.

**Limited-use certifications:** Data is not sold or transferred to third parties outside the stated functionality; not used for unrelated purposes or creditworthiness/lending decisions. There is no developer collection endpoint. Exports and clipboard transfers are explicitly initiated by the teacher. Speech is restricted to local Dutch voices. The publisher must review and make the dashboard certifications.

**Privacy policy URL:** Host the exact `privacy.html` file at a publicly accessible HTTPS URL. The bundled extension URL is insufficient for the dashboard. For example, after explicitly enabling GitHub Pages for the intended public repository, the expected path would be `https://mytselectionpublic.github.io/SmartTeacher/privacy.html`. This URL has NOT been deployed or verified. An existing website is equally suitable. Test without signing in.

**Support/contact:** Supply your monitored publisher support email in the dashboard. The source remote is `https://github.com/myTselectionPublic/SmartTeacher`; confirm it is publicly accessible before using it as a website/support link. Its availability was not verified. Do not use a public issue for pupil information. No email address or publisher legal identity has been invented in this kit.

## Test instructions for the reviewer (English)

1. Install the uploaded extension and click its toolbar icon. With no Smartschool tab open, choose “Probeer met voorbeeldgegevens”. Alternatively, after opening the workspace append `?demo=1` to its extension app.html URL. No credentials are required for the demo. All five pupils are fictional.
2. Select a pupil and enter points using j (1), l (2), ù (3) or n (0); or type a number then Enter. Results update locally. X moves to the next pupil; Ctrl+Z undoes a scoring change.
3. Use “Vragen instellen” to inspect sections and the “Telwijze” selector; cancel to preserve the demo. For a separate trial choose “+ Nieuwe evaluaties”, add a section, select “Fouten tellen” and set maximum 10. Save the exam, then type 1,25 and Enter: this adds one deduction without advancing. Click a deduction to remove it; Ctrl+Z restores it. Tab or Space completes the section, including full marks when no deductions exist. Questions and deduction sections can coexist.
4. Use “Klasoverzicht” to inspect “Tabel”, “Grafiek” and “Boxplot”; switch points/percentages and select “Alle” in the chart score picker to compare sections and total.
5. Open “Vakcommentaar”, create a named template, choose “Alle velden invoegen”, then “Tekst opslaan”. Preview another pupil. Only complete score placeholders may be copied or spoken. The reader starts paused, supports manual previous/next navigation, and requires a local Dutch voice. No text is sent to an online voice.
6. “Exporteren” offers definition-only JSON, full backup JSON, class overview XLSX, feedback XLSX and detailed CSV. In Vak → Alle, Exporteren downloads the full loaded report tables with averages and medians as XLSX or PDF. Exports are generated on the device. Definition-only exports have no pupil scores.
7. Open “Privacy en gegevens verwijderen” in the roster sidebar to inspect the bundled privacy policy.
8. Live integration requires a teacher account with Skore access on a Smartschool school subdomain. The extension reuses that tab's existing login, reads the roster, evaluation headings and available pupil scores, and offers confirmed submission of new evaluations, completed marks and subject comments from Klasoverzicht. The demo does not validate live school integration. If full authenticated access is required by review, the publisher must arrange an authorized test environment with synthetic data; a real pupil account or personal school credentials must not be shared.

## Publisher actions still required

- Confirm publisher identity and monitored support email; register and verify the Chrome Web Store developer account.
- Host `privacy.html` at a public HTTPS URL and verify it signed out. Ensure the listing support channel named by the policy exists.
- Perform an authorized live school smoke test: correct roster, report selection, a fictional/practice exam, reload persistence, backup/export and import. Automated tests intercept school responses and do not establish live compatibility.
- Back up exams before moving from an unpacked installation to the store installation: IDs/storage may differ. Restore full backups under the same school/teacher/group/report context. Keep the old installation until checked.
- Review listing, images and privacy declarations, upload `SmartTeacher.zip`, choose audience/countries, paste reviewer instructions, then submit. Deferred publishing is recommended so approval does not automatically make it public.

## Sources checked while preparing this kit

- [Prepare the package](https://developer.chrome.com/docs/webstore/prepare)
- [Image specifications](https://developer.chrome.com/docs/webstore/images)
- [Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Local data handling still requires disclosure](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
- [Developer policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- [Upload and submit](https://developer.chrome.com/docs/webstore/publish)
