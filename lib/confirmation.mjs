import {db} from './db.mjs';

export function claimConfirmation(reference, requestKey) {
  if (typeof reference !== 'string' || typeof requestKey !== 'string') return null;
  const sql = db();
  const record = sql.prepare(`
    SELECT ref, token, kind, created, json_extract(payload, '$.totals.gross') AS gross
    FROM submissions WHERE ref = ? AND request_key = ? AND status <> 'syncing'
  `).get(reference, requestKey);
  if (!record) return null;

  const receiptPath = '/bestaetigung/' + record.token + '/';
  const cutoff = Date.now() - 15 * 60 * 1000;
  if (Date.parse(record.created) < cutoff) return {receiptPath};
  // A unique ref makes simultaneous submissions of the same handoff count only once.
  const claim = sql.prepare('INSERT OR IGNORE INTO confirmation_views(ref) VALUES (?)').run(record.ref);
  if (!claim.changes) return {receiptPath};

  const event = record.kind === 'order'
    ? {event: 'purchase', ecommerce: {transaction_id: record.ref, value: record.gross / 100, currency: 'EUR'}}
    : {event: 'generate_lead', lead_source: record.kind, event_id: record.ref};
  return {receiptPath, reference: record.ref, kind: record.kind, event};
}
