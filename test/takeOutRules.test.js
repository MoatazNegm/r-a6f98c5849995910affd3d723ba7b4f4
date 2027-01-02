import test from 'node:test';
import assert from 'node:assert/strict';
import { takeOut, LIVE_FIELDS } from '../src/takeOut.js';

const NO_VALUES = [undefined, null, '', 0, [], {}];
const last = holder => holder.removedRevisions.at(-1);

test('fields with no value make no entry and are still removed', () => {
    for (const value of NO_VALUES) {
        const holder = { id: 'w1' };
        for (const field of LIVE_FIELDS) holder[field] = value;
        takeOut(holder, 'sam', 'again');
        assert.deepEqual(holder, { id: 'w1' });
    }
});

test('C: a name without a file is enough, and empty keys are left out', () => {
    const holder = { docFile: {}, docName: 'n.csv', amount: 0, docCells: [] };
    takeOut(holder, 'sam', 'again');
    const { id, removedAt, ...rest } = last(holder);
    assert.deepEqual(rest, { docName: 'n.csv', removedBy: 'sam', removedReason: 'again' });
    assert.equal(holder.removedRevisions.length, 1);
});

test('C: state ids are unique across holders', () => {
    const holders = Array.from({ length: 500 }, () => ({ docText: 'typed' }));
    holders.forEach(holder => takeOut(holder, 'sam', 'again'));
    assert.equal(new Set(holders.map(holder => last(holder).id)).size, 500);
});

test('D: every older form of the history is stored whole', () => {
    const forms = ['old text', 7, true, false, { old: 'x' }, [null], ['a'], [['a']], [{ id: 'a' }, null], [, { id: 'a' }]];
    for (const value of forms) {
        const holder = { revisions: value, docFile: 'files/o.csv', docName: 'o.csv' };
        takeOut(holder, 'sam', 'again');
        assert.equal(holder.removedRevisions.length, 2);
        assert.equal(holder.removedRevisions[0].fileData, 'files/o.csv');
        assert.equal(last(holder).revisions, value);
        assert.equal(last(holder).docFile, 'files/o.csv');
    }
});

const unmarked = holder => holder.removedRevisions.map(({ removedAt, removedBy, removedReason, ...rest }) => rest);

test('B: records that share id and fileData but differ are all stored', () => {
    const lists = [
        [{ id: 'a', fileData: 'files/a.csv', amount: 10 }, { id: 'a', fileData: 'files/a.csv', amount: 99 }],
        [{ monthLabel: 'Jan' }, { monthLabel: 'Feb' }],
        [{ fileData: 'files/a.csv', fileName: 'one' }, { fileData: 'files/a.csv', fileName: 'two' }],
        [{ id: 'a', amount: 1 }, { id: 'a', amount: 2 }],
    ];
    for (const list of lists) {
        const holder = { revisions: list };
        takeOut(holder, 'sam', 'again');
        assert.deepEqual(unmarked(holder), list);
        for (const entry of holder.removedRevisions) {
            assert.equal(entry.removedBy, 'sam');
            assert.equal(entry.removedReason, 'again');
            assert.equal(new Date(entry.removedAt).toISOString(), entry.removedAt);
        }
    }
});

test('B and E: later calls store what differs and do not store the same record twice', () => {
    const old = { id: 'a', fileData: 'files/a.csv', amount: 1, removedAt: '2026-01-01T00:00:00.000Z', removedBy: 'kim' };
    const edited = { id: 'a', fileData: 'files/a.csv', amount: 2 };
    const holder = { removedRevisions: [old], revisions: [edited, { ...edited }, { id: 'a', fileData: 'files/a.csv', amount: 1 }] };
    takeOut(holder, 'sam', 'again');
    assert.equal(holder.removedRevisions[0], old);
    assert.deepEqual(unmarked(holder).slice(1), [edited]);

    const stored = holder.removedRevisions;
    holder.revisions = [{ ...edited }];
    takeOut(holder, 'sam', 'again');
    assert.equal(holder.removedRevisions, stored);

    holder.revisions = [{ monthLabel: 'Jan' }];
    takeOut(holder, 'sam', 'again');
    holder.revisions = [{ monthLabel: 'Feb' }];
    takeOut(holder, 'sam', 'again');
    assert.deepEqual(unmarked(holder).slice(2), [{ monthLabel: 'Jan' }, { monthLabel: 'Feb' }]);
});

test('E: old entries and the old list stay as they were', () => {
    const old = { id: 'x', fileData: 'files/x.csv', removedAt: '2026-01-01T00:00:00.000Z', removedBy: 'kim' };
    const list = [old];
    const holder = { removedRevisions: list, revisions: [{ id: 'x', fileData: 'files/x.csv' }], docFile: 'files/x.csv' };
    takeOut(holder, 'sam', 'again');
    assert.equal(holder.removedRevisions, list);
    assert.deepEqual(list, [old]);
    assert.equal('removedReason' in old, false);

    holder.docText = 'typed';
    takeOut(holder, 'sam', 'again');
    assert.deepEqual(list, [old]);
    assert.equal(holder.removedRevisions[0], old);
    assert.equal(holder.removedRevisions.length, 2);
});
