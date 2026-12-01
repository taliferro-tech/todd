/**
 * The workspace id lookup must never hang a page (daily check, 2026-12-01: Outreach /maya-settings and
 * Marketing /marketing-employee sat on "Loading..." on iPhone). The browser's Firestore read of users/{uid}
 * gets 4 seconds; if it stalls or fails, the server answers from the same record (GET /api/account/workspace).
 */
export async function workspaceIdWithFallback (
  uid: string,
  readFirestore: () => Promise<string>,
  idToken: () => Promise<string | undefined>,
  backendURL: string,
): Promise<{ tenantId: string; sure: boolean }> {
  try {
    const tenantId = await Promise.race( [
      readFirestore(),
      new Promise<never>( ( _resolve, reject ) => setTimeout( () => reject( new Error( 'firestore_timeout' ) ), 4000 ) ),
    ] );
    return { tenantId: tenantId || uid, sure: true };
  } catch { /* stalled or failed: ask the server */ }
  try {
    const token = await idToken();
    if ( token ) {
      const res = await fetch( `${ backendURL }/account/workspace`, { headers: { Authorization: `Bearer ${ token }` } } );
      const json = await res.json().catch( () => null );
      const tenantId = String( json?.data?.tenantId || '' ).trim();
      if ( res.ok && tenantId ) return { tenantId, sure: true };
    }
  } catch { /* fall through */ }
  // Neither answered: the uid lets an owner work; not cached, so the next page load tries again.
  return { tenantId: uid, sure: false };
}
