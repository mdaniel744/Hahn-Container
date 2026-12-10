// Server-side access to the shared Ecom King database. The anon key is shared by every
// store on the platform, so every read is filtered by this store's id.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const storeId = process.env.NEXT_PUBLIC_STORE_ID;
export const REVALIDATE = 60;

export function requireConfig() {
  if (!supabaseUrl || !anonKey || !storeId) {
    throw new Error('Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and NEXT_PUBLIC_STORE_ID in .env.local.');
  }
}
export const authHeaders = () => ({ apikey: anonKey, Authorization: 'Bearer ' + anonKey });

// Read rows of one table for this store. `query` is a PostgREST query string without store_id.
export async function readTable(table, query = 'select=*') {
  requireConfig();
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}?store_id=eq.${storeId}&${query}`, {
    headers: authHeaders(), next: { revalidate: REVALIDATE, tags: ['catalog'] }
  });
  if (!response.ok) throw new Error(`Supabase ${table}: ${response.status} ${await response.text()}`);
  return response.json();
}

// Names of the generated previews in Storage (store-images/<store>/products/preview/).
export async function previewNames() {
  requireConfig();
  try {
    const response = await fetch(`${supabaseUrl}/storage/v1/object/list/store-images`, {
      method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: storeId + '/products/preview/', limit: 5000 }),
      next: { revalidate: REVALIDATE, tags: ['catalog'] }
    });
    if (!response.ok) return new Set();
    return new Set((await response.json()).map(file => file.name));
  } catch {
    return new Set();
  }
}

// The only write the storefront makes. Insert-only access: never ask for the row back.
export async function insertInquiry(row) {
  requireConfig();
  const response = await fetch(`${supabaseUrl}/rest/v1/inquiries`, {
    method: 'POST', cache: 'no-store',
    headers: { ...authHeaders(), 'Content-Type': 'application/json; charset=utf-8', Prefer: 'return=minimal' },
    body: JSON.stringify({ ...row, store_id: storeId })
  });
  if (!response.ok) throw new Error(`Supabase inquiries: ${response.status} ${await response.text()}`);
}
