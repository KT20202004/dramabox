import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { createClientWithToken } from '@/lib/supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid Authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const { episodeId } = await req.json();

    if (!episodeId) {
      return NextResponse.json({ error: 'Missing episodeId' }, { status: 400 });
    }

    const supabase = createClientWithToken(token);

    // Call the RPC function to handle the atomic unlock transaction
    const { data: unlocked, error: rpcError } = await supabase.rpc('unlock_episode', {
      p_episode_id: episodeId,
    });

    if (rpcError) {
      console.error('RPC Error:', rpcError);
      return NextResponse.json({ error: rpcError.message || 'Failed to unlock episode' }, { status: 400 });
    }

    if (!unlocked) {
      return NextResponse.json({ error: 'Unlock failed' }, { status: 400 });
    }

    // Now that the episode is unlocked (or was already free/unlocked), we need to fetch the video_path
    // and generate a signed JWT.

    // First, verify the user's token to get their ID for the JWT
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: episode, error: episodeError } = await supabase
      .from('episodes')
      .select('video_path')
      .eq('id', episodeId)
      .single();

    if (episodeError || !episode) {
      return NextResponse.json({ error: 'Episode not found' }, { status: 404 });
    }

    const videoPath = episode.video_path;

    // Generate short-lived JWT (e.g., valid for 6 hours)
    const signedToken = jwt.sign(
      {
        userId: user.id,
        episodePath: videoPath,
      },
      JWT_SECRET,
      { expiresIn: '6h' }
    );

    return NextResponse.json({
      success: true,
      token: signedToken,
      videoPath: videoPath,
    });

  } catch (error: unknown) {
    console.error('Unlock error:', error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "Unknown Error") || 'Internal Server Error' }, { status: 500 });
  }
}
