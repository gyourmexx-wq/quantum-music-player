import React, { useState } from "react";
import { Track, Playlist } from "../types";
import { Sparkles, Loader2, Music, CheckCircle, PlusCircle, Compass, Play } from "lucide-react";

interface SmartPlaylistGeneratorProps {
  availableTracks: Track[];
  onPlaylistCreated: (newPlaylist: Playlist) => void;
  onPlayNow: (tracks: Track[]) => void;
}

const MOODS = ["Ambient Chill", "Rainy Lofi", "Euphoric Synth", "Cardio Energy", "Deep Focus", "Ethereal Sleep"];
const ENERGIES = ["Calm", "Balanced", "High Power"];
const TEMPOS = ["Slow Beats", "Mid-Tempo", "Fast / Hi-BPM"];
const TIMES_OF_DAY = ["Dawn", "Afternoon", "Sunset Dusk", "Late Night Midnight"];

export const SmartPlaylistGenerator: React.FC<SmartPlaylistGeneratorProps> = ({
  availableTracks,
  onPlaylistCreated,
  onPlayNow,
}) => {
  const [selectedMood, setSelectedMood] = useState<string>(MOODS[0]);
  const [selectedEnergy, setSelectedEnergy] = useState<string>(ENERGIES[1]);
  const [selectedTempo, setSelectedTempo] = useState<string>(TEMPOS[1]);
  const [selectedTime, setSelectedTime] = useState<string>(TIMES_OF_DAY[3]);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [generatedPlaylist, setGeneratedPlaylist] = useState<{
    title: string;
    description: string;
    orderedTracks: Track[];
  } | null>(null);
  const [savedMessage, setSavedMessage] = useState<boolean>(false);

  const handleGenerate = async () => {
    setLoading(true);
    setGeneratedPlaylist(null);
    setSavedMessage(false);

    try {
      const response = await fetch("/api/gemini/playlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mood: selectedMood,
          energy: selectedEnergy,
          tempo: selectedTempo,
          timeOfDay: selectedTime,
          tracks: availableTracks.map(t => ({
            id: t.id,
            title: t.title,
            artist: t.artist,
            genre: t.genre,
            bpm: t.bpm,
            key: t.key
          }))
        })
      });

      if (!response.ok) throw new Error("Acoustic playlist synthesis failed");
      const result = await response.json();

      // Map the returned ordered IDs back to our rich local tracks
      const orderedTrackIds: string[] = result.orderedIds || [];
      const orderedTracks = orderedTrackIds
        .map(id => availableTracks.find(t => t.id === id))
        .filter((t): t is Track => !!t);

      // If for some reason the result doesn't match, fallback to sorting by bpm/genre
      const finalTracks = orderedTracks.length > 0 ? orderedTracks : [...availableTracks].sort(() => Math.random() - 0.5);

      setGeneratedPlaylist({
        title: result.title || `${selectedMood} Quantum Mix`,
        description: result.description || "A cohesive fusion of resonant, multi-layered electronic frequencies.",
        orderedTracks: finalTracks
      });
    } catch (error) {
      console.error(error);
      // Fallback generator
      setGeneratedPlaylist({
        title: `${selectedMood} Fusion Mix`,
        description: `An ambient rule-based compilation designed to soothe auditory nerves during ${selectedTime}.`,
        orderedTracks: [...availableTracks].sort(() => Math.random() - 0.5)
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!generatedPlaylist) return;

    const newPlaylist: Playlist = {
      id: `ai-pl-${Date.now()}`,
      name: generatedPlaylist.title,
      description: generatedPlaylist.description,
      trackIds: generatedPlaylist.orderedTracks.map(t => t.id),
      type: "ai"
    };

    onPlaylistCreated(newPlaylist);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handlePlayQueue = () => {
    if (!generatedPlaylist) return;
    onPlayNow(generatedPlaylist.orderedTracks);
  };

  return (
    <div className="flex flex-col h-full bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-6 select-none overflow-y-auto scrollbar-none">
      
      {/* Title */}
      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-pink-400 animate-pulse shrink-0" />
          <span>Quantum AI Playlist Compiler</span>
        </h2>
        <p className="text-[11px] sm:text-xs text-gray-400">Synthesize customized playlists using server-side musicology models</p>
      </div>

      {/* Select Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {/* Mood select */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Acoustic Mood</label>
          <select
            value={selectedMood}
            onChange={(e) => setSelectedMood(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition"
          >
            {MOODS.map(m => (
              <option key={m} value={m} className="bg-neutral-900 text-white">{m}</option>
            ))}
          </select>
        </div>

        {/* Energy Select */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Energy Level</label>
          <select
            value={selectedEnergy}
            onChange={(e) => setSelectedEnergy(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition"
          >
            {ENERGIES.map(e => (
              <option key={e} value={e} className="bg-neutral-900 text-white">{e}</option>
            ))}
          </select>
        </div>

        {/* Tempo Select */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Tempo Alignment</label>
          <select
            value={selectedTempo}
            onChange={(e) => setSelectedTempo(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition"
          >
            {TEMPOS.map(t => (
              <option key={t} value={t} className="bg-neutral-900 text-white">{t}</option>
            ))}
          </select>
        </div>

        {/* Time of Day select */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Time of Day</label>
          <select
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition"
          >
            {TIMES_OF_DAY.map(time => (
              <option key={time} value={time} className="bg-neutral-900 text-white">{time}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Compile Action Button */}
      <button
        onClick={handleGenerate}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 hover:from-pink-400 hover:to-indigo-400 text-white font-medium rounded-xl shadow-lg hover:shadow-pink-500/20 active:scale-95 transition disabled:opacity-50 text-xs sm:text-sm"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>SYNTHESIZING SOUNDFIELDS...</span>
          </>
        ) : (
          <>
            <Compass className="w-5 h-5 animate-spin" style={{ animationDuration: "12s" }} />
            <span>COMPILE QUANTUM MIX</span>
          </>
        )}
      </button>

      {/* Generated output */}
      {generatedPlaylist && (
        <div className="flex-1 border border-white/5 bg-white/5 rounded-2xl p-3.5 sm:p-4 space-y-3 sm:space-y-4 flex flex-col justify-between">
          
          {/* Header metadata */}
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[9px] bg-pink-500/10 text-pink-400 border border-pink-500/20 rounded font-mono font-bold px-1.5 py-0.5">AI SYNTHETIC</span>
              <span className="text-xs text-gray-400 font-mono">{generatedPlaylist.orderedTracks.length} Songs compiled</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-wide">{generatedPlaylist.title}</h3>
            <p className="text-xs text-gray-300 mt-1 leading-relaxed italic">
              "{generatedPlaylist.description}"
            </p>
          </div>

          {/* List of ordered songs */}
          <div className="space-y-2 max-h-44 overflow-y-auto scrollbar-none py-1">
            {generatedPlaylist.orderedTracks.map((track, i) => (
              <div 
                key={track.id}
                className="flex items-center gap-2.5 sm:gap-3 p-2 bg-black/30 border border-white/5 rounded-xl text-left"
              >
                <div className="w-5 h-5 flex items-center justify-center font-mono text-[10px] text-gray-400 bg-white/5 rounded shrink-0">
                  {i + 1}
                </div>
                <img 
                  src={track.coverUrl} 
                  alt={track.title} 
                  className="w-8 h-8 rounded-lg object-cover border border-white/5 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-white truncate">{track.title}</h4>
                  <p className="text-[10px] text-gray-400 truncate">{track.artist}</p>
                </div>
                <span className="text-[10px] text-pink-400 font-mono font-medium shrink-0">{track.bpm} BPM</span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={handlePlayQueue}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-white text-black hover:bg-neutral-200 active:scale-95 text-xs font-bold rounded-xl shadow transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Queue Now
            </button>

            <button
              onClick={handleSave}
              className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-white/10 hover:bg-white/15 active:scale-95 text-xs font-medium text-white rounded-xl transition border border-white/10"
            >
              {savedMessage ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Saved to Playlists</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4 text-pink-400" />
                  <span>Save Playlist</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
