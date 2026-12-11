import {randomUUID} from 'node:crypto';
import {db} from '../../../lib/db.mjs';
import {siteUrl} from '../../../lib/site.mjs';

// A version identifies one particular notice, purpose and set of recipients.
const version = 'ads-2026-12-11';
const headers = {'Cache-Control': 'private, no-store'};
const empty = status => new Response(null, {status, headers});

export async function POST(request) {
  let origin;
  try { origin = new URL(request.headers.get('origin')); } catch { return empty(403); }
  // Next can normalize 127.0.0.1 to localhost internally in a local release.
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname) && origin.host === request.headers.get('host');
  if ((!local && ![new URL(request.url).origin, siteUrl].includes(origin.origin)) ||
      (request.headers.has('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin')) return empty(403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return empty(415);
  if (Number(request.headers.get('content-length')) > 512) return empty(413);
  let input;
  try { input = await request.json(); } catch { return empty(400); }
  if (input?.action === 'withdraw' && typeof input.id === 'string' && input.id.length === 36) {
    db().prepare('UPDATE consent_receipts SET withdrawn = ? WHERE id = ? AND withdrawn IS NULL').run(Date.now(), input.id);
    return empty(204);
  }
  if (input?.action !== 'grant' || input.version !== version) return empty(400);
  const id = randomUUID();
  const time = Date.now();
  db().prepare('INSERT INTO consent_receipts(id,version,granted) VALUES(?,?,?)').run(id, version, time);
  return Response.json({id, time, version}, {status: 201, headers});
}
