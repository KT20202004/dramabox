import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { title, description, cover_url } = await req.json();

    const supabase = createAdminClient();

    const { data: seriesData, error: seriesError } = await supabase
      .from('series')
      .insert({ title, description, cover_url })
      .select('id')
      .single();

    if (seriesError || !seriesData) {
      return NextResponse.json({ error: seriesError?.message || 'Failed to create series' }, { status: 400 });
    }

    return NextResponse.json({ success: true, seriesId: seriesData.id });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message || 'Internal Server Error' }, { status: 500 });
  }
}
