import test from 'node:test';
import assert from 'node:assert/strict';
import { restart } from '../src/restart.js';
import { takeOut, LIVE_FIELDS } from '../src/takeOut.js';

const rec = id => ({ id, fileName: id + '.csv', uploadedAt: '2026-01-05T10:00:00.000Z', fileData: `files/${id}.csv`, unitCount: 1, amount: 10, gross: 12 });
const full = () => ({ id: 'w1', title: 'first', docFile: 'files/b.csv', docName: 'b.csv', docText: 'typed', revisions: [rec('a'), rec('b')], docCells: ['A1'], docColors: { A1: 'red' }, unitCount: 3, amount: 30, gross: 36 });
const files = h => (h.removedRevisions || []).map(r => r.fileData).filter(Boolean);

test('now: the live fields are gone, the other fields stay', () => {
    const row = full();
    takeOut(row, 'sam', 'again');
    for (const f of LIVE_FIELDS) assert.equal(f in row, false, f);
    assert.equal(row.title, 'first');
});

test('now: a holder without papers gets no list', () => {
    const row = { id: 'w2', title: 'second' };
    takeOut(row, 'sam', 'again');
    assert.deepEqual(row, { id: 'w2', title: 'second' });
});

test('B: the records stay stored, marked', () => {
    const row = full();
    takeOut(row, 'sam', 'again');
    const { removedAt, ...rest } = row.removedRevisions[0];
    assert.deepEqual(rest, { ...rec('a'), removedBy: 'sam', removedReason: 'again' });
    assert.equal(new Date(removedAt).toISOString(), removedAt);
    assert.deepEqual(files(row).slice(0, 2), ['files/a.csv', 'files/b.csv']);
});

test('B: a current file that no record holds stays stored', () => {
    const row = { id: 'w1', docFile: 'files/o.csv', docName: 'o.csv' };
    takeOut(row, 'sam', 'again');
    assert.equal(row.removedRevisions.length, 1);
    assert.equal(row.removedRevisions[0].fileData, 'files/o.csv');
    assert.equal(row.removedRevisions[0].removedReason, 'again');
});

test('C: text, marks and figures stay stored in one state entry', () => {
    const row = full();
    takeOut(row, 'sam', 'again');
    const { id, removedAt, ...rest } = row.removedRevisions.at(-1);
    assert.equal(typeof id, 'string');
    assert.equal(new Date(removedAt).toISOString(), removedAt);
    assert.deepEqual(rest, { docFile: 'files/b.csv', docName: 'b.csv', docText: 'typed', docCells: ['A1'], docColors: { A1: 'red' }, unitCount: 3, amount: 30, gross: 36, removedBy: 'sam', removedReason: 'again' });
});

test('D: an older history that is no list stays stored and stops nothing', () => {
    const row = { id: 'w1', revisions: { old: 'kept by hand' } };
    takeOut(row, 'sam', 'again');
    assert.deepEqual(row.removedRevisions?.[0]?.revisions, { old: 'kept by hand' });
    assert.equal('revisions' in row, false);
});

test('E: a second call keeps what the first one kept', () => {
    const row = full();
    takeOut(row, 'sam', 'one');
    const first = structuredClone(row.removedRevisions);
    Object.assign(row, { docText: 'typed later' });
    takeOut(row, 'kim', 'two');
    assert.ok(first?.length);
    assert.deepEqual(row.removedRevisions.slice(0, first.length), first);
    assert.equal(row.removedRevisions.length, first.length + 1);
    assert.equal(row.removedRevisions.at(-1).docText, 'typed later');
});

test('a restarted card keeps its own papers and those of its rows', () => {
    const card = { ...full(), id: 'c1', stage: 'THIRD', logs: [], rows: [full(), { id: 'w2' }] };
    restart(card, { reason: 'again' }, 'sam');
    assert.equal(card.stage, 'FIRST');
    assert.equal(card.rows[0].removedRevisions?.length, 3);
    assert.equal('removedRevisions' in card.rows[1], false);
    assert.equal(card.removedRevisions?.length, 3);
});
