// Takes the papers of one holder (a row, or the card itself) out of use. Called by src/restart.js.
export const LIVE_FIELDS = ['docFile', 'docName', 'docText', 'revisions', 'docCells', 'docColors', 'unitCount', 'amount', 'gross'];

export function takeOut(holder, user, reason) {
    for (const field of LIVE_FIELDS) delete holder[field];
}
