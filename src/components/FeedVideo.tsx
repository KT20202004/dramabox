"use client";

import React, { useEffect, useRef, useState } from "react";
import ReactPlayer from "react-player";
import { Volume2, VolumeX, Play } from "lucide-react";
import Link from "next/link";

interface FeedVideoProps {
  episode: {
    id: string;
    series_id: string;
    title: string;
    video_path: string;
    cover_url?: string;
  };
  isActive: boolean;
}

export function FeedVideo({ episode, isActive }: FeedVideoProps) {
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsPlaying(isActive);
  }, [isActive]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-black snap-start flex items-center justify-center overflow-hidden"
      onClick={togglePlay}
    >
      <div className="absolute inset-0 w-full h-full">
        {isActive && (
          <ReactPlayer
            url={typeof window !== "undefined" && localStorage.getItem(`token_${episode.id}`) ? `${episode.video_path}?token=${localStorage.getItem(`token_${episode.id}`)}` : episode.video_path}
            playing={isPlaying}
            loop={true}
            muted={isMuted}
            width="100%"
            height="100%"
            style={{ objectFit: "cover" }}
            playsinline
          />
        )}
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60 pointer-events-none" />

      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Play className="w-16 h-16 text-white/70 fill-white/70" />
        </div>
      )}

      {isMuted && isActive && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
          <div className="bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm text-white flex items-center gap-2">
            <VolumeX size={20} />
            <span className="text-sm font-medium">အသံဖွင့်ရန် နှိပ်ပါ</span>
          </div>
        </div>
      )}

      <button
        onClick={toggleMute}
        className="absolute bottom-24 right-4 p-3 bg-black/40 rounded-full text-white backdrop-blur-sm z-10 pointer-events-auto"
      >
        {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
      </button>

      <div className="absolute bottom-6 left-4 right-20 text-white z-10 pointer-events-auto">
        <h2 className="text-xl font-bold mb-2 drop-shadow-md">{episode.title}</h2>
        <Link
          href={`/series/${episode.series_id}`}
          className="inline-block bg-[#ff2b54] text-white px-6 py-2.5 rounded-full font-semibold shadow-lg hover:bg-[#e0264a] transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          ဇာတ်လမ်းတွဲ အပြည့်အစုံ ကြည့်ရန်
        </Link>
      </div>
    </div>
  );
}
