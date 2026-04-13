import { useEffect, useState } from 'react';
import { supabaseClient } from '@/lib/supabase';

export function useWatchHistory(seriesId: string) {
  const [lastWatched, setLastWatched] = useState(1);

  useEffect(() => {
    const fetchHistory = async () => {
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (!session) return;
      const { data } = await supabaseClient
        .from('watch_history')
        .select('last_episode_watched')
        .eq('series_id', seriesId)
        .eq('user_id', session.user.id)
        .single();
      if (data) setLastWatched(data.last_episode_watched);
    };
    fetchHistory();
  }, [seriesId]);

  const updateHistory = async (episodeNumber: number) => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;
    await supabaseClient
      .from('watch_history')
      .upsert({
         user_id: session.user.id,
         series_id: seriesId,
         last_episode_watched: episodeNumber
      }, { onConflict: 'user_id, series_id' });
  };

  return { lastWatched, updateHistory };
}
