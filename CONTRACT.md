# Data and stand-in

## Holder
A holder is a row of a card, or the card itself. Both may have these fields, all optional:
`docFile` (stored path of the current file), `docName` (its name), `docText` (text a user typed), `revisions` (list of record, oldest first),
`docCells` (list of cell names), `docColors` (object: cell name -> color), `unitCount`, `amount`, `gross` (numbers),
`removedRevisions` (list of entries out of use, oldest first; missing when there is none; always a list when it is there).
Any other field is not your concern and stays as it is.
`record = { id, fileName, uploadedAt, fileData, unitCount, amount, gross, monthLabel }` (`fileData`: stored path such as `files/x.csv`)

## lib/keptRecords.js (stand-in, do not edit): keepDropped(before, holder, user)
`before`: a shallow copy of the holder as it was. `before.revisions` must be a list of objects, or be missing. `holder`: the holder as it is now.
Adds to the end of `holder.removedRevisions`, each with `removedAt` (ISO time string) and `removedBy` (`user`):
1. every record of `before.revisions` that `holder.revisions` and `holder.removedRevisions` do not hold (the same `id` and the same `fileData`),
   as it was, with all its fields;
2. then, when `before.docFile` is the `fileData` of no record (of `before`, or held by `holder`), a new record
   `{ id, fileName: before.docName, fileData: before.docFile }`.
It makes a new list: the old list and its entries are not changed. With nothing to add it changes nothing and sets no key. Returns nothing.

    const row = { id: 'w1', removedRevisions: [x] };
    keepDropped({ id: 'w1', docFile: 'files/o.csv', docName: 'o.csv', revisions: [{ id: 'a', fileData: 'files/a.csv' }] }, row, 'sam');
    // row.removedRevisions = [x, { id: 'a', fileData: 'files/a.csv', removedAt, removedBy: 'sam' },
    //                            { id: 'rv_...', fileName: 'o.csv', fileData: 'files/o.csv', removedAt, removedBy: 'sam' }]

It knows nothing of `docText`, `docCells`, `docColors`, the figures and the reason.

## src/restart.js (neighbour, do not change): restart(card, payload, user)
Calls `takeOut(row, user, reason)` for each row and `takeOut(card, user, reason)` once.
