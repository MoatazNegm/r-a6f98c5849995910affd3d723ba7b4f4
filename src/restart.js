// Neighbour, do not change: puts a card back to its first stage. Its rows are planned again from nothing.
import { takeOut } from './takeOut.js';

export function restart(card, payload, user) {
    const reason = payload?.reason || 'Restarted by hand';
    for (const row of card.rows) {
        row.pieces = [];
        row.madeCount = 0;
        row.isAccepted = false;
        takeOut(row, user, reason);
    }
    takeOut(card, user, reason);
    card.stage = 'FIRST';
    card.logs.push({ message: `Back to the first stage. Reason: ${reason}`, user });
    return card;
}
