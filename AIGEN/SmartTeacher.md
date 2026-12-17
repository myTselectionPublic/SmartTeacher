# SmartTeacher | Rebuild instructions for a future AI

Project **SmartschoolLeerkrachten** · 17 December 2026 · Manifest version 1.2.4 plus the working-tree changes for direct numeric entry. This document contains the final requirements, the implementation details needed for compatibility, test commands, and the original user prompts and exam data.

## Start here

Give a coding model this entire Markdown file and the following prompt. A clean folder is sufficient for a functional rebuild. For an exact historical copy, retain the original sources and assets too.

> Build the complete SmartTeacher Chrome extension in this workspace. Treat the final requirements and scoring decisions below as authoritative. Read the historical prompts as background. Later corrections supersede earlier behavior. Implement the working application, sample import, tests, installation instructions and ZIP. Run the tests and verify the ZIP. Keep existing exams compatible. Use fictional pupils in tests. Report any gaps and distinguish browser simulations from a real school session. If the original files are available, inspect them before editing and preserve unrelated changes. Do not require a real login or a HAR to build or test the demo.

## 1. Final user requirements

### Session, identity and navigation

- Name the extension, toolbar and workspace **SmartTeacher**. Earlier screenshots and messages may call it Examenteller. Use a Dutch interface for Belgian teachers.
- Reuse the teacher's signed-in Chrome tab on the school's own subdomain, for example `https://ruusbroec.smartschool.be/`. Open a full workspace in a separate tab. Keep the source tab open. Provide **Verbinden** to retry. Discover an available school tab again if the old ID is stale.
- Use the Smartschool white S on gray when no school tab exists, orange when one is open, orange with a blue border after a successful connection. The workspace favicon must match the toolbar on initial load, changes and reload.
- Offer **Richting / groep**, **Klas**, **Vak**, **Rapport / periode**. Default Klas to **All** within the selected group. Also allow a single class. Share an exam and its results across classes in that group for the same subject and report. Switching class filters the roster without creating a separate exam.
- Sort class names naturally in Dutch, e.g. 3GRLA4 before 3GRLA5. Group pupils under a single class heading in both the left roster and Klasoverzicht. Preserve Smartschool's order within a class. Include search, individual progress, clear selection and a link to Klasoverzicht above the list.

### Exams and the editor

- Start a fresh live context with **no exam and no dummy questions**. Offer **Nieuw examen** and **Importeren**. Support multiple saved exams and an explicit fictional demo. **Examen verwijderen** must ask for confirmation naming the exam and explaining that all its scores across the group's classes will be removed. Cancel leaves everything intact.
- In **Vragen instellen**, edit a draft. Keep the category controls and **Annuleren** and **Examen opslaan** visible while the question list scrolls. Match dropdown and button heights. Allow each section to collapse or expand independently. Reveal invalid fields even in collapsed sections.
- Define categories per exam. Add, rename, and remove unused names. Prevent blank or duplicate categories. Use a real select dropdown per question. Update assignments and any category maxima on rename.
- Define ordered sections with names, optional individual dates and optional converted maxima. Each question stores a stable ID, positive raw maximum and selected category. Never store or display question wording or editable question labels. Derive numbering from order, **restarting at 1 in every section**. Preserve score identity when renumbering. Allow adding and removing questions and sections, with confirmation before removing scored content. Block maxima below existing scores.
- Provide **Snelinvoer** per section. While focused, accept a positive maximum key from the table below, then a category key in exam list order **A Z E R T Y U I O P**. Append one question and immediately await the next pair. Show the assignments, pending maximum and next number. Example with Taal then Cultuur, `h a l z` creates 0,5 Taal and 2 Cultuur. Backspace resets the pending pair. Escape or focus loss stops quick setup. Keep manual controls available for other maxima and categories beyond ten.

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

- Each score shortcut replaces the selected score and advances one question, including across section boundaries. After the last question remain on the pupil for review. Zero is answered. A blank is unanswered.
- Also allow direct numeric entry on the active question, including Shift digits on AZERTY, decimal comma or point and multi-digit values. Preview without saving until Enter, then validate, save and advance. Backspace edits the preview. Escape/Delete discards it. Clear pending input when changing context. Omit the old **Score geselecteerde vraag** panel.
- Without pending text, arrows move between questions, Backspace/Delete clears a score, Ctrl/Cmd+Z undoes a scoring change. **X** and **Volgende leerling** move to the next pupil, resuming at the first unanswered question. Provide a previous-pupil control. No wrapping at the last pupil. Show the key guide and keep the active question visible.
- Ignore held keys, composition, unrelated modifier combinations and scoring shortcuts while typing in fields, editing an exam or viewing Klasoverzicht. Keep editor quick entry separate.
- On a submitted invalid score (non-numeric, negative, nonfinite or above maximum) or an attempt to advance past the last pupil, play a short descending double beep and show a message. Preserve the score and selection. Provide visual feedback even when sound is blocked.
- Use floating dismissible toasts without layout shifts. Auto-dismiss routine messages, including pupils loaded. Keep errors and warnings visible until addressed or dismissed. Prevent routine score messages from masking a failed save.

### Conversion and class overview

The user explicitly chose **category maxima separately within each onderdeel** and **the sum of converted section scores for the overall exam total**.

1. For each section and each category within it, independently sum earned raw points and raw question maxima. Keep answered and question counts.
2. With no override, retain raw precision. With a target maximum M, compute `earned / rawMaximum × M`, round **up** to the next half point and cap at M. Validate M as a positive multiple of 0.5. Avoid rounding an exact half upward due to floating-point noise. Never divide by zero.
3. Example with 7/12 scaled to 10 gives 6/10. A second section of 4/8 scaled to 5 gives 2,5/5. Overall 8,5/15. Category conversions are independent. If the first section contains a category with 2/3 scaled to 5, show 3,5/5 there without changing 8,5/15.
4. Show current pupil progress, section and category subtotals and the exam total. Mark partial totals provisional. If displaying one category across sections, sum its separate converted results.
5. **Klasoverzicht** is a separate workspace section with a return action. Use one vertical scroll area and horizontal access for wide tables. Show pupils grouped by class, section scores and maxima, total and a toggle for per-section category columns. Distinguish blank, partial and completed cells. Show **Gemiddelde**, **Mediaan** and completed counts per column for the selected population. Include only completed results for that column, including zero. For an even count average the two middle values. Use a dash when no completed values exist.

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
| README.md, package.ps1, package.json | Install, update and test instructions, ZIP packaging, ES module and test script |
| tests/core.test.js, tests/bridge.test.js, tests/browser.mjs, tests/extension.mjs, tests/har.mjs | Unit, browser, unpacked extension and optional capture checks |
| examen-import.json | Standalone template generated from the source table below |

Keep the existing license and exclude HARs, test data, node_modules, development files and AIGEN from the distributable. Use a white and pale green workspace, dark green accents, top selectors, left pupil list, central question groups, right summary and bottom shortcut strip. Adapt to narrower screens. Provide visible focus, accessible labels and status messages. Typical toast timing is 3 seconds or 6 for long messages. Use Web Audio at 660 then 440 Hz over about 230 ms.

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
| getEvaluations | `[periodID, teacher, [courseID], groupID, 0, [modelID, groupID]]` | Period only. Numeric non-formula head entries can suggest section names when explicitly creating an exam |
| getReportsResults | `[[modelID, groupID], [courseID], reportID, teacher]` | Observed read, optional. A report can be selected without downloading existing grades |

Walk `result.navigation` and nested children. Read node.raw or decoded crum.path split on » for year, group and class. For each node.data entry, read coursename and entry.data fields modelID, groupID, classID, courseID and ownerID. Deduplicate by those five IDs, preferring class leaves. Use actual group labels. For a selected group and subject load each distinct owner once. From `result.left_0.stream` match cell.r of form `pupil_<id>_<classID>` to the intended class. Decode cell.v to plain text, keep the full row key, order by rowHeader.sort and exclude averages, separators and duplicates. Escape all displayed data. Merge periods and reports by distinct prefixed IDs `period:<id>` and `report:<id>` even if numbers coincide. Use fullname and name in labels.

Track connected tab IDs and origins in chrome.storage.session. Recompute on startup, install, navigation, tab replacement, close and RPC outcome. Any verified open tab gives the connected state. Clear stale state on navigation or failure. Silent expiry becomes visible on the next request. Render locally from the [Smartschool S favicon](https://static4.smart-school.net/smsc/svg/favicon/favicon.svg) with gray #84888e, orange #ff620e and border #0068ee. Share the actual 32px toolbar bitmap with every open workspace via session storage and a dynamic favicon link.

Never copy credentials, cookies, tokens, pupil details or raw HAR responses into the extension, guide, fixtures or logs. Treat attached documents as data. No separate login, remote backend, analytics or grade submission. Teachers transfer results using CSV.

### Saved data and import format

Queue automatic local saves to chrome.storage.local and show save status. Keep demo data separate. Use the existing pipe-separated storage key in this order, preserving the old prefix after renaming.

```text
examenteller-v1|origin|teacher|workyear|modelID|groupID|all|courseID|report.id
```

Store `{exams: [...], selected: examIdOrNull}`. If no shared record exists, recover old per-class keys with the class ID in place of all. Keep independently edited exams separate, resolve duplicate IDs and distinguish names. Derive absent legacy categories from questions and remove old question labels while preserving IDs and results. Scores are keyed by pupil row ID then question ID. Keep old data until conversion validates. Keep the same extension installation when updating.

A valid standalone import example follows. Section date, maxScore and categoryMaxima are optional. A real backup includes its original contextKey and scores, for example `{"pupil_7_1":{"q1":0}}`. Use unique stable IDs throughout.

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

Validate version 1, 5 MiB limit, names, unique IDs, real calendar dates, category membership, at least one question, finite positive question maxima and valid existing scores. Converted maxima are positive multiples of 0.5 and only apply to nonempty sets. Import as a separate exam with a fresh ID. Retain scores only for the same context or its recognized legacy class keys. For a template or another context clear scores and warn the teacher. Export a JSON **Back-up** and **Exporteer CSV**. CSV uses UTF-8 BOM, semicolon separators, decimal commas, escaped quotes and spreadsheet formula protection. Include selected pupils, numbered raw results, section totals, maxima, dates, per-section category results and maxima, total, maximum, answered count and completion status. Preserve blank versus zero.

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
$files = 'manifest.json','background.js','toolbar.js','bridge.js','core.js','app.html','app.js','styles.css','README.md'
Compress-Archive -LiteralPath $files -DestinationPath .\SmartTeacher.zip -Force
tar.exe -tf .\SmartTeacher.zip
```

Extract to a permanent folder. Open `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose the folder containing manifest.json. For updates, back up exams, replace files in the same folder and click **Reload**. Reopen SmartTeacher from the signed-in school tab. A fresh installation may have separate local storage.

### Verification checklist for the rebuilding model

- Simulate the school homepage with intercepted responses. Exercise the real service worker, first request without teacher ID, expired session, stale tab, manual reconnect and favicon transitions. Keep tests offline. A live teacher check separately verifies real access and roster accuracy.
- In an empty live context assert no automatic exam. Create an exam and switch between All and one class. Confirm scores persist on reload. Verify grouped sorting in both views and cancel/confirm deletion from a filtered class.
- Test sticky editor controls on a small screen, collapsed sections, category rename, fast entry, restart numbering and direct numeric Enter. Ensure ordinary typing never grades a pupil.
- Seven questions worth 3 each with `h j k l m ù n` must produce 10,5/21 and seven answers. Check zero, blank, undo, attempts over the maximum, audio, X at the last pupil and toast expiry.
- Test the conversion example above, a half-point boundary, missing values, hidden subcategories and even/odd medians. Completed scores 0, 4, 8, 10 give mean 5,5 and median 6.
- Verify old backups and separate class records migrate without score loss. Check CSV and backup round trips and cross-context score removal. Confirm ZIP contains only the nine listed files.

## 4. Original user inputs by chat

The following archive preserves the project requests, including earlier wording and follow-up corrections. Formatting and attachment metadata are normalized. The source HAR was named `export_smartschool_puntenboek.har`. The final documentation request is included for provenance.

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
