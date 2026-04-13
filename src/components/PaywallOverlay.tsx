"use client";

import React, { useState, useEffect } from "react";
import { Lock, Coins } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useAuth } from "@/contexts/AuthContext";

interface PaywallProps {
  episodeId: string;
  episodeNumber: number;
  coinCost: number;
  onUnlockSuccess: () => void;
}

export function PaywallOverlay({ episodeId, episodeNumber, coinCost, onUnlockSuccess }: PaywallProps) {
  const { autoUnlock, setAutoUnlock } = useSettings();
  const { session } = useAuth();
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsUnlocking(true);
    setError(null);

    if (!session?.access_token) {
      setError("Please sign in to unlock episodes.");
      setIsUnlocking(false);
      return;
    }

    try {
      const response = await fetch('/api/unlock-episode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ episodeId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to unlock');
      }

      // Store JWT token locally or use it directly for video fetch
      // For this demo, we'll store it in localStorage
      localStorage.setItem(`token_${episodeId}`, data.token);

      onUnlockSuccess();
    } catch (err: unknown) {
      setError((err as Error).message || "An error occurred during unlock.");
    } finally {
      setIsUnlocking(false);
    }
  };

  // Auto-unlock logic
  useEffect(() => {
    if (autoUnlock && !isUnlocking && session?.access_token) {
      handleUnlock();
    }
  }, [autoUnlock, session]);

  return (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-md z-20 flex flex-col items-center justify-center p-6 text-white text-center">
      <div className="bg-zinc-900/90 p-8 rounded-2xl max-w-sm w-full shadow-2xl border border-zinc-800">
        <Lock className="w-12 h-12 text-zinc-400 mx-auto mb-4" />

        <h3 className="text-2xl font-bold mb-2">
          အပိုင်း {episodeNumber} ကို ဖွင့်ရန်
        </h3>

        <p className="text-zinc-400 mb-6 flex items-center justify-center gap-2">
          ကုန်ကျစရိတ်: <span className="font-bold text-yellow-400 text-lg">{coinCost}</span>
          <Coins className="w-5 h-5 text-yellow-400" />
        </p>

        {error && (
          <p className="text-red-500 text-sm mb-4">{error}</p>
        )}

        <div className="mb-6 flex items-center gap-3 bg-zinc-800/50 p-3 rounded-lg cursor-pointer" onClick={() => setAutoUnlock(!autoUnlock)}>
          <div className={`w-6 h-6 rounded border flex items-center justify-center ${autoUnlock ? 'bg-[#ff2b54] border-[#ff2b54]' : 'border-zinc-500'}`}>
            {autoUnlock && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
          </div>
          <span className="text-sm text-zinc-300 select-none">
            နောက်အပိုင်းများကို အလိုအလျောက်ဖွင့်ပါ
          </span>
        </div>

        <button
          onClick={handleUnlock}
          disabled={isUnlocking}
          className="w-full bg-[#ff2b54] text-white py-3.5 rounded-full font-bold shadow-lg hover:bg-[#e0264a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isUnlocking ? "ဖွင့်နေသည်..." : "ယခု ဖွင့်မည်"}
        </button>
      </div>
    </div>
  );
}
