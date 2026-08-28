import React, { useState, useEffect } from "react";
import { Track } from "../types";
import { Activity, ShieldAlert, BadgeCheck, Loader2, Sparkles, Sliders, Hash } from "lucide-react";

interface AudioInsightsProps {
  track: Track;
}

interface InsightsData {
  bpm: number;
  key: string;
  audioQualityScore: number;
  analysis: string;
}

export const AudioInsights: React.FC<AudioInsightsProps> = ({ track }) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<InsightsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState<number>(0);

  useEffect(() => {
    // Automatically trigger analysis when track changes
    analyzeTrack();
  }, [track.id]);

  const analyzeTrack = async () => {
    setLoading(true);
    setError(null);
    setData(null);
    setScanProgress(0);

    // Simulated scan loading animation representing advanced media parsing
    const timer = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 10;
      });
    }, 150);

    try {
      const response = await fetch("/api/gemini/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          genre: track.genre,
          bpm: track.bpm,
          key: track.key
        })
      });

      if (!response.ok) throw new Error("Acoustic analysis failed");
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze track");
    } finally {
      clearInterval(timer);
      setScanProgress(100);
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl h-full select-none overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-400 animate-pulse shrink-0" />
            <span>Quantum AI Audio Insights</span>
          </h3>
          <p className="text-[11px] sm:text-xs text-gray-400">Deep structural dynamic & spectral auditing</p>
        </div>
        <button
          onClick={analyzeTrack}
          disabled={loading}
          className="text-[10px] bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-white rounded-xl px-3 py-2 transition font-mono shrink-0"
        >
          {loading ? "AUDITING..." : "RE-SCAN"}
        </button>
      </div>

      {/* Progress display during scan */}
      {loading && scanProgress < 100 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8">
          <Loader2 className="w-8 h-8 text-pink-500 animate-spin mb-3" />
          <span className="text-xs text-white font-mono">PARSING Plancks: {scanProgress}%</span>
          <div className="w-48 max-w-full h-1 bg-white/10 rounded-full overflow-hidden mt-2">
            <div 
              className="h-full bg-gradient-to-r from-pink-500 to-indigo-500 rounded-full transition-all duration-150"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
          <ShieldAlert className="w-10 h-10 text-rose-500 mb-2" />
          <span className="text-xs text-white font-medium">Acoustic Auditing Interrupted</span>
          <p className="text-[10px] text-gray-400 mt-1 max-w-xs">{error}</p>
        </div>
      ) : data ? (
        <div className="flex-1 flex flex-col justify-between space-y-4">
          {/* Top Row: Quality score, Key, BPM */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* Audio Score card */}
            <div className="bg-white/5 border border-white/5 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium">AUDIO SCORE</span>
              <div className="flex items-center gap-1 mt-1">
                <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                <span className="text-base sm:text-xl font-bold text-white font-mono">{data.audioQualityScore}</span>
              </div>
              <span className="text-[8px] text-emerald-400 font-mono mt-0.5">AUDIOPHILE</span>
            </div>

            {/* Key Card */}
            <div className="bg-white/5 border border-white/5 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium">MUSICAL KEY</span>
              <span className="text-sm sm:text-lg font-bold text-pink-400 font-mono mt-1">{data.key}</span>
              <span className="text-[8px] text-gray-400 font-mono mt-0.5">CHROMATIC</span>
            </div>

            {/* BPM Card */}
            <div className="bg-white/5 border border-white/5 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium">TEMPO</span>
              <span className="text-sm sm:text-lg font-bold text-indigo-400 font-mono mt-1">{data.bpm} <span className="text-[10px] font-normal">BPM</span></span>
              <span className="text-[8px] text-gray-400 font-mono mt-0.5">MATCHED</span>
            </div>
          </div>

          {/* Detailed analysis writing */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-indigo-300 flex items-center gap-1 mb-2">
                <Activity className="w-3.5 h-3.5 shrink-0" />
                SPECTRAL PROFILE ANALYSIS
              </span>
              <p className="text-xs text-gray-200 leading-relaxed italic">
                "{data.analysis}"
              </p>
            </div>

            {/* Metadata Footer bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/5 mt-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] text-gray-400">RESOLUTION</span>
                  <span className="text-[10px] text-white font-semibold font-mono truncate">
                    {track.sampleRate / 1000} kHz / {track.codec === "FLAC" || track.codec === "DSD" ? "24-bit" : "16-bit"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Hash className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] text-gray-400">BITRATE / CODEC</span>
                  <span className="text-[10px] text-white font-semibold font-mono truncate">
                    {track.bitrate} kbps ({track.codec})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-gray-500 animate-spin mb-2" />
          <span className="text-xs text-gray-400">Ready to audit track acoustics</span>
        </div>
      )}
    </div>
  );
};
