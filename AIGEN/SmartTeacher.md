# SmartTeacher | Rebuild instructions for a future AI

Project **SmartschoolLeerkrachten** · 17 December 2026 · Manifest 1.2.4 · The source of truth is the SmartTeacher project working tree, including comment templates, speech playback and exports. Keep this guide current alongside every plugin change. The standalone sample import is reconstructed from the table at the end. This document contains the final requirements, the implementation details needed for compatibility, test commands, and the original user prompts and exam data.

## Start here

Give a coding model this entire Markdown file and the following prompt. A clean folder is sufficient for a functional rebuild. For an exact historical copy, retain the original sources and assets too.

> Build the complete SmartTeacher Chrome extension in this workspace. Treat the final requirements and scoring decisions below as authoritative. Read the historical prompts as background. Later corrections supersede earlier behavior. Implement the working application, sample import, tests, installation instructions and ZIP. Run the tests and verify the ZIP. Keep existing exams compatible. Use fictional pupils in tests. Report any gaps and distinguish browser simulations from a real school session. If the original files are available, inspect them before editing and preserve unrelated changes. Do not require a real login or a HAR to build or test the demo.

## 1. Final user requirements

### Session, identity and navigation

- Name the extension, toolbar and workspace **SmartTeacher**. Earlier screenshots and messages may call it Examenteller. Use a Dutch interface for Belgian teachers.
- Reuse the teacher's signed-in Chrome tab on the school's own subdomain, for example `https://ruusbroec.smartschool.be/`. Open a full workspace in a separate tab. Keep the source tab open. Provide **Verbinden** to retry. Once connected, change it to a blue **Verbonden** button with a refresh icon and reconnect on click. Discover an available school tab again if the old ID is stale.
- Use the Smartschool white S on gray when no school tab exists, orange when one is open, orange with a blue border after a successful connection. The workspace favicon must match the toolbar on initial load, changes and reload.
- Offer **Richting / groep**, **Klas**, **Vak**, **Rapport / periode**. Default Klas to **Alle** (internal value `all`) within the selected group. Also allow a single class. Share an exam and its results across classes in that group for the same subject and report. Switching class filters the roster without creating a separate exam.
- Sort class names naturally in Dutch, e.g. 3GRLA4 before 3GRLA5. Group pupils under a single class heading in both the left roster and Klasoverzicht. Preserve Smartschool's order within a class. Include search, individual progress, clear selection and a link to Klasoverzicht above the list.

### Exams and the editor

- Start a fresh live context with **no exam and no dummy questions**. Offer **Nieuw examen** and **Importeren**. Support multiple saved exams and an explicit fictional demo. **Examen verwijderen** must ask for confirmation naming the exam and explaining that all its scores across the group's classes will be removed. Cancel leaves everything intact.
- Edit a draft in a modal. Put the editable exam name inline before **Vragen instellen** in the heading. Cancel or close discards draft edits. Keep the category chips in the header and the actions and **Annuleren** and **Examen opslaan** visible while the question list scrolls. Match dropdown and button heights. Allow each section to collapse or expand independently. Reveal invalid fields even in collapsed sections.
- Define categories per exam. Add, rename, and remove unused names. Prevent blank or duplicate categories. Use a real select dropdown per question. Update assignments and any category maxima on rename.
- Define ordered sections that correspond to Smartschool evaluations. Give each a name, optional **Afkorting** (string `abbreviation`), optional date and optional converted maximum. Trim names and abbreviations. Use “Woordenschat (WS)” when an abbreviation exists and the name alone otherwise. Show that label in the collapsible summary, scoring header, class table and workbook. The collapsed summary includes the date as DD/MM/YYYY if set, question count and effective maximum. Each question stores a stable ID, positive raw maximum and selected category. Never store or display question wording or editable question labels. Derive numbering from order, **restarting at 1 in every section**. Preserve score identity when renumbering. Allow adding and removing questions and sections, with confirmation before removing scored content. Block maxima below existing scores.
- Provide **Snelinvoer** per section. While focused, accept a positive maximum key from the table below, then a category key in exam list order **A Z E R T Y U I O P**. Append one question and immediately await the next pair. Keep category names visible. Only while quick entry is active, show the category key badges and that section's maximum legend, pending maximum and next number. Toggle **Snelinvoer** to **Stop snelinvoer** with aria-pressed. On hover or keyboard focus, expose a linked tooltip explaining the two keystrokes, the J then A example, repetition and Escape. Example with Taal then Cultuur, `h a l z` creates 0,5 Taal and 2 Cultuur. Backspace resets the pending pair. Escape or focus loss stops quick setup. Keep manual controls available for other maxima and categories beyond ten.

### Scoring

Choose a pupil and highlight the first unanswered question. Clicking a question lets the teacher revisit it. Use Belgian AZERTY `event.key` values.

| Key | Actual points | Editor maximum |
| --- | ---: | ---: |
| h | 0,5 | 0,5 |
| j | 1 | 1 |
| k | 1,5 | 1,5 |
| l | 2 | 2 |
| m | 2,5 | 2,5 |
| ù | 3 | 3 |
| n | 0 | unavailable |

- Each score shortcut replaces the selected score and advances one question, including across section boundaries. On accepting the last question of the entire exam via shortcut or Enter, play an ascending chime and show a review message. Remain on that pupil and question. This cue follows the last question’s position even if earlier answers are missing. Zero is answered. A blank is unanswered.
- Also allow direct numeric entry on the active question, including Shift digits on AZERTY, decimal comma or point and multi-digit values. Preview without saving until Enter, then validate, save and advance. Backspace edits the preview. Escape/Delete discards it. Clear pending input when changing context. Omit the old **Score geselecteerde vraag** panel.
- Without pending text, arrows move between questions, Backspace/Delete clears a score, Ctrl/Cmd+Z undoes a scoring change. **X** and **Volgende leerling** move to the next pupil, resuming at the first unanswered question. Provide a previous-pupil control. No wrapping at the last pupil. Show the key guide and keep the active question visible.
- Ignore held keys, composition, unrelated modifier combinations and scoring shortcuts while typing in fields, editing an exam or viewing Klasoverzicht. Keep editor quick entry separate.
- On a submitted invalid score (non-numeric, negative, nonfinite or above maximum) or an attempt to advance past the last pupil, play a short descending double beep and show a message. Preserve the score and selection. Provide visual feedback even when sound is blocked.
- Anchor dismissible toasts at the top right (16 px inset) so the score entry area stays visible. Allow clicks through the stack except on close buttons. Auto-dismiss routine messages, including pupils loaded. Keep errors and warnings visible until addressed or dismissed. Prevent routine score messages from masking a failed save.

### Conversion and class overview

The user explicitly chose **category maxima separately within each onderdeel** and **the sum of converted section scores for the overall exam total**.

1. For each section and each category within it, independently sum earned raw points and raw question maxima. Keep answered and question counts.
2. With no override, retain raw precision. With a target maximum M, compute `earned / rawMaximum × M`, round **up** to the next half point and cap at M. Validate M as a positive multiple of 0.5. Avoid rounding an exact half upward due to floating-point noise. Never divide by zero.
3. Example with 7/12 scaled to 10 gives 6/10. A second section of 4/8 scaled to 5 gives 2,5/5. Overall 8,5/15. Category conversions are independent. If the first section contains a category with 2/3 scaled to 5, show 3,5/5 there without changing 8,5/15.
4. Show current pupil progress, section and category subtotals and the exam total. Mark partial totals provisional. Group the **Per categorie** breakdown by section. Keep identically named categories in separate sections distinct.
5. **Klasoverzicht** is a separate workspace view linked above the roster. Selecting a pupil returns to scoring. Use one vertical scroll area and horizontal access for wide tables. Show pupils grouped by class, section scores and maxima, total and a toggle for per-section category columns. Distinguish blank, partial and completed cells. Show **Gemiddelde**, **Mediaan** and completed counts per column for the selected population. Include only completed results for that column, including zero. For an even count average the two middle values. Use a dash when no completed values exist.

### Feedback and speech

- Keep **Overzicht** visible while scrolling through long exams on desktop. In the individual overview, overall score and class table, mark any answered score below 50% in red, including provisional results. Leave blanks and exactly 50% unmarked.
- Place **Vakcommentaar** beside the **Klasoverzicht** title. Open a modal for named templates per exam. Create, edit, save and confirm deletion. Require unique names and nonblank text. Put **Tekst opslaan** beside **Verwijderen**. Confirm before discarding edits. Default to the first saved template initially. Allow choosing a different exam default or none. The pupil selector previews the same template with different data. Do not offer per-pupil template assignments.
- Insert placeholders at the caret. **Alle velden invoegen** adds a greeting with {{Voornaam}}, sections in order with earned/maximum pairs, indented category pairs only when a section has multiple categories, and the exam total. Preserve line breaks. The individual field picker still includes single categories. Offer hover and keyboard-accessible copy controls for the raw template and the rendered preview separately. Provide a manual copy fallback.
- Store optional exam.comments as `{templates:[{id,name,body,fields}],defaultId,choices:{}}`. Keep choices for compatibility only. Store used score fields as `{token,sectionId,category,key}` with key scored or max. Omit category for section fields and both identifiers for exam totals. Use {{Score · 1. Taal}}, {{Maximum · 1. Taal / Kennis}}, {{Totaalscore}} and {{Totaalmaximum}}. Bind to stable section IDs, regenerate labels on rename or reorder and update category references on rename. Extract first name after any roster number and surname comma. Use converted totals. Maxima may be available before grading finishes. Require all answers for each requested actual score. Mark unresolved fields and block incomplete preview copying and playback.
- **Voorlezen** opens a second dialog paused on the preview pupil, using the saved default. Display pupil, progress, template, text and status. Provide icon-plus-text previous and next controls, and a single play/pause button. Manual navigation cancels speech and stays paused. On speech completion wait for Enter to play the next pupil. At the end Enter closes the reader. Ignore repeated Enter, avoid double activation on buttons and stop speech on close. Use browser speech synthesis, preferring local nl-BE then another Dutch voice. Read 16/20 as “zestien op twintig”, handle decimals and preserve dates. Handle missing text, unsupported speech and playback failures visibly.

### Exporteren and Importeren

Use one **Exporteren** toolbar button next to **Importeren**. Disable export while loading or without an exam. Show a modal with the exam name and five choices in this order. Each option shows a title, format and short Dutch explanation. Show the selected class scope for all result files and the subcategory setting for Excel. Choosing an option downloads one file and closes the modal. Close or Escape cancels. Suppress scoring keys while the dialog is open.

| Choice | Format and suggested filename | Contents |
| --- | --- | --- |
| Examenopbouw en vakcommentaar | JSON · `<exam>-examenopbouw.json` | Reusable definition with templates and default, no student identifiers, scores or context key |
| Volledige back-up | JSON · `<exam>.json` | Definition, comment templates, original context key and scores of **all classes in the group**, even under a single-class filter |
| Klasoverzicht in Excel | XLSX · `<exam>-<scope>-klasoverzicht.xlsx` | Current class selection and **Subcategorieën tonen** setting, including statistics. Disable when the roster is empty |
| Vakcommentaar per leerling | XLSX · `<exam>-<scope>-vakcommentaar.xlsx` | Selected classes, one row per pupil. Disable without pupils or saved templates |
| Resultaten per leerling | CSV · `<exam>-<scope>.csv` | Detailed question results for the selected population, independent of the subcategory toggle |

Use the group name for **Alle** and the selected class name otherwise. Search only filters the left list. Sanitize reserved filename characters and release temporary download URLs. JSON files are importable. CSV and XLSX are reports. All files are generated locally.

## 2. Compatibility details from the working implementation

These are implementation choices and observations from the current files and original capture. Preserve them for a compatible rebuild. The capture is historical evidence. Live school access was not verified in the automated tests.

### Deliverables

Use dependency-free HTML, CSS and JavaScript ES modules. Target Chrome Manifest V3, minimum Chrome 120 for the original build. Provide these files at the extension root.

| File | Responsibility |
| --- | --- |
| manifest.json | SmartTeacher, action, module service worker, permissions `scripting`, `storage`, host access `https://*.smartschool.be/*` and `https://*.smartschool.nl/*` |
| background.js, bridge.js | Tab discovery, trusted extension-page messages, read-only RPC in the original tab |
| toolbar.js | Icon rendering, tab events and session state |
| app.html, app.js, styles.css | Dutch workspace, selectors, roster, editor, score entry, class overview, persistence, sound and toasts |
| core.js | Pure parsing, validation, score calculations, statistics and CSV |
| comments.js | Template editor, placeholder insertion, clipboard and Dutch speech reader |
| excel.js | Generate both the comment workbook and Klasoverzicht XLSX in the browser from the same data as the on-screen table |
| README.md, package.ps1, package.json | Install, update and test instructions, ZIP packaging, ES module and test script |
| tests/core.test.js, tests/comments.test.js, tests/bridge.test.js, tests/browser.mjs, tests/extension.mjs, tests/har.mjs | Unit, browser, unpacked extension and optional capture checks |
| examen-import.json | Standalone template generated from the source table below |

Keep the existing license and exclude HARs, test data, node_modules, development files and AIGEN from the distributable. Use a Smartschool-style white and light gray workspace, Segoe UI, orange logo background #ff520e, blue accents #0067ad, top selectors, left pupil list, central question groups, right summary and bottom shortcut strip. Adapt to narrower screens. Provide visible focus, accessible labels and status messages. Typical toast timing is 3 seconds or 6 for long messages. Use Web Audio with a short gain envelope for each note. Start at 660 Hz, switch after 120 ms to 440 Hz for errors or 880 Hz for a successful last question, and stop at 230 ms.

### Smartschool adapter

- On toolbar click, prefer the active matching tab, else the most recently active matching tab. Open `app.html?source=<tabId>`. Re-query on **Verbinden**. Without a school tab, show instructions and demo access. Only accept internal messages from the extension's app page.
- Use `chrome.scripting.executeScript` in the source tab's MAIN world with a self-contained function. Validate HTTPS and the actual Smartschool hostname boundary. Use JSON-serializable arguments. **Pass null for the unknown teacher on the first call**. Passing undefined caused the original false “tab closed” error. Distinguish missing tab, site permission, expired login, transport and malformed responses.
- POST to `/modules/Skore/backend/gradebook/rpc.php` on that tab's origin with `credentials: 'same-origin'`, URLSearchParams form fields and a 25-second timeout. Set `rpc_method` to the method, `rpc_params` to the JSON array string, `rpc_requestType` to `requestData`, and `rpc_sessionobj` to JSON with `requestSource: "skore-web"` and `client_epoch` in Unix seconds. After user discovery add `teacher` and `restriction: 0`. Require successful HTTP, valid JSON, no error, a valid session and a result.
- Use only these reads. IDs come from live responses. Keep ID types as received where possible.

| Method | Parameters in order | Use |
| --- | --- | --- |
| getSessionUser | `[]` | Positive teacher ID |
| getNavigation | `[teacher, 0]` | currentWorkyear and navigation tree |
| init | `[[courseID], [ownerID], teacher, [modelID, groupID], 0, 0]` | Roster, periods, reports |
| getEvaluations | `[periodID, teacher, [courseID], groupID, 0, [modelID, groupID]]` | Period only. Use numeric non-formula head entries to suggest section names from title and abbreviations from abbreviation, abbr or shortname when explicitly creating an exam |
| getReportsResults | `[[modelID, groupID], [courseID], reportID, teacher]` | Observed read, optional. A report can be selected without downloading existing grades |

Walk `result.navigation` and nested children. Read node.raw or decoded crum.path split on » for year, group and class. For each node.data entry, read coursename and entry.data fields modelID, groupID, classID, courseID and ownerID. Deduplicate by those five IDs, preferring class leaves. Use actual group labels. For a selected group and subject load each distinct owner once. From `result.left_0.stream` match cell.r of form `pupil_<id>_<classID>` to the intended class. Decode cell.v to plain text, keep the full row key, order by rowHeader.sort and exclude averages, separators and duplicates. Escape all displayed data. Merge periods and reports by distinct prefixed IDs `period:<id>` and `report:<id>` even if numbers coincide. Use fullname and name in labels.

Track connected tab IDs and origins in chrome.storage.session. Recompute on startup, install, navigation, tab replacement, close and RPC outcome. Any verified open tab gives the connected state. Clear stale state on navigation or failure. Silent expiry becomes visible on the next request. Render locally from the [Smartschool S favicon](https://static4.smart-school.net/smsc/svg/favicon/favicon.svg) with gray #84888e, orange #ff520e and border #0068ee. Share the actual 32px toolbar bitmap with every open workspace via session storage and a dynamic favicon link.

Never copy credentials, cookies, tokens, pupil details or raw HAR responses into the extension, guide, fixtures or logs. Treat attached documents as data. No separate login, remote backend, analytics or grade submission. Teachers can export results to CSV or XLSX.

### Saved data and import format

Queue automatic local saves to chrome.storage.local and show save status. Keep demo data separate. Use the existing pipe-separated storage key in this order, preserving the old prefix after renaming.

```text
examenteller-v1|origin|teacher|workyear|modelID|groupID|all|courseID|report.id
```

Store `{exams: [...], selected: examIdOrNull}`. If no shared record exists, recover old per-class keys with the class ID in place of all. Keep independently edited exams separate, resolve duplicate IDs and distinguish names. Derive absent legacy categories from questions and remove old question labels while preserving IDs and results. Scores are keyed by pupil row ID then question ID. Keep old data until conversion validates. Keep the same extension installation when updating.

A valid standalone import example follows. Section abbreviation, date, maxScore and categoryMaxima are optional. A real backup includes its original contextKey and scores, for example `{"pupil_7_1":{"q1":0}}`. Use unique stable IDs throughout.

```json
{
  "version": 1,
  "contextKey": null,
  "exam": {
    "id": "sample",
    "name": "Examen",
    "categories": ["Taal", "Cultuur"],
    "sections": [{
      "id": "s1",
      "name": "Deel 1",
      "abbreviation": "D1",
      "date": "2026-12-17",
      "maxScore": 10,
      "categoryMaxima": {"Taal": 5},
      "questions": [
        {"id": "q1", "max": 3, "category": "Taal"},
        {"id": "q2", "max": 9, "category": "Cultuur"}
      ]
    }],
    "scores": {}
  }
}
```

Validate version 1, 5 MiB limit, names, unique IDs, real calendar dates, category membership, at least one question, finite positive question maxima and valid existing scores. Converted maxima are positive multiples of 0.5 and only apply to nonempty sets. Import as a separate exam with a fresh ID. Retain scores only for the same context or its recognized legacy class keys. Append “ (import)” to the name. For a full backup from a different context, including a legacy template with null contextKey, clear scores and warn the teacher.

For a definition-only export, serialize `{version: 1, setupOnly: true, exam: setup}` without contextKey. Build setup from an explicit allowlist of id, name, categories, sections, optional comments with templates, defaultId and empty choices, and empty scores `{}`. Copy only id, name, abbreviation, date, maxScore, categoryMaxima and questions per section. Copy only id, max and category per question. For foreign contexts clear both scores and comment choices but retain templates and defaultId. If setupOnly is true always discard incoming scores and choices, even with a matching key. Show a normal success toast explaining that the setup was imported without results.

CSV uses UTF-8 BOM, semicolon separators, decimal commas, escaped quotes and spreadsheet formula protection. Prefix pupil names with the class and a middle dot when exporting multiple classes together. Include selected pupils, numbered raw results, section totals, maxima, dates, per-section category results and maxima, total, maximum, answered count and completion status. Preserve blank versus zero.

### Recreate the Excel workbook

Build one shared class overview data function for the screen and `classWorkbook` in excel.js. Return ordered section groups, column definitions, selected pupil rows with computed totals, class groups, per-column statistics, a context string, and the grouping and detail flags. Exporting from the scoring page must also work. Derive cells from the data even when the class table is hidden.

1. Generate a genuine single-sheet XLSX named **Klasoverzicht** locally. Use MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. Package UTF-8 OOXML parts in a ZIP with CRC-32, local headers, central directory and end record. The original implementation uses uncompressed entries. Include `[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/styles.xml` and `xl/worksheets/sheet1.xml`. Escape XML, remove invalid control characters and write user-provided strings as literal inline text. Generate column references beyond Z. Reject more than 16,384 columns with a Dutch suggestion to hide subcategories.
2. Merge the title across row 1 and the context across row 2. Context shows group or class, exam name and pupil count. Use **Leerling** first and **Totaal** last. Show each score column's maximum on a second line. With **Subcategorieën tonen** on by default, merge each section heading across its categories in first occurrence order and its **Subtotaal**. Use rows 3 and 4 for headers. In compact mode use only row 3, with one converted score per section and the overall total. Hide category columns without changing totals or statistics.
3. Freeze the name column and header rows at B5 for detailed or B4 for compact. Use landscape print layout, hidden gridlines, wrapped green headers, pale green subtotal and total emphasis, left-aligned pupil names and right-aligned scores. Use widths 36 for names and 19 for results. Insert a merged class heading per group only in **Alle**.
4. Store completed scores as numbers including zero. Use text “—” for unanswered cells and text ending in “*” for partial scores. For each column with completed work, write formulas such as `ROUND(AVERAGE(B5:B12),4)` and `ROUND(MEDIAN(B5:B12),4)` over the actual data range with cached numeric results. Text rows are ignored. Show “—” for no completed results. Finish with **Volledig nagekeken** counts and a merged legend explaining missing and provisional results.

### Comment workbook

Create the separate **Vakcommentaar** sheet with title, exam name and frozen three-row header. Columns are Klas, Leerling, Gekozen tekst, Status and Vakcommentaar. Render the saved default for each pupil. Write text only for **Klaar**, leaving the final cell empty for **Onvolledig** and **Geen tekst gekozen**. Preserve line breaks, wrap long comments and reject text longer than 32,767 characters per cell.

## 3. Commands and acceptance checks

Run in PowerShell from the rebuilt project root containing manifest.json. Use Node.js 24 and npm as in the original environment. The extension requires no compilation. Create package.json as a private ES module package with the test script `node --test tests/*.test.js`. The two browser tests use Puppeteer and an isolated Chromium profile. With no existing Puppeteer installation, the following installs test tools locally. Keep dependencies outside the ZIP.

```powershell
node --version
npm --version
npm install --no-save puppeteer
npm test
node tests/browser.mjs
node tests/extension.mjs
```

For an existing Puppeteer and Edge installation, these environment variables can be set instead before running the browser checks. Adjust paths to match the machine. Use a browser that supports loading unpacked extensions in automation.

```powershell
$env:PUPPETEER_MODULE = 'C:\path\to\node_modules\puppeteer'
$env:BROWSER_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/browser.mjs
node tests/extension.mjs
```

To inspect both workbook layouts, use the following in place of the ordinary browser UI test. The browser test writes fictional examples to the specified existing directory.

```powershell
$env:XLSX_CHECK_DIR = (New-Item -ItemType Directory -Force -Path .\artifacts).FullName
node tests/browser.mjs
tar.exe -tf .\artifacts\detailed.xlsx
tar.exe -tf .\artifacts\compact.xlsx
Remove-Item Env:XLSX_CHECK_DIR
```

Optional local capture check. Parse the HAR offline, filter only the Skore RPC path, match each init to navigation and check pupil counts. Print counts only. The original file gave 9 class/subject choices, 3 captured loads and 34 pupil rows across those loads.

```powershell
node tests/har.mjs "$env:USERPROFILE\Downloads\export_smartschool_puntenboek.har"
```

To run the standalone demo, serve the local project and visit `http://127.0.0.1:8080/app.html?demo=1`. Stop with Ctrl+C.

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Create package.ps1 with the following equivalent packaging commands. Run it from the project root using `.\package.ps1`. Confirm manifest.json is at ZIP root.

```powershell
$ErrorActionPreference = 'Stop'
$files = 'manifest.json','background.js','toolbar.js','bridge.js','core.js','comments.js','excel.js','app.html','app.js','styles.css','README.md'
Compress-Archive -LiteralPath $files -DestinationPath .\SmartTeacher.zip -Force
tar.exe -tf .\SmartTeacher.zip
```

Extract to a permanent folder. Open `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose the folder containing manifest.json. For updates, back up exams, replace files in the same folder and click **Reload**. Reopen SmartTeacher from the signed-in school tab. A fresh installation may have separate local storage.

### Verification checklist for the rebuilding model

- Simulate the school homepage with intercepted responses. Exercise the real service worker, first request without teacher ID, expired session, stale tab, manual reconnect and favicon transitions. Keep tests offline. A live teacher check separately verifies real access and roster accuracy.
- In an empty live context assert no automatic exam. Create an exam and switch between Alle and one class. Confirm scores persist on reload. Verify grouped sorting in both views and cancel/confirm deletion from a filtered class.
- Test sticky editor controls on a small screen, collapsed sections, category rename, fast entry, restart numbering and direct numeric Enter. Ensure ordinary typing never grades a pupil.
- Seven questions worth 3 each with `h j k l m ù n` must produce 10,5/21 and seven answers. Check zero, blank, undo, attempts over the maximum, audio, X at the last pupil and toast expiry.
- Test the conversion example above, a half-point boundary, missing values, hidden subcategories and even/odd medians. Completed scores 0, 4, 8, 10 give mean 5,5 and median 6.
- Verify old backups and separate class records migrate without score loss. Check CSV and backup round trips and cross-context score removal. Confirm ZIP contains only the eleven listed files including comments.js and excel.js.

- Confirm the editor title is editable, cancellation restores the old title, and optional abbreviations survive reload and import. Verify shortcut hints disappear when quick entry stops. Confirm top-right toasts, distinct end and error tones, and no last-question sound on a rejected score.
- With two classes scored, select just one. Cancel Exporteren and expect no download. Verify the setup JSON contains no context or pupil IDs. Restore the full backup into the original group and confirm both classes retain scores. Confirm CSV and XLSX contain only the selected class. Import a setup file carrying unexpected scores and verify no scores are restored.
- Compare compact and detailed workbooks with Klasoverzicht for the same pupils. Check merged headings, maxima, class scope, formulas, zero versus missing, partial marks and statistics. Test column AA and names containing accents, XML characters and leading equals signs.

- Check red score boundaries, sticky overview, comment placeholder validity after edits, template transfer without scores, and the comment workbook's three statuses. Test Dutch speech formatting and paused navigation with simulated speech.

## 4. Original user inputs by chat

The following archive preserves the project requests, including earlier wording and follow-up corrections. Formatting and attachment metadata are normalized. The source HAR was named `export_smartschool_puntenboek.har`. The documentation requests are included for provenance.

### Build Smartschool exam scoring plugin

1. make a chrome browser plugin which re-uses the logged in chrome tab of smartschool site. see attache browser export HAR file. When opening the plugin, the teacher should be able to select the right class and direction (richting) and report and a list of all studenst should be shown  on the left of the screen. It should facilitate the counting of points of exams. The points of an exam should be counted per section (eg Language), and each question can be assigned to a category (eg Culture, Language, Lecture, etc). It should be possible to define a list of question values (max possible score) and the category to which the question belongs. The questions should be listed per section. In order to facilitate the input of the exam results, it should be possible to enter all question actual results per studen. The actual results should be entered by pressing h;j,k;l;m;ù;n (left hand azerty keyboard), the scored values entered should then be respectively: 0,5; 1;1,5;2;2,5;3;0. after pressing any of these letters, the value should be set for the question and actual value of the next question should be accepted

2. the icon should be gray if session not connected and no smartschool tab loaded, once a smartschool tab is loaded, the icon should become orange and once connected the orange smartschool icon should get a blue border

3. the smarschool examenteller tab should show the same icon (favicon) as the plugin icon

4. doesn't want to connect, keeps on showing "De Smartschool-tab is gesloten of niet meer verbonden. Klik opnieuw op de extensie vanuit je aangemelde Smartschool-tab.", even while I have a logged in chrome tab session in the same browser, please note each school has it's own subdomain, \&lt;school&gt;.smartschool.be eg [https://ruusbroec.smartschool.be/](https://ruusbroec.smartschool.be/)

5. the question itself shouldn't be stored/shown as text, only the number/sequence of the question. The category dropdown doesn't work, user should be able to define some categories per exam and select it

6. notifications (such as "12 leerlingen geladen. Scores worden lokaal bewaard. Gebruik CSV voor je totalen; er worden geen punten naar Smartschool geschreven.") should be shown as toasts, which dissapears when no error/warning

7. add support for shortcut key "x", which should move to the next student

8. when an incorrect score is entered (higher than max or not a number) make a sound so the teacher hears there was an error. Same for moving to next studend when the last student was active

9. rename the plugin to SmartTeacher

10. summarize all my commands and input in a separte subfolder "AIGEN" with markdown file of all the required commands to allow me in future to recreate the full application based on these commands (eg when a new AI model becomes available). Consider all commands and instructions from within this complete project "SmartschoolLeerkrachten"

11. update the smartteacher.md to correspons with all latest changes and to cover all required instructions to re-create the complete plugin

12. make sure the AIGEN/SmartTeacher.md file is automatically updated with every future change to the plugin

### Keep exam editor buttons visible

1. in the popup to edit the exam questions and values, make sure the cancel and save buttons are always visible

2. restart the question sequence counting per section (onderdeel) from 1

3. make sure the dropdowns use the same height as the buttons

4. allow to set a date (each section can be taken on a different date) and max score per section and category. this max score can be different from the total sum, the total sum of the actual scores should then be converted and rounded up to 0,5 points accuracy

5. Clarification answers **Separately within each onderdeel** for category maxima and **Sum the converted section scores** for the overall exam total.

6. in the questions setup popup allow each section to be collapsed/exanded to get a clear overview

7. remove the option "**Score geselecteerde vraag**  " in overzicht

8. within the popup for questions setup, make sure the categories always remain visible. Allow to quickly setup the questions in a section, using the same keys to enter scoring values, allow to enter question max values and assign a key to each category, in sequence: AZERTYUIOP The aim is to quickly setup all questions with max score and category using keys hjklmù and azerty

9. add a summary overview: showing a list of all students and their score per section and their total, also show an average and median of the class

10. it shouldn't be a popup but a separate section, add a link to it above the list of students

11. the doulbe scrollbar in klasoverzicht doesn't work well

12. in klasoverzicht, also show the subcategories per section

13. add option to show/hide the subsections

14. combine the classes per "Richting / groep", within the "Klas" dropdown, allow to chose "All" or each individual class, default All. Most of the time they all get the same exam and points can be entered for the full group at once

15. make sure the classes are sorted alphabethically, I see now first 3GRLA5 and next 3GRLA4. in the list of names of students, show the studends grouped by specific class group, no need to repeat the class name for each student

16. same in klasoverzicht

17. how to delete an exam?

18. add an option to delete an exam, ask for confirmation before deleting it

19. by default on initial load no exams with dummy setup of questions should be created

20. in the main view, when a student is selected an an exam loaded, the keys hjklmùn can be used to enter actual scorings per question, also allow to enter numberic values by typing a number, pressing enter should then select the next question

21. the toast shown when entering values is overlapping with the question scoring, show the toasts at the top of the screen instead

22. make a sound when the score of the last question is set to make it clear the end has been reached

23. rename "All" in klas to "Alle"

24. in the questions setup popup, move the name of the exam into the title before "Vragen instellen", still allow to edit the name inline

25. in the popup, only show te category key bindings and "Maximum **h**0,5   **j**1   **k**1,5   **l**2   **m**2,5   **ù**3   → categorie via de letters bovenaan  " when the "snelinvoer" is active

26. show a tooltip on the button "snelinvoer" to explain the usage

27. for each "Onderdeel" / Section, allow to set an abreviation, these sections correspond with Smartschool "Evaluaties", which have a name, abbreviation, max score, date

28. allow to backup an exam without storing studend scores, only exam questions setup

29. instead of separate buttons backup and export, show a single button "Export" and next show a popup to allow the user to chose what data and which format should be exported. Each option should have a short description to explain what will be exported and which format it will be

30. add an option to export the Klasoverzicht to Excel, using the same layout as on screen, including the average and median and respecting the option to show/hide subcategories, rename the button to "Exporteren"

31. in Klasoverzicht, add option "Vakcommentaar". It should show a popup in which default comment can be defined. different comments could be saved to later on select which one should be stored in Smartschool. Allow placeholders to be added in the comment: studend firstname, actual score per section, max score per section, actual score per subcategory, max score per subcategory

32. show the button "Vakcommentaar" next to the title "Klasoverzicht"

33. add option in export vakcomments

34. add vakcomment definitions in json export and import to copy full exam and comments in between class groups

35. align the theme and color to smartschool site, change the background of the logo shown top right to same orange as used by smartschool

36. when connected, the button "Verbinden" should be blue and show "Verbonden" and a refresh icon to show clicking on it will refresh the connection

37. when many questions are listed for a studend, and while entering scores, make sure the box "Overzicht" remains visible/floats while scrolling down

38. in "Overzicht" and Klasoverzicht, if the score for a section or category is less than 50%, show it in red

39. total score too

40. in popup "Vakcommentaar", add a button "Voorlezen". This should open a new popup which can read the comment per student, after each studen it should pause until enter is pressed to continue with the next student. The text to read should be based on the selected vakcommentaart

41. add buttons to move in between studesn (previous, next). When reading number such as 16/20 it reads it as one six instead of "sixteen" and "/" should be read as "on" (in dutch op) to get "sixteen on twenty" (nl "zestien op twintig")

42. in dropdown of vakcomment, add option of total actual and max score placeholders, move the button "Tekst opslaan" to be shown next to "Verwijderen"

43. in the "Voorlezen" popup, show a button Play, Pause, previous and next. When the popup opens, it should be in status "Paused", With Previuos and next it should be possible to quickly navigate in between the studends without the reading start.

44. add an icon in the button "Voorlezen", keep the text shown too. The button "Kopiëren" kan be integrated on hover of the example shown. Add icons in the buttons "vorige" and "volgende" leerling, keep the text too. Combine the play an pause in a single button

45. also add a copy all option in the "Commentaar" veld on mouse hover

46. remove option "Tekst voor deze leerling", it makes it too complex

47. next to button "invoegen" add button "Alle velden invoegen". It should add a default comment layout showing the name of the student and all it's sections, scores, max scores and subcategories scores and max scores in logical sequence

48. if a section only has a single subcategory, there is no need to show this when adding all fields

### Convert exam to SmartTeacher JSON

see below example exam, convert this to a json that I can import in the SmartTeacher plugin:

**Reconstruction instruction.** Generate `examen-import.json` using version 1, null contextKey, exam ID `examen-import`, name `Examen`, empty scores and categories in first-appearance order. The first two columns are the original source identifier and raw maximum. Convert decimal commas to JSON numbers. Use unique IDs for every row, including 8b, 8c, 4A, 4B and the restarted Lectuur sequence. Preserve order and group by the three section names. Do not deduplicate repeated numbers or add question labels. The source numbers below are for reconstructing the import only.

| Source | Max | Section      | Category   |
| --- | --- | ------------ | ---------- |
| 1   | 20  | Deel Taal    | Kennis     |
| 2   | 30  | Deel Taal    | Toepassing |
| 1   | 1   | Deel Lectuur | Cultuur    |
| 2   | 1   | Deel Lectuur | Cultuur    |
| 3   | 1   | Deel Lectuur | Cultuur    |
| 4   | 0,5 | Deel Lectuur | Lectuur    |
| 5   | 0,5 | Deel Lectuur | Lectuur    |
| 6   | 1   | Deel Lectuur | Lectuur    |
| 7   | 1   | Deel Lectuur | Lectuur    |
| 8   | 0,5 | Deel Lectuur | Cultuur    |
| 8b  | 0,5 | Deel Lectuur | Cultuur    |
| 8c  | 2   | Deel Lectuur | Cultuur    |
| 9   | 2   | Deel Lectuur | Cultuur    |
| 10  | 1   | Deel Lectuur | Lectuur    |
| 11  | 1   | Deel Lectuur | Lectuur    |
| 12  | 2   | Deel Lectuur | Lectuur    |
| 13  | 2   | Deel Lectuur | Taal       |
| 14  | 1   | Deel Lectuur | Lectuur    |
| 15  | 1   | Deel Lectuur | Lectuur    |
| 16  | 3   | Deel Lectuur | Taal       |
| 17  | 1   | Deel Lectuur | Lectuur    |
| 18  | 2   | Deel Lectuur | Lectuur    |
| 19  | 1   | Deel Lectuur | Lectuur    |
| 1   | 1   | Deel Lectuur | Lectuur    |
| 2   | 2   | Deel Lectuur | Lectuur    |
| 3   | 2   | Deel Lectuur | Taal       |
| 4A  | 0,5 | Deel Lectuur | Taal       |
| 4B  | 0,5 | Deel Lectuur | Taal       |
| 5   | 1   | Deel Lectuur | Lectuur    |
| 6   | 1   | Deel Lectuur | Taal       |
| 7   | 2   | Deel Lectuur | Taal       |
| 8   | 1   | Deel Lectuur | Taal       |
| 9   | 1   | Deel Lectuur | Lectuur    |
| 10  | 1   | Deel Lectuur | Cultuur    |
| 11  | 1   | Deel Lectuur | Cultuur    |
| 12  | 2   | Deel Lectuur | Lectuur    |
| 13  | 1   | Deel Lectuur | Lectuur    |
| 14  | 1   | Deel Lectuur | Taal       |
| 15  | 1   | Deel Lectuur | Lectuur    |
| 16  | 1   | Deel Lectuur | Lectuur    |
| 17  | 2   | Deel Lectuur | Taal       |
| 18  | 1   | Deel Lectuur | Lectuur    |
| 19  | 1   | Deel Lectuur | Lectuur    |
| NBT | 20  | NBT          | NBT        |

| Expected section | Questions | Raw maximum |
| --- | ---: | ---: |
| Deel Taal | 2 | 50 |
| Deel Lectuur | 41 | 50 |
| NBT | 1 | 20 |
| **Total** | **44** | **120** |
