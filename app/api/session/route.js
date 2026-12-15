import { NextResponse } from 'next/server';
import { getApiSession } from '../../../lib/server-auth';


// Who is signed in, for the browser. The session cookie is httpOnly, so
// client code asks here instead of reading the cookie. A deactivated or
// deleted employee session answers 401 at once.
export async function GET() {
  const session = await getApiSession();
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  return NextResponse.json({ role: session.role, email: session.email, name: session.name });
}
