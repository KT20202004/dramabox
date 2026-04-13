"use client";

import React, { useEffect, useState, useRef } from "react";
import { FeedVideo } from "@/components/FeedVideo";
import { supabaseClient } from "@/lib/supabase";
import { motion, PanInfo } from "framer-motion";

interface Episode {
  id: string;
  series_id: string;
  title: string;
  video_path: string;
}

export default function Home() {
  const [feedData, setFeedData] = useState<Episode[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const fetchFeed = async () => {
      const { data, error } = await supabaseClient
        .from('episodes')
        .select(`
          id,
          series_id,
          video_path,
          episode_number,
          series (
            title
          )
        `)
        .eq('episode_number', 1)
        .limit(10);

      if (error) {
        console.error("Error fetching feed:", error);
      } else if (data) {
        const formattedData = data.map(ep => ({
          id: ep.id,
          series_id: ep.series_id,
          title: Array.isArray(ep.series) ? ep.series[0]?.title : (ep.series as Record<string, string>)?.title || "Unknown Series",
          video_path: ep.video_path,
        }));
        setFeedData(formattedData);
      }
    };

    fetchFeed();
  }, []);

  // Pre-load logic for next manifest
  useEffect(() => {
    if (feedData.length > 0 && activeIndex < feedData.length - 1) {
      const nextVideoUrl = feedData[activeIndex + 1].video_path;
      // Simple pre-loading by creating a hidden link or fetch
      fetch(nextVideoUrl, { method: 'HEAD', mode: 'no-cors' }).catch(() => {});
    }
  }, [activeIndex, feedData]);

  const handleDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipeThreshold = 50;
    if (info.offset.y < -swipeThreshold && activeIndex < feedData.length - 1) {
      // Swiped up
      setActiveIndex(prev => prev + 1);
    } else if (info.offset.y > swipeThreshold && activeIndex > 0) {
      // Swiped down
      setActiveIndex(prev => prev - 1);
    }
  };

  if (feedData.length === 0) {
    return <div className="h-screen w-full bg-black flex items-center justify-center text-white">Loading Feed...</div>;
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden relative touch-none">
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        animate={{ y: `-${activeIndex * 100}vh` }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="w-full h-full"
      >
        {feedData.map((episode, idx) => (
          <div
            key={episode.id}
            className="h-screen w-full flex-shrink-0"
          >
            <FeedVideo
              episode={episode}
              isActive={activeIndex === idx}
            />
          </div>
        ))}
      </motion.div>
    </div>
  );
}
