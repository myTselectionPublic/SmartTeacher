# SmartTeacher | Rebuild instructions for a future AI

Project **SmartschoolLeerkrachten** · 21 December 2026 · Manifest 2.1.0 · The source of truth is the SmartTeacher project working tree, including comment templates, speech playback and exports. Keep this guide current alongside every plugin change. The standalone sample import is reconstructed from the table at the end. This document contains the final requirements, the implementation details needed for compatibility, test commands, and the original user prompts and exam data.

## Start here

Give a coding model this entire Markdown file and the following prompt. A clean folder is sufficient for a functional rebuild. For an exact historical copy, retain the original sources and assets too.

> Build the complete SmartTeacher Chrome extension in this workspace. Treat the final requirements and scoring decisions below as authoritative. Read the historical prompts as background. Later corrections supersede earlier behavior. Implement the working application, sample import, tests, installation instructions and ZIP. Run the tests and verify the ZIP. Keep existing exams compatible. Use fictional pupils in tests. Report any gaps and distinguish browser simulations from a real school session. If the original files are available, inspect them before editing and preserve unrelated changes. Do not require a real login or a HAR to build or test the demo.

## 1. Final user requirements

### Session, identity and navigation

- Set manifest.json name and the Chrome Web Store listing title to **SmartTeacher for SmartSchool**. Keep **SmartTeacher** in the workspace and **Open SmartTeacher** as the toolbar action title. Earlier screenshots and messages may call it Examenteller. Use a Dutch interface for Belgian teachers.
- Reuse the teacher's signed-in Chrome tab on the school's own subdomain, for example `https://ruusbroec.smartschool.be/`. Open a full workspace in a separate tab. Keep the source tab open. Provide **Verbinden** to retry. Once connected, change it to a blue **Verbonden** button with a refresh icon and reconnect on click. Discover an available school tab again if the old ID is stale.
- Use original SmartTeacher artwork: a white exam sheet with two lines and a checkmark, drawn locally by icon.js. Do not copy the Smartschool S or imply affiliation. Keep gray when no school tab exists, orange when one is open, orange with a blue border after successful connection. The workspace favicon must match the toolbar on initial load, changes and reload. Supply packaged 16/32/48/128px PNG icons and default action icons; reuse the 32px favicon link for session updates. Show the original icon in the header too.
- Offer **Richting / groep**, **Klas**, **Vak**, **Rapport / periode**. Default Klas to **Alle** (internal value `all`) within the selected group. Also allow a single class. Share an exam and its results across classes in that group for the same subject and report. Switching class filters the roster without creating a separate exam.
- Sort class names naturally in Dutch, e.g. 3GRLA4 before 3GRLA5. Group pupils under a single class heading in both the left roster and Klasoverzicht. Preserve Smartschool's order within a class. Include search, individual progress, clear selection and a link to Klasoverzicht above the list.

### Exams and the editor

- In app.html place **Vragen instellen** immediately after the exam dropdown, followed by **+ Nieuwe evaluaties**. Verify this order in tests/browser.mjs with the adjacent sibling selector `#exam-select + #edit-exam + #new-exam`. Preserve the existing actions and disabled states.

- In app.html keep the exam selector accessible via aria-label="Examen" without a visible label. The toolbar button **Importeren** opens a modal styled in styles.css like Exporteren. Offer **Evaluaties laden uit Smartschool** with group, subject and selected report, plus **Examenopbouw of back-up importeren** for JSON. Hide the Smartschool choice in demo mode. Keep the dialog open on file picker cancellation, close on file selection, Smartschool action, Escape or close button. Enable importing even before the first local exam exists. Keep the Smartschool action out of the class heading. Serialize loads with the existing busy state.
- On an explicit click, fetch the selected subject and period's evaluation headings and available pupil scores. Create, select and persist a separate local exam named for the subject and report, with a suffix on name collisions. Show Klasoverzicht after a successful Smartschool import. Each eligible evaluation becomes one **Fouten tellen** section with its title, abbreviation, date and maximum. Use fresh local IDs, empty questions, no categories, useCategories false and completed deduction records for available scores. For example, 7,25/10 produces one editable deduction of 2,75. Leave missing results ungraded. Show the imported score count. Existing exams and marks survive repeated loads. Empty results, ambiguous periods, invalid data and failed requests leave the local selection and exams unchanged and show feedback.

- In app.js place **Datum** immediately after **Afkorting** in the top row of every section, before the removal button. Keep **Telwijze** and **Maximum onderdeel** together below. In styles.css keep abbreviation and date side by side on smaller screens and stack them at 400 px or less. This layout change leaves saved dates, imports, build commands and ZIP contents unchanged.

- **+ Nieuwe evaluaties** opens an unsaved draft named **Nieuw examen** with empty sections, categories and scores, even when Smartschool evaluations exist. Only **Onderdeel toevoegen** adds a section. Focus its empty name input and start without questions. Validate before adding the exam to storage or changing the selection. Cancel, close and Escape preserve the previous exam. Keep fictional sample sections and categories confined to initial demo setup.

- Start a fresh live context with **no exam and no dummy questions**. Offer **+ Nieuwe evaluaties** and **Importeren**. Support multiple saved exams and an explicit fictional demo. Label the toolbar button **Evaluatie verwijderen** in app.html and check its text in tests/browser.mjs. Require confirmation naming the selected exam and explaining that all its scores across the group's classes will be removed. Cancel leaves everything intact.
- Edit a draft in a modal. Put the editable exam name inline before **Vragen instellen** in the heading. Cancel or close discards draft edits. Keep the category chips in the header and the actions and **Annuleren** and **Examen opslaan** visible while the question list scrolls. Match dropdown and button heights. Allow each section to collapse or expand independently. Reveal invalid fields even in collapsed sections.
- Each new question-based section starts with **Subcategorieën gebruiken** unchecked. Show the shared **Subcategorieën beheren** panel and category chips only while at least one section is enabled. Reevaluate after toggles, removal and mode changes. Hide the checkbox for **Fouten tellen**. Only enabled sections show category maxima and require a subcategory dropdown on each question. Add, rename, and remove unused names including the last one. Prevent blank or duplicate categories. Use a real select dropdown per question. Update assignments and any category maxima on rename.
- Define ordered sections that correspond to Smartschool evaluations. Give each a name, optional **Afkorting** (string `abbreviation`), optional date and a maximum determined by the scoring mode. Trim names and abbreviations. Use “Woordenschat (WS)” when an abbreviation exists and the name alone otherwise. Show that label in the collapsible summary, scoring header, class table and workbook. The collapsed summary includes the date as DD/MM/YYYY if set, question count and effective maximum. Each question stores a stable ID, positive raw maximum and a category only when enabled. Never store or display question wording or editable question labels. Derive numbering from order, **restarting at 1 in every section**. Preserve score identity when renumbering. Allow adding and removing questions and sections, with confirmation before removing scored content. Block maxima below existing scores.
- Provide **Snelinvoer** for question-based sections. With the section switch off, even when other sections use categories, each positive maximum key immediately adds one uncategorized question. Explain this in the tooltip and hint. With the switch on and no definitions yet, explain how to add one and disable quick entry. Once defined, show category key badges only during quick entry in enabled sections. Accept a positive maximum key from the table below, then a category key in exam list order **A Z E R T Y U I O P**. Append one question and immediately await the next pair. Keep category names visible. Only while quick entry is active, show the category key badges and that section's maximum legend, pending maximum and next number. Toggle **Snelinvoer** to **Stop snelinvoer** with aria-pressed. On hover or keyboard focus, expose a linked tooltip explaining the two keystrokes, the J then A example, repetition and Escape. Example with Taal then Cultuur, `h a l z` creates 0,5 Taal and 2 Cultuur. Backspace resets the pending pair. Escape or focus loss stops quick setup. Keep manual controls available for other maxima and categories beyond ten.

- Give each section a **Telwijze** select. **Score per vraag tellen** is the default and retains the question editor, category settings, quick entry and optional conversion. **Fouten tellen** requires a positive section maximum in half-point increments. Hide individual questions, category maxima and setup shortcuts for that section. Show its mode and maximum in the collapsed summary. Confirm before changing modes when questions or results exist. Clear incompatible questions, category maxima and results across pupils only in the draft. Canceling the editor preserves the saved exam. Deleting a deduction section also removes its scores after confirmation.

### Scoring

- In app.js display the cumulative deduction as **Fouten tellen: -6,25 punten** using the Belgian decimal comma. Show **Fouten tellen: 0 punten** at zero. Keep the stored deduction positive and the remaining score separate. Verify both labels in tests/browser.mjs after numeric entry and clearing. No data migration, build command or package changes are needed.

Choose a pupil and highlight the first unanswered question or unfinished deduction section. Clicking a question lets the teacher revisit it. Use Belgian AZERTY `event.key` values. In styles.css reserve a fixed left gutter on every scoring row. On the active row show a vertically centered, right-pointing blue triangle, pale blue background, inset blue outline and bold label. Tint the containing section header without overriding low-score red. Keep the selection but hide the triangle while a dialog is open or an editable field or select has focus. Follow the actual scoring selection across clicks, keyboard entry, undo and section changes without shifting labels.

| Key | Actual points | Editor maximum |
| --- | ---: | ---: |
| h | 0,5 | 0,5 |
| j | 1 | 1 |
| k | 1,5 | 1,5 |
| l | 2 | 2 |
| m | 2,5 | 2,5 |
| ù | 3 | 3 |
| n | 0 | unavailable |

- For **Fouten tellen** show one selectable row starting at the maximum. Display the cumulative deduction, remaining points and completion state. Show negative values in the footer. Each h, j, k, l, m or ù deducts the corresponding positive amount above without advancing. Stop at zero. Ignore n. Accept positive numeric deductions with up to four decimal places from the number row or keypad. Use comma or point and show a negative preview in the row hint while retaining the current score. Enter or keypad Enter appends one removable amount and resets the preview on the same row. Backspace edits the preview and Escape/Delete cancels it. Reject zero and invalid submissions without advancing. Advertise numeric input in the footer. Tab or Space confirms the current result (including full marks when untouched) and advances to the first scoring item of the next nonempty section. On the final section chime, remain on the pupil and show the review message. Preserve ordinary keyboard interaction in other controls and dialogs.
- Save each deduction immediately. Count a deduction section as one progress item only answered on confirmation. Until then show the running result as provisional, exclude it from completed statistics and keep actual score placeholders incomplete. Unstarted sections contribute zero earned points and their full maximum. Deducting again reopens a completed section. Undo restores the previous deduction or completion state and selection. Backspace/Delete clears the entire section result. In Klasoverzicht and Excel use a dash for untouched rows and an asterisk for pending results, including pending zero. Do not generate any category columns or fields for deduction sections. Sum their remaining points directly with converted question sections.
- In **Score per vraag tellen**, each score shortcut replaces the selected score and advances one question, including across section boundaries. On accepting the last question of the entire exam via shortcut or Enter, play an ascending chime and show a review message. Remain on that pupil and question. This cue follows the last question’s position even if earlier answers are missing. Zero is answered. A blank is unanswered.
- Also allow direct numeric entry on the active question, including Shift digits on AZERTY, decimal comma or point and multi-digit values. Preview without saving until Enter, then validate, save and advance. Backspace edits the preview. Escape/Delete discards it. Clear pending input when changing context. Omit the old **Score geselecteerde vraag** panel.
- Down/Right moves to the next scoring row and Up/Left moves to the previous one. Traverse sections in order, crossing directly from the last question to the next section's first question and back. Skip empty sections and count each deduction section as one row. Stop at exam boundaries. Move the triangle and scroll the active row into view. Moving discards unsubmitted numeric previews without changing saved grades or confirming pending deductions. Show arrow hints in both modes. Without pending text, Backspace/Delete clears a score and Ctrl/Cmd+Z undoes a scoring change. **X** and **Volgende leerling** move to the next pupil, resuming at the first unanswered item. Provide a previous-pupil control. No wrapping at the last pupil.
- Ignore held keys, composition, unrelated modifier combinations and scoring shortcuts while typing in fields, editing an exam or viewing Klasoverzicht. Keep editor quick entry separate.
- On a submitted invalid score (non-numeric, negative, nonfinite or above maximum) or an attempt to advance past the last pupil, play a short descending double beep and show a message. Preserve the score and selection. Provide visual feedback even when sound is blocked.
- Anchor dismissible toasts at the top right (16 px inset) so the score entry area stays visible. Allow clicks through the stack except on close buttons. Auto-dismiss routine messages, including pupils loaded. Keep errors and warnings visible until addressed or dismissed. Prevent routine score messages from masking a failed save.

- Under each deduction row show a wrapping group of accessible buttons in entry order, each with a negative amount in Belgian formatting and an ×. Clicking the amount or × removes only that occurrence, even among duplicates. Preserve completion and current selection, recalculate section and overall scores, and persist immediately. Ctrl/Cmd+Z restores the original list and order. The buttons sit outside the row button. Removing the last deduction gives full marks if confirmed and a pending maximum otherwise.

### Conversion and class overview

The user explicitly chose **category maxima separately within each onderdeel** and **the sum of converted section scores for the overall exam total**.

1. For each question-based section and each category within it, independently sum earned raw points and raw question maxima. Keep answered and question counts.
2. With no override, retain raw precision. With a target maximum M, compute `earned / rawMaximum × M`, round **up** to the next half point and cap at M. Validate M as a positive multiple of 0.5. Avoid rounding an exact half upward due to floating-point noise. Never divide by zero.
3. Example with 7/12 scaled to 10 gives 6/10. A second section of 4/8 scaled to 5 gives 2,5/5. Overall 8,5/15. Category conversions are independent. If the first section contains a category with 2/3 scaled to 5, show 3,5/5 there without changing 8,5/15.
4. Show current pupil progress, section and category subtotals and the exam total. Mark partial totals provisional. Group the **Per categorie** breakdown by section. Keep identically named categories in separate sections distinct.
5. **Klasoverzicht** is a separate workspace view linked above the roster. Selecting a pupil returns to scoring. Use one vertical scroll area and horizontal access for wide tables. Show pupils grouped by class, section scores and maxima, total and a toggle for per-section category columns. Distinguish blank, partial and completed cells. Show **Gemiddelde**, **Mediaan** and completed counts per column for the selected population. Include only completed results for that column, including zero. For an even count average the two middle values. Use a dash when no completed values exist.

   In app.html add a **Tabel / Grafiek / Boxplot** button group with icons and aria-pressed state. Default to the table and keep the view in memory during the session. Hide all three views and their controls without an exam. In app.js use classOverviewData for all three views. Grafiek and Boxplot share the chart container. In Boxplot hide the metric picker, graph summary, subcategory toggle and table legend. Restore the appropriate controls when switching back. The graph starts with Totaal and allows choosing Alle, a section or a visible subcategory. Alle groups compact horizontal bars under each pupil name, one per section in exam order followed by a highlighted total. Exclude subcategory bars in Alle regardless of the category toggle. Use each bar’s own maximum for percentage, width and below-half checks. Label the summary statistics as totals. Identify metrics by section ID and optional category, falling back to total if hidden. Show the same filtered classes and order, partial asterisks, missing dashes, average, median and completed count. In Grafiek offer a **Punten / Percentage** switch with aria-pressed state. Default to exact points with maxima. Keep the chosen unit in memory across metric changes. In percentage mode divide each pupil score, mean and median by the selected metric maximum and multiply by 100. Show at most one decimal using nl-BE, e.g. 1/42 becomes 2,4%. Preserve the completion count, bar widths, raw threshold colors, table and exports. In styles.css use horizontal percentage bars with a 50% marker and below-half red. Stack bars below names in narrow containers. Keep Excel tabular and preserve existing scoring, storage, files, permissions and build commands.

   Boxplot uses one horizontal distribution per section in exam order and one for the overall total. Pool only the selected classes, excluding subcategories. Share the Punten / Percentage switch and use each section's own maximum. In core.js reuse the classStats completion filter, including zero and excluding provisional or missing results. For sorted values use linear interpolation at (n - 1) times each quartile fraction. Extend whiskers to observed scores within 1.5 interquartile ranges of Q1 and Q3. Mark outliers orange, the box blue and the median dark. Show completion counts, minimum, Q1, median, Q3, maximum and expandable Alle scores with a separate name and score row per pupil in both exam and council boxplots. In app.js use the same isCompletedScore predicate from core.js as the statistics. Sort ascending by numeric score, retaining roster order for ties. Use escaped names with class labels in pooled exam views, points or percentage as selected, and original mark text for council reports. Allow long names to wrap and keep the score aligned on the right. Show a clear empty state and support one or identical results. No new dependencies, storage or migration.

### Feedback and speech

- At viewport widths of 900px and above, give **Overzicht** 32% of the scoring grid width, bounded between 280px and 420px. Below 900px retain the sticky panel above the questions. Right-align each earned score and maximum together on one line. Let long section and category names wrap within the remaining space.
- Keep **Overzicht** visible while scrolling through long exams on desktop. Use the same below-half check in the individual overview, overall score, class table, section headers in both scoring modes and the remaining score in the **Fouten tellen** row. Color the score and maximum red (#bc2537) when the earned score is strictly below half its effective maximum and the result is answered or pending. Keep section names, ungraded results and exactly 50% unmarked. Recalculate on every edit, including removal and undo.
- Place **Vakcommentaar** beside the **Klasoverzicht** title. Open a modal for named templates per exam. Create, edit, save and confirm deletion. Require unique names and nonblank text. Put **Tekst opslaan** beside **Verwijderen**. Confirm before discarding edits. Default to the first saved template initially. Allow choosing a different exam default or none. The pupil selector previews the same template with different data. Do not offer per-pupil template assignments.
- Insert placeholders at the caret. **Alle velden invoegen** adds a greeting with {{Voornaam}}, sections in order with earned/maximum pairs, indented category pairs only when a section has multiple categories, and the exam total. Preserve line breaks. The individual field picker still includes single categories. Offer hover and keyboard-accessible copy controls for the raw template and the rendered preview separately. Provide a manual copy fallback.
- Store optional exam.comments as `{templates:[{id,name,body,fields}],defaultId,choices:{}}`. Keep choices for compatibility only. Store used score fields as `{token,sectionId,category,key}` with key scored or max. Omit category for section fields and both identifiers for exam totals. Use {{Score · 1. Taal}}, {{Maximum · 1. Taal / Kennis}}, {{Totaalscore}} and {{Totaalmaximum}}. Bind to stable section IDs, regenerate labels on rename or reorder and update category references on rename. Extract first name after any roster number and surname comma. Use converted totals. Maxima may be available before grading finishes. Require all answers for each requested actual score. Mark unresolved fields and block incomplete preview copying and playback.
- **Voorlezen** opens a second dialog paused on the preview pupil, using the saved default. Display pupil, progress, template, text and status. Provide icon-plus-text previous and next controls, and a single play/pause button. Manual navigation cancels speech and stays paused. On speech completion wait for Enter to play the next pupil. At the end Enter closes the reader. Ignore repeated Enter, avoid double activation on buttons and stop speech on close. Use browser speech synthesis exclusively with a voice whose localService is true and language starts with nl, preferring nl-BE then another local Dutch voice. Never use a default or remote voice as fallback. When the voice list is empty or only remote/non-Dutch voices exist, do not call speak; show a Dutch message explaining how to install a local Dutch system voice and allow retry. Read 16/20 as “zestien op twintig”, handle decimals and preserve dates. Handle missing text, unsupported speech and playback failures visibly.

### Exporteren and Importeren

Use one **Exporteren** toolbar button next to **Importeren**. Disable export while loading or without an exam. Show a modal with the exam name and a local transfer option outside demo mode followed by five file choices in this order. Each option shows a title, format and short Dutch explanation. Show the selected class scope for all result files and the subcategory setting for Excel. Choosing a file option downloads one file and closes the modal. Close or Escape cancels. Suppress scoring keys while the dialog is open.

| Choice | Format and suggested filename | Contents |
| --- | --- | --- |
| Kopiëren naar een andere groep of een ander rapport | SmartTeacher | Local setup and comment copy to a different group, course or report |
| Examenopbouw en vakcommentaar | JSON · `<exam>-examenopbouw.json` | Reusable definition with templates and default, no student identifiers, scores or context key |
| Volledige back-up | JSON · `<exam>.json` | Definition, comment templates, original context key and scores of **all classes in the group**, even under a single-class filter |
| Klasoverzicht in Excel | XLSX · `<exam>-<scope>-klasoverzicht.xlsx` | Current class selection and **Subcategorieën tonen** setting, including statistics. Disable when the roster is empty |
| Vakcommentaar per leerling | XLSX · `<exam>-<scope>-vakcommentaar.xlsx` | Selected classes, one row per pupil. Disable without pupils or saved templates |
| Resultaten per leerling | CSV · `<exam>-<scope>.csv` | Detailed question results and section deductions for the selected population, independent of the subcategory toggle |

Use the group name for **Alle** and the selected class name otherwise. Search only filters the left list. Sanitize reserved filename characters and release temporary download URLs. JSON files are importable. CSV and XLSX are reports. All files are generated locally.

## 2. Compatibility details from the working implementation

These are implementation choices and observations from the current files and original capture. Preserve them for a compatible rebuild. The capture is historical evidence. Live school access was not verified in the automated tests.

### Deliverables

Use dependency-free HTML, CSS and JavaScript ES modules. Target Chrome Manifest V3, minimum Chrome 120 for the original build. Provide these files at the extension root.

| File | Responsibility |
| --- | --- |
| manifest.json | SmartTeacher for SmartSchool, action, module service worker, permissions `scripting`, `storage`, host access `https://*.smartschool.be/*` and `https://*.smartschool.nl/*` |
| background.js, bridge.js | Tab discovery, trusted extension-page messages, scoped reads and confirmed evaluation, grade and report comment writes in the original tab |
| toolbar.js, icon.js | Connection icon lifecycle and shared original canvas artwork; tab events and session state |
| app.html, app.js, styles.css | Dutch workspace, selectors, roster, editor, score entry, class overview, persistence, sound and toasts |
| core.js | Pure parsing, validation, ordered scoring items, deductions, score calculations, statistics and CSV |
| comments.js | Template editor, placeholder insertion, report comment review and submission, clipboard and Dutch speech reader |
| excel.js | Generate exam, comment and multi-sheet council workbooks locally |
| pdf.js | Create the local landscape council PDF using Chrome canvas and embedded JPEG pages |
| README.md, privacy.html, LICENSE | Detailed Dutch user guide with main use cases, practical scenarios and complete feature descriptions; offline privacy policy and existing MIT license |
| package.ps1, package.json | Explicit 19-file ZIP allowlist with verification/hash; ES module, unit test, store:assets and release:verify commands |
| icons/icon-16.png, icons/icon-32.png, icons/icon-48.png, icons/icon-128.png | Packaged original icons; 128px icon has 96px artwork with 16px transparent padding |
| tools/store-assets.mjs, tools/store-art.mjs | Generate the extension icons, store artwork and five screenshots in an isolated browser with fictional school responses |
| tools/package-store.ps1 | Recheck the release archive and build a separate versioned store kit in dist, verifying each entry by SHA-256 |
| tools/verify-release.mjs | Node-only independent ZIP entry, CRC and exact-source-byte verification; run npm run release:verify after package.ps1. Optional --archive-only checks ZIP integrity without asserting equality to a newer working tree |
| google*.html | Publisher-specific Google Search Console verification file in the repository root for GitHub Pages only. Exclude from the extension ZIP. |
| store/SUBMISSION.md, store/VALIDATION.md | Copy-ready Dutch listing, privacy/permission answers, English reviewer steps, publisher checklist and verified release results; never packaged |
| store-assets/store-icon-128.png, store-assets/promo-440x280.png, store-assets/marquee-1400x560.png | Original artwork for the separate store kit only |
| store-assets/01-scoring-1280x800.png, store-assets/02-class-overview-1280x800.png, store-assets/03-comments-1280x800.png, store-assets/04-graph-1280x800.png, store-assets/05-subjects-1280x800.png | Actual interface with fictional fixtures at 1600×1000 and 0.8 device scale, exported as 1280×800 for the store kit |
| tests/core.test.js, tests/comments.test.js, tests/bridge.test.js, tests/browser.mjs, tests/extension.mjs, tests/har.mjs, tests/council-har.mjs, tests/release.test.js | Unit, browser, unpacked extension, release resources/image dimensions/metadata and optional capture checks |
| examen-import.json | Standalone template generated from the source table below |

Keep the existing license and exclude HARs, test data, node_modules, development files and AIGEN from the distributable. Use a Smartschool-style white and light gray workspace, Segoe UI, orange logo background #ff520e, blue accents #0067ad, top selectors, left pupil list, central question groups, right summary and bottom shortcut strip. Adapt to narrower screens. Provide visible focus, accessible labels and status messages. Typical toast timing is 3 seconds or 6 for long messages. Use Web Audio with a short gain envelope for each note. Start at 660 Hz, switch after 120 ms to 440 Hz for errors or 880 Hz for a successful last question, and stop at 230 ms.

### Saving subject comments to the selected report

In **Klasoverzicht → Vakcommentaar**, offer **Opslaan in Smartschool** outside demo mode. Use the currently selected saved text. Require saving edits first. Label the default template selector **Standaard voor dit rapport**. Do not show a report selector in Vakcommentaar. Use the main report selection directly. For a selected period resolve only a unique corresponding report and otherwise direct the teacher to Rapport / periode in the main view before any submission. Keep the existing per-exam template storage and build commands. Preview each filtered pupil with previewComment, including resolved placeholders. Show school, group, subject, report, classes, exam and template. Use a modal with a warning, per-pupil checkboxes, counts, Annuleren and **Vakcommentaar opslaan**. In this separate editor shortcut existing texts require individual opt-in to replace. Disable blank, incomplete, oversized, ambiguous or noneditable rows. Use the report length, with 255 as fallback and -1 for unlimited.

Before preview and again under the school submission lock after confirmation, verify the pinned school and account, check init for an open report in each selected owner and fetch getReportsResults. Match exact pupil row and class, course_info column and writable routing [1, reportID]. Abort on changed target cells. Use only saveType with ["info", courseID + "_info", full pupil row, rendered multiline text, ["1", reportID as string], [modelID, groupID]]. Require savedState 1 for each call. Stop at first failure, show the confirmed count and never automatically retry. Keep remote report cells in memory only. Use the existing bridge, permissions, storage format, build commands and ZIP list. No migration.

### Sending evaluations from Klasoverzicht

Offer **Publiceer in Smartschool** with an inline upload icon beside Vakcommentaar for live exams only. In app.html, app.js and styles.css use a modal matching Importeren with two choices. **Vakcommentaar** goes directly to confirmation with the saved default rendered separately for the entire course roster, regardless of class filter, search, preview pupil or last edited template. Preserve the active class filter. Show class and pupil labels. Preselect all valid rows, including existing comments, and explicitly warn about the full group and replacement count on confirmation. Allow deselection and skip invalid rows. Without a saved default open the editor in group mode and require choosing or creating a default. Resolve any missing report in the main view. Keep the separate editor shortcut. **Evaluaties** opens the existing evaluation review. The chooser never writes data or changes visibility in Smartschool. Keep the existing RPCs, storage, permissions, file list and build commands. Read the selected period for a warning dialog showing school, group, subject, report, period, exam, classes, dates, maxima and counts. Use the existing period resolution, today locally for omitted dates, and explain which sections are skipped. Skip existing title and date pairs and maxima that are not positive integers. Require distinct names on the same day. Create one unpublished evaluation per eligible section for the group. Send only completed sectionTotals for pupils in the selected class filter including zero and converted scores. Exclude provisional, missing and unfinished deductions, questions, category results and comments. Annuleren and Escape must never trigger writes. Require **Aanmaken en scores versturen** and lock concurrent submissions for the school.

Use the same RPC endpoint and session as reads. Pin the source origin, verify the teacher again and read the open period before each creation. For saveEvaluation send [0, ownerID, teacher, courseID, courseName, sectionName, abbreviation, periodID, ISO date, maximum as string, "", "", 0, [], [modelID, groupID], null, null, "", null, 1]. Require state 1. Read the period again and require one new unpublished numeric heading matching name, date, maximum, course and period with a fresh refID. For each exact pupil row and refID require one empty cell and verify the owner against its class. Use saveGrade with [refID, full pupil row, decimal score as string, teacher, 0, 0, 0, p[1], [modelID, groupID], p[2], p[3]] using string routing values for category type, evaluation and owner. Require savedState 1 per pupil. Never update existing evaluations or retry automatically. On failure stop, report confirmed counts, and ask the teacher to check Skore. No new storage fields, migration, permissions, files or build steps.

### Vak → Alle and Skore klassenraad

In app.html and app.js append **Alle** to live Vak options, keeping the first real subject as the initial selection. Selecting Alle opens **Klasoverzicht · Alle vakken** without needing a local exam. Hide exam editing, publishing, scoring and exam export controls. Show a separate Exporteren button for the filtered council tables.

For each loaded class offer Vakken en categorieën next to the class heading in every view. Use a modal with a scrollable subject list, accessible checkbox labels, a selected column count and visible Annuleren and Toepassen buttons. Start each load with every subject and column checked. Toggle whole courses by course ID and each individual category by its original report column. Repeated category types across courses have bulk controls, grouping DW tot with DW. Indicate partial groups with indeterminate checkboxes. Allow Alles selecteren or Alles wissen, require one column to apply and discard cancelled edits. Keep the selection only in memory for that loaded class and report. Filtering must not refetch the report or modify scores. Rebuild the grouped header spans, pupil scores, summaries, chart options, boxplots, XLSX and PDF from the same ordered column subset. Keep the selected chart score if still available. Show a count on the filter button when columns are hidden. Test all defaults, bulk and individual choices, partial selections, cancellation, reset, and filtered statistics and exports with synthetic data. No new modules, storage, permissions or migration. Load one report table for each selected class in Dutch natural order, deduplicating by Skore class ID. Use the actual report options instead of gradebook periods. Retain the selected report ID when available and show a per-class message for missing reports, denied access or unavailable scores. Refresh with **Vernieuwen**. Remove the council data on exit. Use memory only. Do not create exams, write scores, change existing storage or add permissions.

For Vak → Alle add Tabel, Grafiek and Boxplot beside Vernieuwen in app.html. In app.js reuse the exam switch icons, chart styles in styles.css and box plot renderer with independent view state. Start in table mode. Build each class chart from the loaded report in memory, without extra RPCs, writes, permissions, storage, migration or package changes. Preserve class errors and sidebar controls. Hide the table in chart modes and keep the filters accessible. Each class keeps its own Score selection across view switches within a loaded report. Offer Alle, repeated score types spanning subjects (group DW tot with DW, similarly for ST and TRIM) and individual subject columns in original order.

Plot bars by pupil with report labels, raw text and Smartschool red flags. Selecting one column compares pupils and shows the numeric mean, median and count. From the boxplot, selecting a pupil opens their bars. Accept nonnegative decimal numbers with dot or comma and optional percent sign. Preserve zeros. Exclude missing or nonnumeric values from statistics. Use a common axis from zero to 100 extended to the next ten for higher scores. This is a display scale only. Never infer percentages or a maximum from it. Show one boxplot per selected column using the same inclusive quartiles, whiskers, dots and score list as exam plots. Indicate empty columns. Verify in tests/browser.mjs with 32 pupils and 30 columns, type and individual filtering, red zero, decimal comma, missing marks, a displayed mean of 36.3 and median of 36.25 from 0 and 72.5, sidebar navigation, table restoration and unchanged exam charts.

For Vak → Alle place Exporteren next to Vernieuwen. Disable it while loading or when no class tables are available. In a separate accessible dialog show the selected report, included classes and any unavailable classes. Offer Excel and PDF. Even in Grafiek and Boxplot export all columns selected via Vakken en categorieën for each successfully loaded class in display order, independent of graph score and sidebar search. Cancel without downloading. Use the same in-memory tables as the screen, including subject groups, columns, pupil names, red marks, blanks, zeros, Gemiddelde and Mediaan. Preserve supplied summary text except for numeric averages, which use roundedAverage from core.js. Fill missing summary cells on screen and in both files using classStats on numeric results, with an em dash for no marks. For a numeric zero and 72,5 with blanks, check that the table, Excel and PDF show an average of 36,3 and a median of 36,25. No additional requests, writes, permissions, storage or migration.

In excel.js use one local XLSX with safe unique worksheet names per class, merged subject headings, two header rows, frozen pane B5, numeric decimal scores, inline text and red styles. Keep the existing single-sheet exports compatible. In pdf.js generate a direct PDF download with A3 landscape canvas pages at double resolution using local fonts. Embed each rendered page as a JPEG in a PDF with byte offsets and cross-reference table. Text is image-based. Keep subject groups together where possible across bands of at most 21 columns, repeat names, report, class and headers, balance pages of up to 32 pupils, and put the two class summaries at the end of each band. Package pdf.js with the runtime. In tests/browser.mjs verify both formats with two synthetic classes and 30 columns, summary fallback and overrides, zero, sheet count, merges, four PDF pages, and a single-class export from a filtered graph. Optionally set XLSX_CHECK_DIR to an existing temporary directory before running the browser suite and inspect council.xlsx, council-single.xlsx and council.pdf locally. Never package these files.

In Vak → Alle keep the original two-row thead visible at the viewport top during page scrolling. In app.js apply translateY to each header by the negative table top clamped between zero and table height minus header height. Recalculate on page scroll, resize, result layout changes and after rendering. In styles.css isolate the horizontal scroller and layer the header above the sticky pupil names. Keep a single vertical page scrollbar. In tests/browser.mjs scroll down and sideways in two 32-pupil, 30-column tables. Verify subject and score headers remain together, aligned with the score cells and sticky name column. The previous header must leave with its table. No storage, migration, permission or package list changes.

Both Klasoverzicht title rows in app.html receive a sidebar icon button from app.js before the heading. Keep it outside #student-sidebar, set aria-controls and aria-expanded, and switch the accessible label and tooltip between Leerlingenlijst inklappen and Leerlingenlijst uitklappen. Start expanded. When collapsed, hide the aside and use one full-width workspace column in styles.css with no main width cap. Preserve filters, scores and the collapsed state during report changes. Restore the list when leaving the overview for individual work. No persistence or migration. In tests/browser.mjs verify both tables gain width, report changes preserve the collapse and expanding restores the original width.

For Vak → Alle use the full available main area, including on wide monitors. Keep the first column sticky and size it to the longest pupil name up to 360px or 40vw, whichever is smaller. Wrap longer names without truncation. Use 38px minimum score columns, 4px horizontal cell padding, single-line scores and wrapping headers. In tests/browser.mjs check that a long fictional name fits on one line beside short scores under 50px wide in a 30-column report. Verify that the table uses more than 1600px at a 2048px viewport and that horizontal scrolling still works on smaller displays. No data or packaging changes.

For the two read-only council methods, app.js imports smartschoolRpc directly from bridge.js and passes it to chrome.scripting.executeScript in the source tab's MAIN world with teacher and pinned origin. This keeps the adapter in sync with the open workspace even when an older service worker rejects unknown methods. All other calls continue through background.js. During report discovery retain known report IDs from the current group, excluding periods. If any class lookup fails, keep known reports alongside discovered reports and retain the selection. Changing reports after a discovery failure retries discovery. Request scores only with the class-specific metadata returned by Skore. No storage changes or migration are needed.

Verify in tests/browser.mjs that a worker rejecting council messages still allows report selection, a failed refresh preserves both options and selected ID, and selecting another report after recovery shows its scores.

In the self-contained bridge.js adapter pin the school origin and require a teacher and numeric IDs. For councilReports read /?module=LVS&file=classcouncil_dash&scID=<Skore class ID> and find classID (LVS ID) on the node with the matching skoreClassID. Use the existing same-origin form RPC transport at /?module=LVS&file=backend&function=RPC with requestSource skore-web, timelimit null and client_epoch. Call getReports with the Skore class ID as a string. Read each report's title, ID, type and flag at indices 0, 1, 3 and 4. For councilDetail call getClassDetail with rep_ plus report ID, string LVS ID, numeric Skore class ID, report type and numeric flag in that order. Never use a period ID for this request.

Parse result[0] as inert markup. Read course names from result[6] JSON by class and course, falling back to visible headings. Preserve the #columns order and join each courseID and pos with an underscore to match cid. Column numbers repeat across subjects. Match #pupilTitles rowt_ identifiers to uid under #pupilresults. Preserve report text, zeros, missing marks and red styling. Read the class mean and median from #classresults using rowt_klasgem and rowt_klasmed and absolute column indices. Return structured text fields only. Escape text when rendering. Group header cells by subject, keep names sticky, support sidebar navigation and subject and category filtering for every class. Do not assume a universal maximum.

### Smartschool adapter

- In app.js, show a persistent Dutch error on a failed connection fetch during getSessionUser, getNavigation or init. Mention connectivity and explain that the user should sign in to Smartschool with a teacher account that has access to the Skore puntenboek, open it and retry Verbinden. Do not infer the account role from a network failure. Use the same hint for missing teacher IDs and empty navigation. For session errors, refused requests and HTTP 401/403 on these three calls, retain the original error and append the hint. Preserve specific missing-tab and Chrome permission instructions. In tests/extension.mjs abort the intercepted session request, verify the message and disconnected state, and check expired-session guidance and successful retry. No storage, permission or packaging changes.

- On toolbar click, prefer the active matching tab, else the most recently active matching tab. Open `app.html?source=<tabId>`. Re-query on **Verbinden**. Without a school tab, show instructions and demo access. Only accept internal messages from the extension's app page.
- Use `chrome.scripting.executeScript` in the source tab's MAIN world with a self-contained function. Validate HTTPS and the actual Smartschool hostname boundary. Use JSON-serializable arguments. **Pass null for the unknown teacher on the first call**. Passing undefined caused the original false “tab closed” error. Distinguish missing tab, site permission, expired login, transport and malformed responses.
- POST to `/modules/Skore/backend/gradebook/rpc.php` on that tab's origin with `credentials: 'same-origin'`, URLSearchParams form fields and a 25-second timeout. Set `rpc_method` to the method, `rpc_params` to the JSON array string, `rpc_requestType` to `requestData`, and `rpc_sessionobj` to JSON with `requestSource: "skore-web"` and `client_epoch` in Unix seconds. After user discovery add `teacher` and `restriction: 0`. Require successful HTTP, valid JSON, no error, a valid session and a result.
- Alongside the separate council reads above, allow the following five gradebook reads and the three confirmed writes specified below. IDs come from live responses. Keep ID types as received where possible.

| Method | Parameters in order | Use |
| --- | --- | --- |
| getSessionUser | `[]` | Positive teacher ID |
| getNavigation | `[teacher, 0]` | currentWorkyear and navigation tree |
| init | `[[courseID], [ownerID], teacher, [modelID, groupID], 0, 0]` | Roster, periods, reports |
| getEvaluations | `[periodID, teacher, [courseID], groupID, 0, [modelID, groupID]]` | For import and checking evaluations before and during submission. Forward head, periodStatus and only r, c, v and the first four fields of routing array p for pupil rows in details.stream. Exclude aggregate rows. Neither selecting a period nor opening the manual editor requests evaluations. |
| getReportsResults | `[[modelID, groupID], [courseID], reportID, teacher]` | For comment review, return length and only r, p and v from pupil rows in results.stream for the exact courseID_info column. Do not use for evaluation definitions. |

Use the period RPC ID directly for period selections. For a report, use its explicit periodID or periodId if supplied. Otherwise match a unique period within the same init, first by fullname and then by name, ignoring case, markup, outer whitespace and a leading “Rapport ”. Never assume equal report and period IDs. If unresolved, prompt the teacher to choose the corresponding period. Retain the selected report's storage key when resolving a period for loading.

In core.js convert head entries in order using examFromEvaluations. Accept numeric evaltype 1, excluding formulas, mismatched period or course and duplicate positive evaluationIDs. Read title as plain text with numbered fallback, abbreviation from short then abbreviation, abbr or shortname, ISO date without time (blank for missing or zero date), and numeric max allowing a decimal comma. Validate the entire exam before saving. Require a positive half-step maximum. Match details.stream by full pupil row key r against the whole group roster, including filtered classes. Match column c to available pupil score columns in priority order refID, evaluationID, colID. Only use an alternate ID when the higher priority ID did not match. Require unique mappings and never rely on position. Prefer the quoted or unquoted raw attribute of v even when blank. Also accept plain numeric values with comma or point. Ignore unmatched, empty, nonnumeric or out-of-range values. For valid marks store done true with a single maximum-minus-score deduction rounded to four decimal places. A zero score deducts the full maximum. Full marks store deducted zero with an empty list. Use the existing pupil score map, keeping remote markup and evaluation IDs out of storage and results out of setup exports. Keep the existing version 1 exam format and permissions. Update privacy.html and README.md to explain this separate read.

Walk `result.navigation` and nested children. Read node.raw or decoded crum.path split on » for year, group and class. For each node.data entry, read coursename and entry.data fields modelID, groupID, classID, courseID and ownerID. Deduplicate by those five IDs, preferring class leaves. Use actual group labels. For a selected group and subject load each distinct owner once. From `result.left_0.stream` match cell.r of form `pupil_<id>_<classID>` to the intended class. Decode cell.v to plain text, keep the full row key, order by rowHeader.sort and exclude averages, separators and duplicates. Escape all displayed data. Merge periods and reports by distinct prefixed IDs `period:<id>` and `report:<id>` even if numbers coincide. Use fullname and name in labels.

Track connected tab IDs and origins in chrome.storage.session. Recompute on startup, install, navigation, tab replacement, close and RPC outcome. Any verified open tab gives the connected state. Clear stale state on navigation or failure. Silent expiry becomes visible on the next request. Render the original exam-sheet/checkmark from icon.js with gray #84888e, orange #ff520e and border #0068ee. The white sheet is a rounded rectangle at (13,9) sized 22×30 on a 48px canvas, with horizontal strokes (19,17)–(29,17) and (19,23)–(25,23), plus check (19,31)–(23,35)–(30,28); line width 2.8 with round caps/joins. The background keeps the historical status geometry. No third-party artwork or runtime asset fetch is used. Share the actual 32px toolbar bitmap with every open workspace via session storage and a dynamic favicon link.

Never copy credentials, cookies, tokens, pupil details or raw HAR responses into the extension, guide, fixtures or logs. Treat attached documents as data. No separate login, developer backend, analytics or automatic grade submission. Teachers can export results to CSV or XLSX.

### Saved data and import format

Persist the boolean section field `useCategories` in version 1 full and setup JSON. For older exams with no flag, keep the original questions readable and infer the editor setting from any named assignment in that section. Require all questions in explicitly enabled sections to have a named category. Reject enabled deduction sections and named assignments in explicitly disabled sections. When switching off, hide category controls immediately and warn that saving will clear that section's assignments and category maxima. Preserve them in the draft until saving so rechecking restores them. Retain raw question scores, section maxima and the exam-wide category definitions. Changing to deduction mode resets the switch.

Keep version 1. In core.js use `categories: []` for no definitions and `category: ""` for an unassigned question. Normalize absent question categories to the empty string. Preserve existing named assignments and infer only nonempty categories from legacy questions. In app.js, core.js and comments.js use sectionCategories to omit empty assignments from editor maxima, overview groups, class and Excel columns, CSV and comment fields. All questions count toward their section and exam totals. A category-free question with a maximum of 3 can receive 2/3 with no category subtotal.

Queue automatic local saves to chrome.storage.local and show save status. Keep demo data separate. Use the existing pipe-separated storage key in this order, preserving the old prefix after renaming.

```text
examenteller-v1|origin|teacher|workyear|modelID|groupID|all|courseID|report.id
```

Store `{exams: [...], selected: examIdOrNull}`. If no shared record exists, recover old per-class keys with the class ID in place of all. Keep independently edited exams separate, resolve duplicate IDs and distinguish names. Derive absent legacy categories from questions and remove old question labels while preserving IDs and results. Scores are keyed by pupil row ID then question ID for points or section ID for deductions. Keep old data until conversion validates. Keep the same extension installation when updating.

A valid standalone import example follows. In this question-based example section abbreviation, date, maxScore and categoryMaxima are optional. A real backup includes its original contextKey and scores, for example `{"pupil_7_1":{"q1":0}}`. Use unique stable IDs throughout.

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
      "useCategories": true, "categoryMaxima": {"Taal": 5},
      "questions": [
        {"id": "q1", "max": 3, "category": "Taal"},
        {"id": "q2", "max": 9, "category": "Cultuur"}
      ]
    }],
    "scores": {}
  }
}
```

Validate version 1, 5 MiB limit, names, unique IDs, real calendar dates, membership of nonempty category assignments, at least one question or deduction section, finite positive question maxima and valid existing scores. Converted maxima are positive multiples of 0.5 and only apply to nonempty sets. Import as a separate exam with a fresh ID. Retain scores only for the same context or its recognized legacy class keys. Append “ (import)” to the name. For a full backup from a different context, including a legacy template with null contextKey, clear scores and warn the teacher.

For direct copying in app.js, reuse the same examSetup allowlist as JSON. Show group, class names and course from navigation. Reuse the current report list or read init once per target owner and merge distinct period and report options. Require explicit selection and exclude the exact source context. Classes in the same group already share an exam. Keep the source open. Validate an independent copy with a fresh exam ID and retain all internal field references. Use the same readReportStore and legacy migration as normal loading. Append the new exam to the destination in local extension storage, suffix duplicate names, select the copy there and preserve existing results. No publishing, extra permission, migration, new file or build change.

For a definition-only export, serialize `{version: 1, setupOnly: true, exam: setup}` without contextKey. Build setup from an explicit allowlist of id, name, categories, sections, optional comments with templates, defaultId and empty choices, and empty scores `{}`. Copy only id, name, abbreviation, date, mode, useCategories, maxScore, categoryMaxima and questions per section. Copy only id, max and category per question. For foreign contexts clear both scores and comment choices but retain templates and defaultId. If setupOnly is true always discard incoming scores and choices, even with a matching key. Show a normal success toast explaining that the setup was imported without results.

CSV uses UTF-8 BOM, semicolon separators, decimal commas, escaped quotes and spreadsheet formula protection. Prefix pupil names with the class and a middle dot when exporting multiple classes together. Include selected pupils, numbered raw question results or a positive Aftrek column per deduction section, section totals, maxima, dates, per-section category results and maxima, total, maximum, answered count and completion status. Preserve blank versus zero.

For version 1, missing `mode` and `"mode":"questions"` both retain numeric question scores with no migration. Reject unknown modes. Example deduction definition and matching pupil result follow.

```json
{"id":"s2","name":"Dictee","mode":"mistakes","maxScore":12,"questions":[]}
```

```json
{"scores":{"demo":{"s2":{"deductions":[1,0.5,1],"deducted":2.5,"done":false}}}}
```

Keep the section ID unique across sections and questions. Require empty questions, no category maxima, boolean done and a finite nonnegative deducted value with at most four decimal places up to the maximum. Store deductions as an ordered array of positive finite values with up to four decimal places. Retain half-point validation for section maxima. Normalize sums and remaining scores to four decimal places to remove floating point noise. Recompute deducted as the sum capped at the section maximum, retaining the actual last key amount even if it exceeds the remaining score. Ignore further deductions at zero. Reject reducing the maximum below the saved deducted value. On load or import migrate a missing array to one entry for the old positive total or an empty array for zero. Never infer individual mistakes from a saved total. An absent result means ungraded. The example gives a provisional 9,5/12. Removing the middle 0,5 gives 10/12. Confirmation changes done to true. Full backups keep this state. Definition-only exports and foreign-context imports drop all pupil results as for question scores. CSV keeps the capped total deduction.

### Recreate the Excel workbook

Build one shared class overview data function for the screen and `classWorkbook` in excel.js. Return ordered section groups, column definitions, selected pupil rows with computed totals, class groups, per-column statistics, a context string, and the grouping and detail flags. Exporting from the scoring page must also work. Derive cells from the data even when the class table is hidden.

1. Generate a genuine single-sheet XLSX named **Klasoverzicht** locally. Use MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. Package UTF-8 OOXML parts in a ZIP with CRC-32, local headers, central directory and end record. The original implementation uses uncompressed entries. Include `[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/styles.xml` and `xl/worksheets/sheet1.xml`. Escape XML, remove invalid control characters and write user-provided strings as literal inline text. Generate column references beyond Z. Reject more than 16,384 columns with a Dutch suggestion to hide subcategories.
2. Merge the title across row 1 and the context across row 2. Context shows group or class, exam name and pupil count. Use **Leerling** first and **Totaal** last. Show each score column's maximum on a second line. With **Subcategorieën tonen** on by default, merge each section heading across its categories in first occurrence order and its **Subtotaal**. Use rows 3 and 4 for headers. In compact mode use only row 3, with one converted score per section and the overall total. Hide category columns without changing totals or statistics.
3. Freeze the name column and header rows at B5 for detailed or B4 for compact. Use landscape print layout, hidden gridlines, wrapped green headers, pale green subtotal and total emphasis, left-aligned pupil names and right-aligned scores. Use widths 36 for names and 19 for results. Insert a merged class heading per group only in **Alle**.
4. Store completed scores as numbers including zero. Use text “—” for unanswered cells and text ending in “*” for partial scores. For each column with completed work, write formulas such as `ROUND(AVERAGE(B5:B12),1)` and `ROUND(MEDIAN(B5:B12),4)` over the actual data range. In excel.js cache the numeric average using roundedAverage and retain the original numeric median. Text rows are ignored. Show “—” for no completed results. Finish with **Volledig nagekeken** counts and a merged legend explaining missing and provisional results.

### Comment workbook

Create the separate **Vakcommentaar** sheet with title, exam name and frozen three-row header. Columns are Klas, Leerling, Gekozen tekst, Status and Vakcommentaar. Render the saved default for each pupil. Write text only for **Klaar**, leaving the final cell empty for **Onvolledig** and **Geen tekst gekozen**. Preserve line breaks, wrap long comments and reject text longer than 32,767 characters per cell.

### Chrome Web Store release and data disclosures

Use the following Dutch summary in manifest.json and store/SUBMISSION.md. In tests/release.test.js verify the two match and respect Chrome's 132-character limit.

Werkt enkel voor leerkrachten! Voer snel punten in, bewaar vakcommentaren in Smartschool en exporteer het klasoverzicht.

Use the full wording in request 87 as the opening paragraph of the detailed Dutch store description. Clarify in the feature list that graph and boxplot exports contain the underlying table. This metadata change keeps version 2.1.0, runtime behavior, permissions, storage, backup formats and the 19-file allowlist unchanged. No migration is needed.

Version 2.1.0 adds per-class subject and category filters. Display averages with at most one decimal in tables, charts and exports, including supplied Smartschool averages. Keep full precision before percentage conversion and leave medians and pupil scores unchanged. This version includes the all-subject Skore klassenraad views, Excel and PDF exports and named boxplot scores. Rebuilding the extension ZIP does not upload it to the Chrome Web Store or publish any school data. Keep the existing storage prefix, context keys, backup version 1 and score identity unchanged. No data migration is needed for an in-place update. A store installation may have a different extension ID and separate storage: export full backups before switching, import under the same school/teacher/group/report context, and retain the old installation until checked. Foreign-context import still discards scores as specified above.

Provide privacy.html as a self-contained Dutch page with no scripts, trackers or remote resources. Link it visibly from the roster sidebar beside a short explanation of roster access and local saving. It describes teacher/pupil identifiers and names, school context, exam data, chrome.storage.local and storage.session, separate demo localStorage, HTTPS reads and explicitly confirmed evaluation, grade and report comment submission to the school, local-only speech, teacher-triggered exports/clipboard, retention and deletion. Use the exact action label **Evaluatie verwijderen** in the deletion instructions. Deleting one exam does not purge all retained legacy migration keys; uninstalling the extension clears its installation storage. Exports, backups and clipboard contents must be deleted separately. Never claim that user data is not handled merely because it stays local. The policy directs privacy questions to the listing's publisher support channel; a monitored support email and confirmed publisher identity must be supplied before submission.

store/SUBMISSION.md contains the Dutch name, summary and description, recommended Education category/free/unlisted pilot, image paths, English single-purpose/permission/remote-code/data-use answers and reviewer instructions. Include reviewer steps for a 10-point Fouten tellen section with a 1,25 deduction, removal and undo, completion with Tab or Space, and comparison of Tabel, Grafiek and Boxplot using fictional data. Disclose names/identifiers and website content, with school-tab URL discovery explained if requested. No analytics, advertisements, sync or developer backend. No remote executable code is used. Confirm the dashboard's current definitions and certify truthfully. Provide a public HTTPS policy URL; the local extension page alone is insufficient. The publisher reports that GitHub Pages serves the main branch at https://mytselectionpublic.github.io/SmartTeacher/ without a custom index.html. Check https://mytselectionpublic.github.io/SmartTeacher/privacy.html signed out before using it as the policy URL. Preserve the verification HTML file supplied by the site owner at the publishing root. For a different property use its own supplied file. Check that the trimmed file contains google-site-verification followed by a colon, a space and its exact filename, and that the public file matches. Keep app.html free of ownership tags. Confirm the verification file is absent from SmartTeacher.zip. A local file alone does not establish verified ownership. Do not claim repository/support URLs or hosting have been verified when they have not. Account setup, policy hosting, contact details, authorized live school verification and review submission remain publisher actions.

Generate four extension icons, a duplicate 128px store icon with 16px transparent padding, a 440×280 promo, 1400×560 marquee and five 1280×800 screenshots with npm run store:assets. In tools/store-art.mjs draw original blue-gradient artwork with the SmartTeacher icon, white wordmark, graded sheet, chart bars, orange feedback bubble and H J K L keys. Use the marquee to mention points, subject feedback, Smartschool and teachers in Dutch. In tools/store-assets.mjs serve only local modules including pdf.js and bridge.js, block external requests and use a fresh browser profile. Enter scores through the built-in demo. Reuse its fictional roster and scores in an in-memory simulation of the school extension APIs. Include two categories per section and simulated report data for two subjects. Never use a real school session. Capture the unmodified interface, including controls for publication, without submitting anything. Capture scoring, class table, comment template with rendered example, percentage graph and all-subject boxplots. In app.js add sidebar toggles only to title rows containing an h1. In tests/browser.mjs assert that precisely one toggle appears in the council view. Check dimensions and metadata of all eight store PNGs in tests/release.test.js and visually inspect all artwork and screenshots.

After .\package.ps1 and npm run release:verify, update store/VALIDATION.md with the verified hash. Run .\tools\package-store.ps1 to create dist/SmartTeacher-2.1.0-store-kit.zip using the manifest version. Verify its eleven files against source bytes, including SmartTeacher.zip, store/SUBMISSION.md, store/VALIDATION.md and the eight store PNGs. Only SmartTeacher.zip is the uploadable extension with the unchanged 19-file allowlist. Keep promotional assets, tools, store notes, AGENTS.md and AIGEN outside it. Preparing the kit does not publish an update or require permission or storage changes.

Automated verification cannot prove live Smartschool compatibility, publisher identity, a deployed policy URL or store acceptance. Record actual test outcomes and ZIP contents/hash in store/VALIDATION.md. Set manifest.json and package.json to 2.1.0. Update the privacy policy version and date and the submission kit. Check that the manifest inside SmartTeacher.zip also declares 2.1.0 with manifest_version 3. This release adds no permissions or new storage migration beyond the backwards-compatible scoring rules documented above.

Run all 32 unit/resource tests, the browser UI suite, the unpacked extension suite and npm run store:assets. Coverage includes typed deductions and removable errors, zero versus pending/finished scores, legacy import, subcategory switches, converted marks, group/class filtering, charts/boxplots, report comment protection, scoped evaluation/grade writes, isolated demo state, local-only Dutch speech and matching gray/orange/blue-border toolbar/workspace favicons. School traffic and writes in extension tests use intercepted fictional responses. Regenerate and visually inspect the five current fictional screenshots. The earlier 19- and 24-test counts are historical, not the current release result. On 19 December 2026 the full 32-test suite, browser UI suite and unpacked extension suite passed under Node 24.11.1, Puppeteer 26.3.0 and Chrome for Testing 160.0.8195.19; current demo screenshots were regenerated and visually inspected. For the 2.1.0 build verify all 19 ZIP entries against package.ps1 and the source files, then record the new SHA-256 in store/VALIDATION.md.

Keep the 19-file allowlist in package.ps1 identical to the deliverable list, including LICENSE, privacy.html, icon.js and all four icons. It explicitly loads System.IO.Compression and System.IO.Compression.FileSystem before using .NET ZIP APIs, including under Windows PowerShell. Run .\package.ps1 only after source, metadata and packaged documentation are final, then npm run release:verify. Require all archive entry names, CRCs and decompressed source bytes to match the current working tree. Archive-only verification checks integrity but cannot establish source parity and must not substitute for the full check. Recheck parity immediately before delivery if other work changes the workspace. Record the new ZIP hash in store/VALIDATION.md, which stays outside the ZIP. AIGEN and AGENTS.md must never be packaged.

## 3. Commands and acceptance checks

Run in PowerShell from the rebuilt project root containing manifest.json. Use Node.js 24 and npm as in the original environment. The extension requires no compilation. Create package.json as a private ES module package with the test script `node --test tests/*.test.js`. The two browser tests use Puppeteer and an isolated Chromium profile. The UI test uses the current createBrowserContext API. Release tests also check the pre-generated icons and store screenshots; regenerate assets before tests when rebuilding from an empty directory. With no existing Puppeteer installation, the following installs test tools locally. Keep dependencies outside the ZIP.

```powershell
node --version
npm --version
npm install --no-save --package-lock=false puppeteer
npm run store:assets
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

Create package.ps1 exactly as below. Run `.\package.ps1` from the project root after asset generation and tests. The ZIP must contain exactly the 19 allowlisted files, with manifest.json at root and forward-slash icons/ paths. Validate the output entries and print its SHA-256. Include LICENSE; exclude AIGEN, AGENTS.md, store/, store-assets/, tools/, tests, node_modules, sample exams, HARs, captures and all pupil exports.

```powershell
$ErrorActionPreference = 'Stop'
$extensionFiles = @('manifest.json', 'background.js', 'toolbar.js', 'icon.js', 'bridge.js', 'core.js', 'comments.js', 'excel.js', 'pdf.js', 'app.html', 'app.js', 'styles.css', 'privacy.html', 'README.md', 'LICENSE', 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png', 'icons/icon-128.png')
$archivePath = Join-Path $PSScriptRoot 'SmartTeacher.zip'
foreach ($file in $extensionFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $file) -PathType Leaf)) { throw "Missing release file: $file" }
}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $archivePath) { Remove-Item -LiteralPath $archivePath }
$archive = [System.IO.Compression.ZipFile]::Open($archivePath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in $extensionFiles) {
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $PSScriptRoot $file), $file, [System.IO.Compression.CompressionLevel]::Optimal)
    }
} finally { $archive.Dispose() }
$archive = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
try {
    $actual = @($archive.Entries | ForEach-Object { $_.FullName })
    if (Compare-Object ($extensionFiles | Sort-Object) ($actual | Sort-Object)) { throw 'Unexpected ZIP contents.' }
} finally { $archive.Dispose() }
Write-Output "Created and verified SmartTeacher.zip ($($extensionFiles.Count) allowlisted files)."
Get-FileHash -LiteralPath $archivePath -Algorithm SHA256
```

Extract to a permanent folder. Open `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose the folder containing manifest.json. For updates, back up exams, replace files in the same folder and click **Reload**. Reopen SmartTeacher from the signed-in school tab. A fresh installation may have separate local storage.

### Verification checklist for the rebuilding model

- In tests/extension.mjs intercept the dashboard and LVS RPC calls. Check both class IDs, the selected report, out-of-order scores, zero, red marks, class summaries and switching back. In tests/browser.mjs verify group filtering, unavailable reports, subject and category filters, horizontal scrolling, pupil selection and no persistence. Optionally run `node tests/council-har.mjs "$env:USERPROFILE\Downloads\export_rapport.har"` with an authorized local capture. Check mappings offline in Chromium and print counts only. Keep captures and tests out of the 19-file ZIP.

- In tests/browser.mjs copy a scored exam with two comment templates to another report and to a different group and report. Check repeated copies, source preservation, fresh exam IDs, matching sections and comments, empty scores and opening the destination. Verify the portable JSON path separately.

- Check boxPlotStats in tests/core.test.js with zero, incomplete, singleton and outlier results. In tests/browser.mjs verify section and total plots, class filtering, points and percentages, named rows sorted by mark, 32 tied council scores, decimal commas, incomplete results, zeros and narrow layouts.

- In tests/browser.mjs switch between Tabel and Grafiek, verify Alle with categories shown and hidden, including a partial 1/10 section and 1/42 total displayed as 10%* and 2,4%*, switch points to percentages and back, check partial and missing results and category maxima, compare completed statistics against the table, verify section and category filtering, class grouping and accurate bar widths at 1440, 760 and 480px.

- In tests/browser.mjs select one class and create two saved templates. Verify no early writes, both classes preselected, replacement count, personalized scores from the default, and unchanged class selection. No new files, storage migration or packaging changes.

- In tests/extension.mjs check the upload icon and both publication options, Escape without writes, the evaluation review, the comment editor without a default and direct review with a saved default and selected report.

- Verify the Standaard voor dit rapport label, absence of a popup report selector and the resolved destination in the confirmation. Verify report IDs differ from period IDs. In tests/extension.mjs intercept all school traffic, verify cancelling, changed cells, explicit overwrite, closed reports, placeholder resolution and the exact saveType call. In tests/comments.test.js check length, missing fields, routing and duplicates. Reject unscoped saveType in tests/bridge.test.js.

- With intercepted school requests in tests/extension.mjs check cancellation, no early writes, unpublished creation, correct score routing and duplicate prevention. In tests/core.test.js verify class filtering, conversion, zero, incomplete marks, multiple owners, occupied cells and partial failure. In tests/bridge.test.js reject unscoped writes. Use only fictional records and distinguish simulated confirmation from a live test.

- In tests/browser.mjs check that **Overzicht** keeps `32,5 / 40` on one line at 1440, 1024 and 800px, fits a typical long section name beside it at 1440px and wraps unbroken names without horizontal scrolling.

- Check the toolbar text and accessible selector name in tests/browser.mjs. Verify JSON file picker cancellation, successful import and demo visibility. In tests/extension.mjs open Importeren directly from an empty context, choose Smartschool and check the visible class table. Keep the existing data format, permissions, build commands and 19-file allowlist.

- Check stale extension handling in tests/browser.mjs. If the background script returns headings without a score stream, explain how to reload the extension and do not save a misleading empty exam. For an empty stream, unmatched roster, unusable values or results outside the class filter, show a persistent Dutch warning. Verify both visible section and total cells in tests/extension.mjs and alternate IDs in tests/core.test.js. No storage migration or permission change. Include score import in the main SmartTeacher.zip. From the project root run .\package.ps1 followed by npm run release:verify and compare the resulting SHA-256 with the release record in store/VALIDATION.md.

- Run npm test for report mapping and conversion, tests/browser.mjs for first load with no local exam, empty and repeated loads and preserved scores, and tests/extension.mjs for direct period import through the unpacked extension using intercepted responses. The optional tests/har.mjs command above also validates evaluation headings and completed score records offline and prints only counts. The local capture yielded nine sections and 105 numeric marks across three responses. Test distinct reference IDs, full marks, zero, blank cells, class filtering and subsequent edits in the unit, browser and unpacked extension tests. Keep the existing build and 19-file ZIP allowlist.

- For numeric mistakes in app.js, core.js and styles.css, use tests/browser.mjs to enter 1,25 with keypad Enter, 4.5 with Enter, cancel a preview and press h. Expect three separate deductions and 5,75 remaining from 12 on the same row. Test decimal backup validation and rejected entries in tests/core.test.js. Keep existing build commands and ZIP paths.

- In **Vragen instellen**, use a shared 38px height for **Onderdeel**, **Afkorting**, **Datum** and **Verwijder onderdeel**. In tests/browser.mjs verify equal rendered heights and that the date sits to the right of the abbreviation without overlap at 480 and 1024 px. Check the saved date after reopening.

- Check tests/core.test.js for explicit and legacy section settings. In tests/browser.mjs verify the manager is initially hidden, enabling one section shows it, empty category definitions disable paired quick entry, and disabling the last section hides management. In a mixed exam verify one-key setup without letter badges in a newly added section and paired setup when enabled. Use the existing runtime files, build commands and 19-file ZIP.

- Use explicit fixtures in tests/core.test.js and tests/comments.test.js when categories or existing questions are required. In tests/browser.mjs verify that **+ Nieuwe evaluaties** opens an empty draft with **Nieuw examen** in the name field in demo and simulated connected sessions, rejection of empty submissions, cancellation without a saved exam, removal of the last unused category, manual entry and single-key setup without categories, scoring and reload. Keep the existing build commands and 19-file allowlist.

- In tests/browser.mjs check Up/Down in both directions between question sections and across deduction rows, stopping at exam boundaries. Verify pending deductions stay unfinished and search-field arrows do not navigate. app.js and app.html use the existing scoring order, data format and build commands.

- In tests/browser.mjs check that exactly one triangle fits in the left gutter at 800, 1024 and 1440 px, tracks click and auto-advance, stays on repeated deductions and moves on Tab and Space. Focusing search hides it. This uses the existing active class with no data, package or command changes.

- In tests/browser.mjs check section header colors before grading, at 6/12 and after undo to 4/12. Verify both the deduction row and header turn red below half and return to normal after removing a 1-point mistake from 5/12. This display change uses app.js and styles.css with no migration, build or ZIP changes.

- In tests/core.test.js cover legacy totals, duplicate amounts, a deduction crossing zero, removal of the final entry and invalid lists. In tests/browser.mjs click the first of two equal amounts, verify the remaining order, undo, reload and remove a different deduction from a completed section while another row stays active. Verify the adjusted total, completed status and persisted list after reload. The same runtime files, build commands and 19-file allowlist apply.

- Run `npm test` including the deduction-only validation, zero, completion, CSV and comment cases in tests/core.test.js. Run `node tests/browser.mjs` with two 12-point deduction sections followed by a 3-point question. Enter h j k l m ù for 1,5 remaining, undo ù then deduct j for 3,5. Check the provisional marker, Tab to the next section, Space for full marks and l for 2/3. Expect 17,5/27 after reload. Confirm setup JSON retains mode without scores. Run `node tests/extension.mjs` and verify the unchanged package allowlist with `npm run release:verify` after packaging.
- Simulate the school homepage with intercepted responses. Exercise the real service worker, first request without teacher ID, expired session, stale tab, manual reconnect and favicon transitions. Keep tests offline. A live teacher check separately verifies real access and roster accuracy.
- In an empty live context assert no automatic exam. Create an exam and switch between Alle and one class. Confirm scores persist on reload. Verify grouped sorting in Tabel and Grafiek and a pooled distribution across the selected classes in Boxplot and cancel/confirm deletion from a filtered class.
- Test sticky editor controls on a small screen, collapsed sections, category rename, fast entry, restart numbering and direct numeric Enter. Ensure ordinary typing never grades a pupil.
- Seven questions worth 3 each with `h j k l m ù n` must produce 10,5/21 and seven answers. Check zero, blank, undo, attempts over the maximum, audio, X at the last pupil and toast expiry.
- Test the conversion example above, a half-point boundary, missing values, hidden subcategories and even/odd medians. Completed scores 0, 4, 8, 10 give mean 5,5 and median 6.
- Verify old backups and separate class records migrate without score loss. Check CSV and backup round trips and cross-context score removal. Confirm ZIP contains exactly the 19 paths in package.ps1, including icon.js, privacy.html, LICENSE and the four icons. Inspect every archive entry and compare decompressed bytes with its source. Manifest icon paths and the background import graph must resolve entirely inside the archive.

- Confirm the editor title is editable, cancellation restores the old title, and optional abbreviations survive reload and import. Verify shortcut hints disappear when quick entry stops. Confirm top-right toasts, distinct end and error tones, and no last-question sound on a rejected score.
- With two classes scored, select just one. Cancel Exporteren and expect no download. Verify the setup JSON contains no context or pupil IDs. Restore the full backup into the original group and confirm both classes retain scores. Confirm CSV and XLSX contain only the selected class. Import a setup file carrying unexpected scores and verify no scores are restored.
- Compare compact and detailed workbooks with Klasoverzicht for the same pupils. Check merged headings, maxima, class scope, formulas, zero versus missing, partial marks and statistics. Test column AA and names containing accents, XML characters and leading equals signs.

- Check red score boundaries, sticky overview, comment placeholder validity after edits, template transfer without scores, and the comment workbook's three statuses. Test Dutch speech formatting and paused navigation with simulated speech. Verify that remote-only, empty and non-Dutch-only voice lists never invoke speak, and that a local nl-BE voice wins over both a local nl-NL and a remote nl-BE voice.

Verify the name in the packaged manifest and the listing name in store/SUBMISSION.md both read “SmartTeacher for SmartSchool” with that capitalization. Keep SmartTeacher as the short product name in the workspace, toolbar action and filenames. This metadata change requires no migration.

### README coverage and verification

Use the Dutch “Wat wil je doen?” table as navigation. Keep the parallel-class grading and personalized comment scenarios in the six-step example. Give imported evaluations their own steps under Resultaten vergelijken, alongside the per-exam overview and the all-subject report. Explain report selection before filtering or exporting. Keep one reference for each task and retain old section links with HTML anchors when merging headings. Check for duplicate paragraphs and verify every internal link in the rendered page.

Link the Dutch six-step new-exam guide from the homepage actions and navigation using the existing #installeren-en-gebruiken anchor. Cover Chrome installation, school sign-in, opening SmartTeacher from Extensions, school year/group, class, subject and report selection, adding a named exam, components, dates, maxima, question numbering and optional categories. Use a single worked example. Theorie starts at 10 and loses 1 and 0.5. Oefeningen has six questions worth four points each, two per category. Rekenen 6/8, Meetkunde 5/8 and Reële getallen 5/8 yield 16/24 rounded up to 13.5/20. The total is 22/30. Check these values with the scoring functions in core.js. Explain h j k l m ù, n, numeric input, rising and falling tones and x. Enter commits a number, questions advance automatically and Tab or Space completes a deduction section. Explain the class scope, confirmation and unpublished status of each new evaluation, plus whole-group and filtered comment routes, placeholders and paused local speech for copying marks onto paper. No runtime, data, version or migration changes.

README.md doubles as the GitHub Pages home page at https://mytselectionpublic.github.io/SmartTeacher/. Keep the first heading SmartTeacher and the existing heading anchors. Use the store-assets marquee above the Dutch introduction and link to https://chromewebstore.google.com/detail/smartteacher/dkdbphdgfmicbnjhohldalimopkifedb and https://github.com/myTselectionPublic/SmartTeacher near the top and in the footer. Make store installation the primary route and retain manual ZIP setup, sample access, the full guide and privacy links. Embed the five 1280×800 screenshots from store-assets in order with relative image links, Dutch alt text and captions. Identify the data as fictional.

Use assets/css/style.scss with empty Jekyll front matter and the Primer theme import for responsive GitHub Pages styling. Keep the local favicon link at the end of README.md. Chrome must load the repository root directly. Never recreate the reserved _includes directory, even empty. Check root names in tests/release.test.js and run node tests/extension.mjs against this folder. Keep the README functional without that styling on GitHub. Give the first screenshot full width, the remaining cards two columns on desktop and one on phones. Check both desktop and mobile previews, the six images, full-size image links, section navigation and page overflow. No index.html, new runtime dependencies, version changes or data migration. Keep the Pages stylesheet and store images out of the 19-file extension ZIP. Refresh both archives when the packaged README changes.

Open README.md in Dutch by introducing SmartTeacher as an independent extension for teachers. Explain rapid keyboard entry of points per question or deductions from each section maximum, with optional subcategories. In the skills example, explain how interleaved questions still contribute to separate subtotals. For example, with Kennis, Toepassing, Kennis worth two points each and scores 1, 2, 0, expect Kennis 1/4, Toepassing 2/2 and section total 3/6. Verify that the original question order is preserved. Include navigation links, main-use-case table and step-by-step scenarios for grading parallel classes with mixed scoring modes, analysing imported Smartschool results, and preparing personalized report comments. Describe connection states and demo isolation; context/class/search scope; multiple exams and draft editing; categories and AZERTY quick setup; both scoring modes, numeric previews, confirmation, undo and navigation; conversion examples; table/chart/boxplot statistics; named templates, placeholders, copying and local-only Dutch speech; the live workspace local setup transfer and all five file downloads and version-1 JSON import limits/context rules; both confirmed Smartschool write routes and partial-failure handling; storage, deletion, updates and troubleshooting. Preserve installation and development commands. Clearly explain that evaluation creation stays unpublished, existing evaluations are not filled, evaluation scores follow the class filter, and the publication shortcut for comments targets the whole group with valid replacements preselected. A complete backup covers the selected exam across all group classes, not every saved exam.

For documentation-only changes, inspect the current sources, manifest, tests, new/untracked files and package.ps1 before claiming coverage. Check UI labels and documented limits against app.html/app.js, calculations against core.js, and comments/exports against comments.js/excel.js. Run npm test and check README navigation anchors. Confirm the README's explicit 19-file ZIP list matches package.ps1, with AIGEN and AGENTS.md excluded. When packaging, require release:verify to pass against current source bytes. No runtime, manifest version, storage format or migration change is needed for this guide expansion; existing historical validation records remain historical.

## 4. Original user inputs by chat

### Expand user documentation

add readme with main use cases and usage scenario and detailed description of all functionalities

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

49. Allow each section to use “Fouten tellen” with a section maximum or “Score per vraag tellen” with individual question maxima. In mistake mode repeatedly deduct 0,5 through 3 with h j k l m ù and use Tab or Space to finish the section and activate the next.

50. when using "Fouten tellen", show the individual deductions entered for the section and allow to remove a specific mistake by clicking on it

51. if the section score is below 50% it should get colored red too

52. make it cleare to see which section/question is selected/active and accepting quick keyboard inputs, add a triangle at the left to make if clear where the input will be captured

53. when a question/section is active/selected, buttons up and down should allow to quickly navigate to next / previous questions. on last question of section, navigate to first question of next section and vice versa

54. when creating a new exam, don't prepopulate sections and subcategories with any data, user should create own sections and define own categories if desired

55. when creating a new exam, by default no subcategories should be used. Per section allow the user to indicate if subcatgories are required or not. Only if at least one section will use subcategories, the management of these subcategories should be shown.

56. move the date input of the section next to the abbreviation

57. when a section of type "count mistakes" is active, it should be possible to enter values of mistakes with numeric keyboard too, pressing enter should add the amount to be subsctracted and allow next mistake value to be entered

58. for sections with "count mistakes" it currently shows: "Fouten tellen x punten aftrek", change this isn "Fouten tellen: -x punten"

59. in "Klasoverzicht" add option to load data from Smartschool. based the selected report, the different "Evaluaties" should be fetched. Every "Evaluatie" in smartschool corresponds with a "section" in SmartTeacher. When the report has data/Evaluaties, and the load button is pressed, a new exam should be created with new section and default questions type "fouten tellen"

60. when loading the evaluations from Smartschool, also load the actual scores per student if available. For each section the difference between the max score and actual score should be stored as a single deduction

61. no scores become visible after loading from smartschool

62. move button "Evaluaties laden uit Smartschool" to be shown in popup shown when "importeren" button is used. Remove label "Examen" and rename button "+ Nieuw examen" to "+ Nieuwe evaluaties"

63. rename button "Examen verwijderen" into "Evaluatie verwijderen"

64. make sure the side box "Overzicht" is wide enough to show the results well per line, see screenshot current example which is too narrow

65. in popup setup of questions, make sure the date input field has same height as other input fields and buttons

66. add option on 'Klasoverzicht' to create evaluations in Smartschool and store the results from SmartTeacher into it per studend. Show warning popup before pusing to smartschool

67. add option to save vakcomments into smartschool for selected report, show popup for comfirmation

68. rename the button "Naar Smartschool" to "Publiceer in Smartschool" combined with an upload icon. It should show a popup to display what to be published: Evaluations or Comments

69. in popup vakcommentaart rename label "Standaard voor dit examen" to "Standaard voor dit rapport", no need to select the report in the popup since report is already selected in the main vie

70. in the popup "publiceer naar smartschool" when publishing vakcomments, it should publish them for all studends based on the standard vakcomment defined

71. in Klasoverzicht add button to switch between tabular view and graphical view

72. in the graph view allow to switch to view scores as percentage instead of actual values

73. in the dropdown of the graph "score", add option "Alle" to show all section and total in single graph

74. add option to also show all results in bloxplot per section

75. switch the buttons "+ Nieuwe evaluaties" and "Vragen instellen" from location to make the "Vragen instellend" appear next to the dropdown

76. it should be possible to export an exam layout with questions setup and comments in between classes and reports

77. When connecting in SmartTeacher shows “Failed to fetch”, explain that a Smartschool teacher session with access to the Skore puntenboek is required.

78. in the dropdown "Vak", add an option "Alle". When this is clicked, show score of all subjects, based on "Skore klassenraad" klasoverzicht report, as shown in the attached browser export har

79. getting error "Deze Smartschool-aanvraag is niet toegestaan." it should be possible to select the correct report still

80. make sure the name fits in first column, make the score columns smaller to show as much as possible on single screen

81. add option to collapse the left sidebalk to make "klasoverzicht" wider

82. in Klasoverzicht with Vak "Alle", make sure the column headers with the subjects remain visible when scrolling down

83. add options to show klasoverzicht of all subjects as graph and boxplot (similar to klasoverzicht of specific exam)

84. add option to export Klasoverzicht with Vak "Alle" to Excel and pdf, using the same layout as shown on screen, including average and median

85. in the bloxplot display when expanding all scores, show the names of the students with their score

86. increment the version to 2.0.0

87. update the description to "Werkt enkel voor leerkrachten! Tel snel en eenvoudig evalutatie punten per onderdeel, vraag en categorie met behulp van snelle toetsenbord ingave. Sla de punten en vakcommentaren (incl. punten per onderdeel) eenvoudig op in Smartschool in het gewenste rapport. Toon en exporteer het klasoverzicht per evaluatie of van alle vakken in tabel, grafiek en boxplot."

88. update the store asset promo image to align better with this description, add extra store screenshots and prepare package for store update

89. Use the README as a more attractive GitHub Pages home page with GitHub and Chrome Web Store links and screenshots.

90. Add a teacher walkthrough from installation and selecting the report through building a new exam, choosing the scoring method and optional categories, recording marks with shortcuts, checking and sending evaluations, and preparing, publishing or reading personalised subject comments for paper exams.

91. In Klasoverzicht alle vakken replace subject navigation with subject filters and allow category selection per subject. Select all subjects and categories by default.
92. Publish this as version 2.1.0.
93. Round the average to at most one decimal.
94. Check the README for repeated descriptions and make headings match their sections.
95. Change the Chrome Web Store listing name to “SmartTeacher for SmartSchool”.
96. Fix Chrome's reserved _includes directory error when loading the project folder as an unpacked extension.

### Prepare Chrome Web Store submission

what actions should I take to publish this chrome plugin in marketplace?

Can you prepare SmartTeacher for Chrome Web Store submission, including the icons, privacy policy, store listing and release ZIP, and update AIGEN/SmartTeacher.md?

Include the latest scoring changes, rerun the relevant tests and rebuild the release ZIP. Update AIGEN/SmartTeacher.md too.

what to enter in privacy "single purpose"?

what to set in "Permission justification"

Data usage?

What should I enter as the privacy policy URL?

Project request summary — Where should the Google Search Console ownership meta tag go for the GitHub Pages site?

Project context summary — The SmartTeacher GitHub Pages site is visible from the main branch without an index.html file.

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
