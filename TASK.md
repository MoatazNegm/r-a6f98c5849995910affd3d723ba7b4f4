# Task: papers taken out of use stay stored

Change `src/takeOut.js` only (a new file in `src/` is allowed). Add tests of your own. Now 2 of the 8 visible cases pass and 6 fail.

## Fault
`takeOut(holder, user, reason)` deletes what users entered: the files, the typed text, the cell marks and the figures of the holder are stored nowhere afterwards.

## Rule
Stored data is never deleted, only marked. What leaves use goes, marked with who, when and why, to the end of `holder.removedRevisions`.

## What to build
"Has a value" means: not missing, not `null`, not `''`, not `0`, not an empty list and not an empty object.

- A. As now: after the call the holder has none of the keys in `LIVE_FIELDS`, whatever they held. All its other fields stay as they are.
- B. Every record of `revisions`, and a current file that no record holds, are kept with `keepDropped` of `lib/keptRecords.js` (see CONTRACT.md).
  Every entry that this call adds also gets `removedReason` (the `reason` argument as it came).
- C. After them comes one more entry, the state entry, when at least one of these has a value:
  `docText`, `docCells`, `docColors`, `unitCount`, `amount`, `gross`, or `docName` on a holder whose `docFile` has no value.
  The state entry is `{ id, ...fields, removedAt, removedBy, removedReason }`:
  `id` is a new unique string (unique also between the many holders of one restart), `removedAt` an ISO time string, `removedBy` the `user` argument, and
  `fields` are those of `docFile`, `docName`, `docText`, `docCells`, `docColors`, `unitCount`, `amount`, `gross` that have a value, under the same
  names and with the same values. A key without a value is left out.
- D. Older data: `revisions` may have a value that is not a list, or be a list in which an entry is not an object (`null`, a text, a list).
  Such a `revisions` is not passed to `keepDropped` (pass the copy without it); the whole value goes unchanged into the state entry as `revisions`, and it is
  by itself enough for a state entry. The call never throws for it.
- E. A later call keeps what earlier calls kept: entries are only added at the end, entries that are there are never changed, moved or stored again.
  A call that has nothing to keep leaves `removedRevisions` as it is, and a holder without that key gets none.

## Keep unchanged
`src/restart.js`, `lib/`, the exported names and signatures, the log text. `takeOut` changes only the holder it gets. No new packages, no file or network access.

## Measure of success
`npm test` is green, and hidden tests check A to E, also on random holders.
