# Hatstand

A free, open source editor where a person writes one resume on the page itself and keeps tailored versions of it.

## Language

### Document

**Resume**:
Everything a person has written for one document, including its Master and all of its versions.
_Avoid_: Project, file, CV

**Page**:
The typeset sheet the person sees and edits.
_Avoid_: Canvas, preview

**Section**:
A titled part of the page, such as Experience or Skills. It is the unit that switches between editing and finished view.
_Avoid_: Module, widget

**Entry**:
One item inside a section with a title, place and dates, such as a job or a degree.
_Avoid_: Card, record

### Versions

**Master**:
The full resume that every version follows. It is all there is until the first version is made.
_Avoid_: Base, original, default

**Version**:
The resume for one job, country or kind of role: Master plus its own changes. The code calls it `Variant`.
_Avoid_: Copy, duplicate, cut, hat

**Override**:
Something a version changes, hides or reorders compared with Master.
_Avoid_: Diff, patch

### Styling

**Template**:
A ready-made set of sections, spacing, typography and bullet style that a resume can start from or switch to.
_Avoid_: Theme, skin, layout

**Empty page**:
A starting point with styling but no sections or sample content.
_Avoid_: Blank template

### Values

**Smart value**:
Text on the page that is worked out instead of typed, such as years of experience.
_Avoid_: Variable, macro, field

**Shared value**:
A named fact typed once and used in several places, such as a customer count.
_Avoid_: Constant, global
