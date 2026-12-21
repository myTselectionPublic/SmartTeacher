# SmartTeacher 2.1.0 release verification

Verified locally on 21 December 2026 using Node.js 24.11.1, Puppeteer 26.3.0 and Chrome for Testing 160.0.8195.19 on Windows. The extension runtime has no third-party dependencies. Browser tooling is not packaged.

| Check | Result |
| --- | --- |
| `npm test` | 32 tests passed, including deduction scoring, zero/pending/completed states, legacy compatibility, converted results, imports, publication routing, boxplots, manifest/resources, icon dimensions and screenshot metadata |
| `node tests/browser.mjs` | Passed: question/deduction scoring, numeric entry, individual deduction removal/undo, conversions, persistence, imports/exports, class scope, charts/boxplots, responsive layout and feedback reader |
| Speech privacy regression | Remote-only, empty and local non-Dutch voice lists invoke no speech; local nl-BE selected ahead of local nl-NL and remote nl-BE; paused navigation and cancellation passed |
| `node tests/extension.mjs` | Passed with the real unpacked MV3 extension and intercepted school responses; confirmed evaluation/grade/report-comment flows and gray/orange/blue-border favicon states verified |
| `npm run store:assets` | Generated four extension icons, the store icon, small promo, marquee and five screenshots with fictional data and simulated school responses. Privacy page loaded. No external requests. |
| Visual review | Inspected both promotions and all five screenshots. Verified completed scores, class statistics, feedback, percentage graph and subject boxplots. Fixed the duplicate sidebar toggle. |
| `.\package.ps1` | Created ZIP with manifest at root and exactly 19 allowlisted files |
| `npm run release:verify` | Every ZIP entry's name, CRC and decompressed bytes verified against the working tree; no additional files |

Artifact: `SmartTeacher.zip`

SHA-256: `52a5a37e898eabaa551a04a0a724b16d5e461d41f10873dd04475700e406f096`

Chrome for Testing loaded the unpacked repository after moving the Pages stylesheet out of the reserved directory. All 32 tests passed, including a root-name check. Local README previews with the relocated CSS passed at 375 and 1280 pixels.

Verified the packaged manifest name and store submission name both match “SmartTeacher for SmartSchool”. All 32 tests passed and the ZIP contains exactly the 19 expected files. Store publication remains separate.

The local documentation refresh preserves the 2.1.0 runtime. Checked internal links, six images, five full-size gallery links and page width in local Chrome previews at 375 and 1280 pixels. All 32 tests passed. The original v2.1.0 package had SHA-256 `a873e114ae091a6281985147f3de2b4361de858f3fcdef4717d762fd2f07bd8e`.

Version 2.1.0 passed all 32 tests and both Chrome suites. Confirmed one-decimal averages in exam and all-subject views, including supplied Smartschool averages, with unchanged median precision.

The 21 December 2026 subject and category filters passed 32 tests and both Chrome suites using fictional school responses. Verified initial selection, bulk changes, partial subjects, cancellation, reset, table summaries, graphs, boxplots and filtered Excel and PDF downloads. Refreshed store screenshots and verified the 19 release files.

The six-step teacher walkthrough passed the 32-test suite and local Chrome layout and anchor checks at 390px and 1280px. The scoring and comment functions reproduced the fictional example with 8.5/10 and 13.5/20 for a total of 22/30. The 19-file ZIP matches the updated sources.

The README home page update passed 32 tests. Local Markdown previews in Chrome at 390px and 1280px used the public Pages stylesheet. Both loaded all six images, resolved the internal heading links and showed no horizontal page overflow. The release ZIP matches all 19 source files. The website styling and screenshots stay outside the extension.

The store update passed 32 tests and both Chrome suites, including the single sidebar toggle check. The separate store kit contains the verified extension ZIP, eight store PNGs and two publisher documents. Only SmartTeacher.zip is the extension upload.

The 2.0.0 description update passed all 32 tests. The manifest and store summary match at 120 characters. The detailed listing includes the complete requested paragraph. All 19 packaged files matched the source.

Named boxplot score lists passed all 32 unit and resource tests and both Chrome suites. Verified point and percentage pairs, zeros, missing results, tied marks, decimal commas and narrow layouts with fictional data. All 19 ZIP entries matched the source.

The council Excel and PDF exports passed all 32 unit and resource tests and both Chrome suites. Openpyxl opened all five synthetic workbooks and confirmed the two council worksheets, frozen panes, red zero and summary values. Poppler reported four A3 landscape pages. Visual inspection of the first page confirmed names, both header rows and both summaries. The ZIP now includes pdf.js and all 19 entries matched the source.

The all-subject graph and boxplot update passed all 32 unit and resource tests and both Chrome suites. Simulated report checks covered score filters, missing values, zeros, median, pupil navigation and return to the table. All 18 ZIP entries matched the source.

The sticky subject headers passed both Chrome suites and all 32 unit and resource tests. Two simulated class tables retained aligned headers during vertical and horizontal scrolling. All 18 ZIP entries matched the source.

The sidebar toggle passed both Chrome suites and all 32 unit and resource tests. Both overview tables widened and returned to their original width. Changing reports preserved the collapsed state. Verified the 18 ZIP entries against the working tree.

The compact Klassenraad layout passed Chrome checks with a long fictional name, 30 short score columns and a 2048px viewport. All 18 packaged files matched the source.

The 20 December 2026 report selection fix passed all 32 tests and both Chrome suites. Simulated an older worker rejecting council messages and a report list failure followed by selection of another report. Verified all 18 ZIP entries against the current source.

Rebuilt on 20 December 2026 for the read-only Vak → Alle report. The offline Skore klassenraad compatibility check passed. Chrome tests with intercepted requests verified report selection, subject and pupil matching, class filtering and return to normal grading. No live school session was used.

Rebuilt on 20 December 2026 after updating the teacher account and Skore access message. All 32 unit tests, the browser suite and unpacked extension tests passed, including an intercepted failed fetch, session expiry and reconnection. Verified all 18 packaged files against the working tree.

Repackaging can change ZIP metadata and therefore the archive hash; rerun verification and update this record after rebuilding.

Version 2.0.0 passed all 32 tests, the browser suite and unpacked extension suite. Both manifest.json and package.json identify version 2.0.0. The ZIP contains the 19 allowlisted files. Permissions, storage keys and backup formats are unchanged.

Exact archive contents:

```text
LICENSE
README.md
app.html
app.js
background.js
bridge.js
comments.js
core.js
excel.js
icon.js
icons/icon-128.png
icons/icon-16.png
icons/icon-32.png
icons/icon-48.png
manifest.json
pdf.js
privacy.html
styles.css
toolbar.js
```

Excluded: AIGEN, AGENTS.md, tests, tools, store copy/checklists, promotional assets/screenshots, node_modules, sample exams, HARs, school captures and exports. Packaging uses explicit file paths and does not recurse through the workspace.

No live school login or roster was used. No store upload, review submission or privacy-site deployment was performed. Publisher identity, support email, public policy/support URLs, distribution choices and authorized live integration testing remain the actions listed in SUBMISSION.md. Store approval is not established by automated tests.
