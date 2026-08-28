import React, { useState, useEffect, useRef } from "react";
import { Track } from "../types";
import { Languages, Volume2, Sparkles, Loader2, Play, Wifi, WifiOff, RefreshCw, CheckCircle } from "lucide-react";

interface LyricsPaneProps {
  track: Track;
  currentTime: number; // in seconds
  onSeek: (time: number) => void;
  onLyricsDownloaded?: (lyricsText: string) => void;
}

interface LyricLine {
  time: number; // in milliseconds
  text: string;
}

export const LyricsPane: React.FC<LyricsPaneProps> = ({
  track,
  currentTime,
  onSeek,
  onLyricsDownloaded,
}) => {
  const [lang, setLang] = useState<string>("Original");
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [originalLines, setOriginalLines] = useState<LyricLine[]>([]);
  const [translatedLines, setTranslatedLines] = useState<LyricLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  
  const activeLineRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Synchronized current time in milliseconds
  const currentMs = currentTime * 1000;

  // Sync internet state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Process original static text lyrics if there's no API result yet
  useEffect(() => {
    if (lang === "Original") {
      // If we are online and lyrics are empty or placeholder, trigger auto-download
      const needsDownload = !track.lyrics || 
        track.lyrics.includes("No synced lyrics found") || 
        track.lyrics.trim().length === 0;

      if (isOnline && needsDownload) {
        downloadLyrics(false);
      } else {
        parseDefaultLyrics();
      }
    } else {
      fetchTranslatedLyrics(lang);
    }
  }, [track.id, lang, isOnline]);

  const parseDefaultLyrics = () => {
    setError(null);
    if (!track.lyrics) {
      setOriginalLines([
        { time: 0, text: "[No lyrics found. Connect to internet or click cloud sync to download!]" }
      ]);
      return;
    }

    // Split lyrics by newlines and spread them across the track duration
    const lines = track.lyrics.split("\n").filter(l => l.trim().length > 0);
    const step = (track.duration * 1000) / (lines.length || 1);
    const parsed = lines.map((text, i) => ({
      time: Math.floor(i * step),
      text: text.trim()
    }));
    setOriginalLines(parsed);
  };

  const downloadLyrics = async (force: boolean = false) => {
    if (!isOnline) {
      setError("Cannot download lyrics while offline.");
      return;
    }

    setDownloading(true);
    setError(null);
    setDownloadSuccess(false);

    try {
      const res = await fetch("/api/lyrics/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          duration: track.duration,
        }),
      });

      if (!res.ok) throw new Error("Cloud lyrics download failed");
      const result = await res.json();

      if (result.lyrics) {
        setOriginalLines(result.originalLines || []);
        if (onLyricsDownloaded) {
          onLyricsDownloaded(result.lyrics);
        }
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 3000);
      } else {
        throw new Error("No lyrics returned from Quantum service");
      }
    } catch (err: any) {
      console.warn("Lyrics download error:", err);
      setError("Could not download cloud lyrics. Using estimated synchronized timing.");
      parseDefaultLyrics();
    } finally {
      setDownloading(false);
    }
  };

  const fetchTranslatedLyrics = async (targetLang: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/gemini/lyrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          lyrics: track.lyrics,
          targetLanguage: targetLang
        })
      });

      if (!res.ok) throw new Error("Translation failed");
      const result = await res.json();
      setOriginalLines(result.originalLines || []);
      setTranslatedLines(result.translatedLines || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to sync lyrics");
      parseDefaultLyrics();
    } finally {
      setLoading(false);
    }
  };

  // Find currently active lyric line
  const linesToRender = lang === "Original" ? originalLines : translatedLines;
  let activeIndex = -1;
  for (let i = 0; i < linesToRender.length; i++) {
    if (currentMs >= linesToRender[i].time) {
      activeIndex = i;
    }
  }

  // Smoothly scroll the active lyric line to the middle of the pane
  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeIndex]);

  return (
    <div className="flex flex-col h-full bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl relative select-none overflow-hidden">
      {/* Absolute Dynamic Glow background */}
      <div 
        className="absolute -right-20 -top-20 w-48 h-48 rounded-full filter blur-[100px] opacity-20 animate-pulse transition-colors"
        style={{ backgroundColor: track.coverColor }}
      />

      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4 mb-4 z-10">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Languages className="w-5 h-5 text-pink-400 animate-pulse" />
            Synchronized Lyrics
          </h3>
          
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {/* Connection Status Badge */}
            <span className={`flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
              isOnline 
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" 
                : "bg-amber-500/15 text-amber-400 border border-amber-500/20"
            }`}>
              {isOnline ? (
                <>
                  <Wifi className="w-2.5 h-2.5" />
                  <span>ONLINE • CLOUD READY</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-2.5 h-2.5" />
                  <span>OFFLINE MODE</span>
                </>
              )}
            </span>

            {/* Quick action button for online downloading */}
            {isOnline && (
              <button
                onClick={() => downloadLyrics(true)}
                disabled={downloading}
                className={`flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border transition active:scale-95 shrink-0 ${
                  downloadSuccess 
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                    : "bg-pink-500/10 hover:bg-pink-500/25 text-pink-400 border-pink-500/30"
                }`}
                title="Download/Update lyrics from Quantum server"
              >
                {downloading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : downloadSuccess ? (
                  <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                ) : (
                  <RefreshCw className="w-2.5 h-2.5" />
                )}
                <span>{downloading ? "DOWNLOADING..." : downloadSuccess ? "DOWNLOADED!" : "CLOUD SYNC"}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Languages className="w-4 h-4 text-gray-400 shrink-0" />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition"
          >
            <option value="Original" className="bg-neutral-900 text-white">Original</option>
            <option value="Japanese" className="bg-neutral-900 text-white">Japanese (日本語)</option>
            <option value="Spanish" className="bg-neutral-900 text-white">Spanish (Español)</option>
            <option value="French" className="bg-neutral-900 text-white">French (Français)</option>
            <option value="German" className="bg-neutral-900 text-white">German (Deutsch)</option>
          </select>
        </div>
      </div>

      {/* Lyrics body content */}
      <div ref={containerRef} className="flex-1 overflow-y-auto space-y-6 pr-2 py-4 z-10 scrollbar-none">
        {loading || downloading ? (
          <div className="h-full flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-pink-500 animate-spin mb-3" />
            <span className="text-xs text-white font-mono flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />
              {downloading ? "AI CLOUD DOWNLOADING SYNC LYRICS..." : "AI QUANTUM SYNCHRONIZING LYRICS..."}
            </span>
          </div>
        ) : error ? (
          <div className="text-rose-400 text-xs text-center py-4 bg-rose-500/5 rounded-xl border border-rose-500/10 mb-4">
            {error}
          </div>
        ) : null}

        {!(loading || downloading) && linesToRender.map((line, idx) => {
          const isActive = idx === activeIndex;
          const isPast = idx < activeIndex;

          return (
            <button
              key={idx}
              ref={isActive ? activeLineRef : null}
              onClick={() => onSeek(line.time / 1000)}
              className={`w-full text-left py-2 px-3 rounded-xl transition duration-300 flex items-start gap-4 focus:outline-none border border-transparent ${
                isActive
                  ? "bg-white/10 border-white/5 shadow-lg scale-[1.02] text-white"
                  : isPast
                  ? "text-gray-400 opacity-60 hover:opacity-90 hover:bg-white/5"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              {/* Timestamp play hover trigger */}
              <div className="flex flex-col items-center justify-center font-mono text-[9px] mt-1 bg-white/5 rounded px-1 text-pink-400 font-semibold min-w-[42px]">
                {isActive ? (
                  <Play className="w-2.5 h-2.5 fill-current animate-bounce" />
                ) : (
                  <span>
                    {Math.floor(line.time / 60000)}:
                    {String(Math.floor((line.time % 60000) / 1000)).padStart(2, "0")}
                  </span>
                )}
              </div>

              {/* Text rendering */}
              <div className="flex-1 flex flex-col">
                <span className={`text-base font-semibold leading-relaxed tracking-wide transition-all ${
                  isActive ? "text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-indigo-400 font-bold scale-[1.01]" : ""
                }`}>
                  {line.text}
                </span>

                {/* Sub-line dual language display if we translated */}
                {lang !== "Original" && originalLines[idx] && isActive && (
                  <span className="text-xs text-gray-400 font-medium italic mt-1 font-sans">
                    Original: "{originalLines[idx].text}"
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Floating Karaoke help bar */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-400 font-mono z-10">
        <span className="flex items-center gap-1">
          <Volume2 className="w-3 h-3 text-pink-500 animate-pulse" />
          AUDIO STREAM HARMONIZED
        </span>
        <span>TAP LINE TO JUMP</span>
      </div>
    </div>
  );
};
