"use client";

import React, { useEffect, useState, useRef } from "react";
import ReactPlayer from "react-player";
import { Volume2, VolumeX, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { PaywallOverlay } from "@/components/PaywallOverlay";
import { supabaseClient } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { motion, PanInfo } from "framer-motion";

interface Episode {
  id: string;
  episode_number: number;
  title: string;
  video_path: string;
  is_free: boolean;
  coin_cost: number;
  is_unlocked?: boolean;
}

export default function SeriesView({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { session } = useAuth();

  const unwrappedParams = React.use(params as unknown as Promise<{id: string}>) as { id: string };
  const seriesId = unwrappedParams.id;

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [seriesTitle, setSeriesTitle] = useState("");
  const { lastWatched, updateHistory } = useWatchHistory(seriesId);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const fetchEpisodes = async () => {
    const { data: seriesData } = await supabaseClient
      .from('series')
      .select('title')
      .eq('id', seriesId)
      .single();
    if (seriesData) setSeriesTitle(seriesData.title);

    const { data: episodesData, error: epError } = await supabaseClient
      .from('episodes')
      .select('*')
      .eq('series_id', seriesId)
      .order('episode_number', { ascending: true });

    if (epError || !episodesData) return;

    const purchasedEpisodeIds = new Set<string>();
    if (session?.user?.id) {
      const { data: purchases } = await supabaseClient
        .from('purchases')
        .select('episode_id')
        .eq('user_id', session.user.id);

      if (purchases) {
        purchases.forEach(p => purchasedEpisodeIds.add(p.episode_id));
      }
    }

    const mappedEpisodes = episodesData.map(ep => ({
      ...ep,
      title: `Episode ${ep.episode_number}`,
      is_unlocked: ep.is_free || purchasedEpisodeIds.has(ep.id)
    }));

    setEpisodes(mappedEpisodes);
      const lastIndex = mappedEpisodes.findIndex(ep => ep.episode_number === lastWatched);
      if (lastIndex !== -1) setActiveIndex(lastIndex);
  };

  useEffect(() => {
    const fetchEps = async () => {
      const { data: seriesData } = await supabaseClient
        .from("series")
        .select("title")
        .eq("id", seriesId)
        .single();
      if (seriesData) setSeriesTitle(seriesData.title);
      const { data: episodesData, error: epError } = await supabaseClient
        .from("episodes")
        .select("*")
        .eq("series_id", seriesId)
        .order("episode_number", { ascending: true });
      if (epError || !episodesData) return;
      const purchasedEpisodeIds = new Set<string>();
      if (session?.user?.id) {
        const { data: purchases } = await supabaseClient
          .from("purchases")
          .select("episode_id")
          .eq("user_id", session.user.id);
        if (purchases) purchases.forEach(p => purchasedEpisodeIds.add(p.episode_id));
      }
      const mappedEpisodes = episodesData.map(ep => ({
        ...ep,
        title: "Episode " + ep.episode_number,
        is_unlocked: ep.is_free || purchasedEpisodeIds.has(ep.id)
      }));
      setEpisodes(mappedEpisodes);
      const lastIndex = mappedEpisodes.findIndex(ep => ep.episode_number === lastWatched);
      if (lastIndex !== -1) setActiveIndex(lastIndex);
    };
    fetchEps();
  }, [seriesId, session]);


  // Pre-load logic
  useEffect(() => {
    if (episodes.length > 0 && activeIndex < episodes.length - 1) {
      const nextEp = episodes[activeIndex + 1];
      if (nextEp.is_unlocked) {
        fetch(nextEp.video_path, { method: 'HEAD', mode: 'no-cors' }).catch(() => {});
      }
    }
  }, [activeIndex, episodes]);

  const handleVideoEnd = () => {
    updateHistory(episodes[activeIndex].episode_number);
    if (activeIndex < episodes.length - 1) {
      setActiveIndex(prev => prev + 1);
    }
  };

  const handleDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipeThreshold = 50;
    if (info.offset.y < -swipeThreshold && activeIndex < episodes.length - 1) {
      setActiveIndex(prev => prev + 1);
    } else if (info.offset.y > swipeThreshold && activeIndex > 0) {
      setActiveIndex(prev => prev - 1);
    }
  };

  const handleUnlockSuccess = (idx: number) => {
    const newEpisodes = [...episodes];
    newEpisodes[idx] = { ...newEpisodes[idx], is_unlocked: true };
    setEpisodes(newEpisodes);
  };

  const getVideoUrl = (episode: Episode) => {
    if (episode.is_free || episode.is_unlocked) {
      return localStorage.getItem(`token_${episode.id}`) ? `${episode.video_path}?token=${localStorage.getItem(`token_${episode.id}`)}` : episode.video_path;
    }
    return "";
  };

  if (episodes.length === 0) {
    return <div className="h-screen w-full bg-black flex items-center justify-center text-white">Loading...</div>;
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden relative touch-none">
      {/* Header */}
      <div className="absolute top-0 left-0 w-full p-4 z-50 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <button onClick={() => router.back()} className="p-2 bg-black/40 rounded-full backdrop-blur-sm pointer-events-auto">
          <ArrowLeft size={24} />
        </button>
        <div className="font-semibold text-lg drop-shadow-md text-white">{seriesTitle}</div>
        <div className="w-10"></div>
      </div>

      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        animate={{ y: `-${activeIndex * 100}vh` }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="w-full h-full"
      >
        {episodes.map((episode, idx) => {
          const isActive = activeIndex === idx;
          const showPaywall = !episode.is_unlocked;
          const videoUrl = getVideoUrl(episode);

          return (
            <div
              key={episode.id}
              className="relative h-screen w-full flex-shrink-0 bg-zinc-900 flex items-center justify-center overflow-hidden"
            >
              <div className={`absolute inset-0 w-full h-full ${showPaywall ? 'blur-md scale-105' : ''} transition-all duration-300`}>
                {(Math.abs(activeIndex - idx) <= 1) && videoUrl && (
                  <ReactPlayer
                    url={videoUrl}
                    playing={isActive && !showPaywall}
                    muted={isMuted}
                    width="100%"
                    height="100%"
                    style={{ objectFit: "cover" }}
                    playsinline
                    onEnded={handleVideoEnd}
                  />
                )}
              </div>

              {showPaywall && isActive && (
                <PaywallOverlay
                  episodeId={episode.id}
                  episodeNumber={episode.episode_number}
                  coinCost={episode.coin_cost}
                  onUnlockSuccess={() => handleUnlockSuccess(idx)}
                />
              )}

              {!showPaywall && isActive && (
                <button
                  onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                  className="absolute bottom-24 right-4 p-3 bg-black/40 rounded-full text-white backdrop-blur-sm z-10 pointer-events-auto"
                >
                  {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
                </button>
              )}

              <div className="absolute bottom-6 left-4 right-20 text-white z-10 pointer-events-none">
                <span className="text-sm font-medium text-zinc-300">အပိုင်း {episode.episode_number}</span>
                <h2 className="text-xl font-bold drop-shadow-md">{episode.title}</h2>
              </div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
