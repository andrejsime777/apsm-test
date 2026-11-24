import { NextResponse } from "next/server";

const COOKIE_NAME = "apsm_session";

// A cookie is only deleted when the expiration Set-Cookie matches its identity.
// Our session is Partitioned + SameSite=None + Secure, so the deletion must
// carry the same attributes. We also clear a legacy non-partitioned variant
// in case an older session cookie is still stored.
function expiredCookie(partitioned: boolean) {
  const base = `${COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=None`;
  return partitioned ? `${base}; Partitioned` : base;
}

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.headers.append("Set-Cookie", expiredCookie(true));
  res.headers.append("Set-Cookie", expiredCookie(false));
  return res;
}
