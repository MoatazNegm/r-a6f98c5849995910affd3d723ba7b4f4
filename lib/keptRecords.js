// Stand-in (see CONTRACT.md). Do not edit.
let n = 0;
const newId = () => `rv_${Date.now()}_${(++n).toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
const key = r => JSON.stringify([r.id ?? null, r.fileData ?? null]);

export function keepDropped(before, holder, user) {
    const held = [...(holder.revisions || []), ...(holder.removedRevisions || [])];
    const keys = new Set(held.map(key));
    const lost = [];
    for (const r of before.revisions || []) {
        if (keys.has(key(r))) continue;
        keys.add(key(r));
        lost.push(r);
    }
    const file = before.docFile;
    if (file && file !== holder.docFile && ![...held, ...lost].some(r => r.fileData === file)) {
        lost.push({ id: newId(), fileName: before.docName, fileData: file });
    }
    if (!lost.length) return;
    const removedAt = new Date().toISOString();
    holder.removedRevisions = [...(holder.removedRevisions || []), ...lost.map(r => ({ ...r, removedAt, removedBy: user }))];
}
