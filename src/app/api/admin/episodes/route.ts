import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { episodes } = await req.json();

    const supabase = createAdminClient();

    const { error: epError } = await supabase.from('episodes').insert(episodes);

    if (epError) {
      return NextResponse.json({ error: epError.message || 'Failed to create episodes' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message || 'Internal Server Error' }, { status: 500 });
  }
}
