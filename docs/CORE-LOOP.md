# The core loop

One turn of Hatstand, from opening the page to closing it, with every branch a person can take.

**The loop in one line:** open your resume, make a version for this job, change only what differs, export, and come back for the next job.

**What makes people return:** the second application is much faster than the first. Everything written once is already there, and only the difference has to be typed.

```mermaid
flowchart TD
  A[1 Arrive] --> B[2 Start a resume]
  A -- "has a resume here" --> D
  B --> C[3 Write on the page]
  C --> D[4 Make a version]
  D --> E[5 Check it]
  E -- "something to fix" --> C
  E --> F[6 Export]
  F -- "another job" --> D
  F --> G[7 Close the tab]
  G --> H[8 Come back]
  H --> D
  H -- "life changed" --> I[Edit Master once]
  I --> D
```

**Status.** *Tested*: checked by script in the current build. *Built*: in the product, but not covered by those scripts. *Later*: agreed, not built.

---

## 1. Arrive

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| First visit, computer | The landing page, with a working piece of the editor to type in | 2 | Tested |
| First visit, phone | The same page, with "Send to my laptop" first, because phones cannot edit | Leaves, returns at 1 on a computer | Tested |
| Has a resume on this device | The button says "Back to my resume" | 2 or 3 | Tested |
| Lands on a guide from search | The answer first, then one button to start | 2 | Built |
| Opens the app address directly | The start screen, or the resume that was open last | 2 or 3 | Tested |
| Follows a broken link | "Page not found", with a way to the editor and the front page | 1 or 2 | Built |

## 2. Start a resume

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| Picks a template | The page with guiding sample text | 3 | Tested |
| Picks Blank | "Add your name" or "Add a section" | 3 | Tested |
| Opens the example | A finished resume with three versions to try | 4 | Tested |
| Continues their own resume | The version they last had open | 3 or 4 | Tested |
| Starts another resume | The earlier one is kept under "Your resumes" | 3 | Tested |
| Removes a resume | It goes, with Undo in the message | 2 | Tested |
| Opens a backup file | That resume, with all its versions, saved at once | 3 | Tested |
| Opens the wrong file | What is wrong and which file to choose | 2 | Tested |
| On a phone | "Open a backup" to read, switch versions and export, or the example | 5 or 6 | Tested |
| Page engine is slow | Placeholders, and a sentence saying the first visit takes longer | Waits | Built |
| Page engine fails | What happened and "Try again" | 2 | Tested |
| Has a PDF from elsewhere | Import with their own AI key | 3 | Later |

## 3. Write on the page

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| Clicks a line | The section opens in place, with the caret in the line | Stays | Tested |
| Uses only the keyboard | Arrows between sections, Enter to edit, Esc to finish | Stays | Tested |
| Adds with a button | "Add entry" and "Add bullet" in the inspector; "Add section" in the top bar | Stays | Tested |
| Presses Enter | A new bullet; twice for a new entry | Stays | Tested |
| Presses `=` | Years of experience, a shared value, or a formula | Stays | Tested |
| Formula is wrong | What is wrong with it; nothing can be inserted | Stays | Tested |
| Selects text | Bold, italic, underline, link | Stays | Tested (toolbar appears) |
| Pastes text | Plain text, joined into one line | Stays | Tested |
| Pastes several bullets | One bullet for each line | Stays | Later |
| Moves or deletes a section, entry or bullet | The page flows around it, with Undo | Stays | Tested |
| Changes the look | The Style tab, with page length always in view | Stays | Tested |
| Makes a mistake | Undo and redo, by button or key | Stays | Tested |
| Looks for something | Ctrl K searches every action; `?` lists the shortcuts | Stays | Tested |
| Clicks away | The section settles into the exact PDF | 4 or 5 | Tested |

## 4. Make a version

A version is the resume for one job, country or kind of role. It follows Master and keeps only what differs.

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| Has no versions yet | One sentence explaining the idea and a "New version" button; no Master | Stays | Tested |
| Makes the first one | It gets a name and a colour, and Master appears | 3 | Tested |
| Switches versions | The page shows that version; its own lines are tinted in its colour | 3 or 5 | Tested |
| Edits a line in a version | Only that version changes | 3 | Tested |
| Edits Master | Every version follows, except lines with their own wording | 3 | Tested |
| Master changed a line this version also changed | A count beside the version, then "Use Master's" or "Keep this one" | 5 | Tested |
| Wants a change everywhere | "Apply to all" | 3 | Tested |
| Hides something for this job | It leaves this version only and is listed under "Hidden in…" | 3 | Tested |
| Puts sections in another order | "Order differs from Master", with "Match" to go back | 3 | Tested |
| Renames, duplicates, recolours, deletes | In the version's own menu, with Undo | Stays | Tested |
| Uses another template for one version | The change stays in that version; "Match Master" undoes it | 3 | Tested |

## 5. Check it

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| Fits on one page | How many lines are free | 6 | Tested |
| Runs onto a second page | "Fit to one page" | 6 | Tested |
| Too long to fit | A suggestion to hide older bullets | 3 | Tested |
| Sample text is still there | Export says how many lines, and "Show" goes to the first | 3 | Tested |
| Lines changed in Master | Export says so, and "Review" opens the first | 4 | Tested |
| All clear | Export shows only the file choices | 6 | Built |

Nothing here blocks an export. People know their own deadline.

## 6. Export

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| PDF | A file named after the person and the version, with real selectable text | 6, done | Tested |
| LaTeX | A `.tex` file | 6, done | Tested, and compiled with pdfLaTeX and XeLaTeX |
| Backup | One file with every version | 6, done | Tested |
| Word (.docx) | | | Later |
| Export fails | "Your resume is safe. Try again." | 6 | Built |
| Done, applying elsewhere | "New version", starting from this one | 4 | Tested |
| Done for today | Just close the tab | 7 | Built |
| Wants the exact file sent in March | Dated copies with values frozen | | Later |

## 7. Close the tab

| Branch | What happens | Status |
|---|---|---|
| Normal close | "Saved on this device" was already showing | Built |
| Closes in the middle of a word | Saved up to that letter | Tested |
| Browser refuses to save | They are told at once, and the browser asks before closing | Tested |
| Same resume open in two tabs | The other tab says so and offers the newer one | Tested |
| Changes device or clears the browser | Only a backup brings it back; sync is optional | Later (sync) |

## 8. Come back

| Branch | What they see | Goes to | Status |
|---|---|---|---|
| Another application | Their resume, in the version they left | 4 | Tested |
| Got a new job or skill | Change Master once | 4 | Tested |
| Months have passed | Years of experience have moved on by themselves | 5 | Built |
| Wants to start fresh | "Start another", with earlier resumes kept | 2 | Tested |

---

## Where people could drop out, and what catches them

| Risk | What catches them |
|---|---|
| Arrives on a phone and cannot edit | "Send to my laptop", and a page that is still worth reading |
| Does not notice the page can be edited | The landing page has already had them type on one |
| Never discovers versions | The panel explains them from the start, and Export offers one afterwards |
| Sends a resume with "Company name" in it | The sample text check in Export |
| Fears losing work | "Saved on this device", backup, and a warning when saving fails |
| Forgets Hatstand between job hunts | The next change starts from a finished resume, not an empty page |

## Numbers to watch after launch

These need a privacy-friendly counter, which is not built. Nothing about the resume itself should be sent.

1. Start: landing visits that open the app.
2. First edit: opens that change at least one line.
3. **First export: opens that end in a PDF.** This is the promise kept.
4. Second version: people with an export who make another version.
5. Return: people who export again within 30 days. This is the loop working.
