import { createSupabaseServerClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

// Only follow `next` to a path on this site, so a crafted link can't send users elsewhere after sign-in
function resolveNext(next: string | null, origin: string): URL {
  const home = new URL('/', origin);
  if (!next?.startsWith('/')) return home;

  try {
    const url = new URL(next, origin);
    return url.origin === home.origin ? url : home;
  } catch {
    return home;
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(resolveNext(next, origin));
    }
  }

  // Return the user to login page with an error
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
