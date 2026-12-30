# J2-C: editing (flow approved on 2026-12-29)

## Kept from the previous component
- `editing: { allowUpdating, startEditAction, optionRowName, texts }`: nothing is editable by default; global setting,
  then per row (`row.editing`), then per item (`item[optionRowName]`).
- Opens on click (default) or double click; opening an editor does not select the item.
- `Enter` validates the cell. `Tab` validates and goes to the next editable field **down**, then to the next item.
  `Ctrl+Z` restores the original value.
- Changes stay pending until `saveEdit()` or `cancelEdit()`; changed cells carry `cell-updated`.
- Events `editionStarted`, `editionValidation`, `editionEnded`, `save`, `cancel` (cancellable), with the same payloads
  (`updated`, `data`, `original`).
- Custom editor per row: `editionCellTemplate`, with `onValueChange` and `focus`.

## What changes
1. **`Escape` discards the input in progress** and returns to the value found when opening. It used to validate, like
   `Enter`.
2. **The type is kept**: a number stays a number (number field), a boolean becomes a checkbox. Everything used to
   become text.
3. **Validation with a message**: the application may provide a text, shown and announced. A refused input keeps the
   editor open.
4. **Received data is never modified.** The grid keeps a draft per key; if the application provides new items, pending
   changes of the items still there are kept.
5. **Nothing moves while typing**: no re-sort before saving, and the row in progress stays visible even with "only
   differences". Highlighting of differences follows the typed values.

## Split
- Core: rights, draft, current cell, validation, `Tab` order, saving and discarding.
- Web component, React, Angular: default editor and keyboard wiring.
- Demo: an "Editing" tab with "Save" and "Cancel" buttons.

## Out of this box
- Buttons built into the grid: toolbar (J2-F).
- Opening an editor without a mouse: cells reachable with the keyboard are needed (J2-E).
- Adding and deleting items: absent from the previous component too.

## Where pending changes live
- **In the grid (chosen)**: as before; the application only receives the result on saving.
- In the application: every keystroke is reported and it returns updated items. More flexible, but each integration
  would have to rewrite drafts, discarding and original values, and compatibility would break.
