// Takes the papers of one holder (a row, or the card itself) out of use. Called by src/restart.js.
// Stored data is never deleted: what leaves use goes, marked, to the end of holder.removedRevisions.
import { isDeepStrictEqual } from 'node:util';
import { keepDropped } from '../lib/keptRecords.js';

export const LIVE_FIELDS = ['docFile', 'docName', 'docText', 'revisions', 'docCells', 'docColors', 'unitCount', 'amount', 'gross'];

// The fields that the state entry holds, and those of them that are by themselves enough for one.
const STATE_FIELDS = ['docFile', 'docName', 'docText', 'docCells', 'docColors', 'unitCount', 'amount', 'gross'];
const OWN_FIELDS = ['docText', 'docCells', 'docColors', 'unitCount', 'amount', 'gross'];

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function hasValue(value) {
    if (value === undefined || value === null || value === '' || value === 0) return false;
    if (Array.isArray(value)) return value.length > 0;
    return !isObject(value) || Object.keys(value).length > 0;
}

// What a record or a stored entry says, without the marks of its removal.
const content = ({ removedAt, removedBy, removedReason, ...rest }) => rest;

export function takeOut(holder, user, reason) {
    const before = { ...holder };
    // Only a list of objects can be read record by record. [...list] also shows the holes of a list.
    const readable = Array.isArray(before.revisions) && [...before.revisions].every(isObject);
    const olderData = !readable && hasValue(before.revisions);
    const needsState = olderData
        || OWN_FIELDS.some(field => hasValue(before[field]))
        || (hasValue(before.docName) && !hasValue(before.docFile));

    for (const field of LIVE_FIELDS) delete holder[field];

    const earlier = holder.removedRevisions?.length ?? 0;
    const records = { ...before };
    if (!readable) delete records.revisions;
    if (!hasValue(records.docFile)) delete records.docFile;
    keepDropped(records, holder, user);

    const removedAt = new Date().toISOString();
    const kept = [...(holder.removedRevisions || [])];
    // keepDropped passes over a record whose id and fileData are already held, even when the rest of it differs.
    for (const record of records.revisions || []) {
        if (!kept.some(entry => isDeepStrictEqual(content(entry), content(record)))) {
            kept.push({ ...record, removedAt, removedBy: user });
        }
    }
    if (needsState) {
        const state = { id: crypto.randomUUID() };
        for (const field of STATE_FIELDS) {
            if (hasValue(before[field])) state[field] = before[field];
        }
        if (olderData) state.revisions = before.revisions;
        kept.push({ ...state, removedAt, removedBy: user });
    }
    if (kept.length === earlier) return;
    holder.removedRevisions = [
        ...kept.slice(0, earlier),
        ...kept.slice(earlier).map(entry => ({ ...entry, removedReason: reason })),
    ];
}
