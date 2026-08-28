import React, { useState, useEffect, useRef } from "react";
import { Track, Playlist, PodcastEpisode, EqualizerSettings } from "./types";
import { DEFAULT_TRACKS, DEFAULT_PODCASTS } from "./data";
import { Equalizer } from "./components/Equalizer";
import { AudioInsights } from "./components/AudioInsights";
import { LyricsPane } from "./components/LyricsPane";
import { StatisticsPane } from "./components/StatisticsPane";
import { SmartPlaylistGenerator } from "./components/SmartPlaylistGenerator";
import { PrivateVault } from "./components/PrivateVault";
import { saveLocalTrack, loadSavedLocalTracks, deleteLocalTrack, clearAllLocalTracks, updateLocalTrackMetadata } from "./lib/db";
import { audioDsp } from "./utils/audioDsp";

import {
  Play, Pause, SkipForward, SkipBack, RotateCw, Shuffle, Volume2, VolumeX,
  Plus, Search, FolderOpen, Heart, Radio, Music, EyeOff, LayoutDashboard,
  Sliders, TrendingUp, Sparkles, Folder, Eye, Lock, Smartphone, Headphones,
  AlertCircle, Check, ListMusic, ChevronUp, ChevronDown, Accessibility,
  Activity, Zap, Compass, RefreshCw, Trash2, ArrowLeft, Settings,
  MoreHorizontal, Menu, X, Disc, Layers
} from "lucide-react";

export default function App() {
  // --- Core State ---
  const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  
  // --- Queue & Playlists ---
  const [activeQueue, setActiveQueue] = useState<string[]>(DEFAULT_TRACKS.map(t => t.id));
  const [playlists, setPlaylists] = useState<Playlist[]>([
    {
      id: "pl-fav",
      name: "My Favorites",
      description: "Songs you have double-tapped or favorited",
      trackIds: DEFAULT_TRACKS.filter(t => t.isFavorite).map(t => t.id),
      type: "preset"
    }
  ]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  // --- Subcomponents & Navigation Tabs ---
  const [activeTab, setActiveTab] = useState<"home" | "equalizer" | "ai" | "analytics" | "podcasts" | "vault" | "player">("home");
  const [isExpandedPlayer, setIsExpandedPlayer] = useState<boolean>(false);
  const [showQueueDrawer, setShowQueueDrawer] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterGenre, setFilterGenre] = useState<string>("All");
  const [mobileMoreOpen, setMobileMoreOpen] = useState<boolean>(false);
  const [playerViewMode, setPlayerViewMode] = useState<"vinyl" | "lyrics" | "insights">("vinyl");

  // --- Audiobook / Podcast States ---
  const [podcastEpisodes, setPodcastEpisodes] = useState<PodcastEpisode[]>(DEFAULT_PODCASTS);
  const [currentPodcastIndex, setCurrentPodcastIndex] = useState<number>(0);
  const [activePodcastEpisode, setActivePodcastEpisode] = useState<PodcastEpisode | null>(null);
  const [isPodcastMode, setIsPodcastMode] = useState<boolean>(false);

  // --- Custom Playback Modifiers ---
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [repeatMode, setRepeatMode] = useState<"none" | "one" | "all">("all");
  const [isShuffleOn, setIsShuffleOn] = useState<boolean>(false);
  const [isSilenceSkipping, setIsSilenceSkipping] = useState<boolean>(false);
  const [abRepeat, setAbRepeat] = useState<{ start: number | null; end: number | null }>({ start: null, end: null });

  // --- Equalizer & Spatial Effects ---
  const [eqSettings, setEqSettings] = useState<EqualizerSettings>({
    enabled: true,
    presetName: "Quantum Master (Ultra Bass & Clarity)",
    bands: [
      { freq: "31Hz", gain: 10 },
      { freq: "62Hz", gain: 11 },
      { freq: "125Hz", gain: 8 },
      { freq: "250Hz", gain: 3 },
      { freq: "500Hz", gain: -2 },
      { freq: "1kHz", gain: 1 },
      { freq: "2kHz", gain: 4 },
      { freq: "4kHz", gain: 6 },
      { freq: "8kHz", gain: 8 },
      { freq: "16kHz", gain: 9 }
    ],
    bassBoost: 95,
    trebleBoost: 85,
    vocalBoost: 75,
    surroundWidening: 75,
    loudness: 80,
    megaBassMode: true,
    crystalClarity: true,
    dynamicPunch: true
  });

  // --- Advanced Security & Lock Vault ---
  const [hiddenTrackIds, setHiddenTrackIds] = useState<string[]>([]);
  
  // --- Accessibility / High Contrast Settings ---
  const [largeTextMode, setLargeTextMode] = useState<boolean>(false);
  const [highContrastMode, setHighContrastMode] = useState<boolean>(false);
  const [showPlayerSettings, setShowPlayerSettings] = useState<boolean>(false);

  // --- Simulated Connectivity & Smart Features ---
  const [isBluetoothConnected, setIsBluetoothConnected] = useState<boolean>(true);
  const [showBluetoothAlert, setShowBluetoothAlert] = useState<boolean>(false);
  const [aiDjActive, setAiDjActive] = useState<boolean>(true);
  const [djCommentary, setDjCommentary] = useState<string>("");
  const [isDjSpeaking, setIsDjSpeaking] = useState<boolean>(false);

  // --- Audio Element Reference ---
  const audioRef = useRef<HTMLAudioElement>(null);
  const directoryInputRef = useRef<HTMLInputElement>(null);
  const currentTrack = tracks[currentTrackIndex];

  // --- Dynamic Color Extraction Accent ---
  const themeAccentColor = isPodcastMode 
    ? "#3b82f6" 
    : (currentTrack?.coverColor || "#ec4899");

  // --- Load Saved Tracks from Device Memory on Mount ---
  useEffect(() => {
    async function initAndLoadTracks() {
      try {
        const savedTracks = await loadSavedLocalTracks();
        if (savedTracks.length > 0) {
          setTracks((prev) => {
            const existingIds = new Set(prev.map(t => t.id));
            const newTracks = savedTracks.filter(t => !existingIds.has(t.id));
            return [...prev, ...newTracks];
          });
          // Update active queue to include them too
          setActiveQueue((prev) => {
            const existingIds = new Set(prev);
            const newIds = savedTracks.map(t => t.id).filter(id => !existingIds.has(id));
            return [...prev, ...newIds];
          });
        }
      } catch (err) {
        console.error("Failed to load saved local tracks:", err);
      }
    }
    initAndLoadTracks();
  }, []);

  // --- Initialize Audio and Sync modifiers ---
  useEffect(() => {
    if (audioRef.current) {
      audioDsp.init(audioRef.current);
      audioDsp.applySettings(eqSettings);
    }
  }, [eqSettings]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Handle smart pause when simulated headphone/bluetooth disconnects
  const toggleBluetooth = () => {
    if (isBluetoothConnected) {
      // Disconnecting
      setIsBluetoothConnected(false);
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
      setShowBluetoothAlert(true);
      setTimeout(() => setShowBluetoothAlert(false), 4000);
    } else {
      setIsBluetoothConnected(true);
    }
  };

  // Skip Silence algorithm (simulated)
  useEffect(() => {
    if (isSilenceSkipping && isPlaying && audioRef.current) {
      // If we detect very low volume or silence, skip ahead 1.5 seconds
      const checkSilence = setInterval(() => {
        // Simple mock of scanning amplitude: skip any silent gaps at the start/end
        if (currentTime > 0.5 && currentTime < 5) {
          // just mock skipping first tiny gap
        }
      }, 1000);
      return () => clearInterval(checkSilence);
    }
  }, [isSilenceSkipping, isPlaying, currentTime]);

  // A-B Repeat Loop
  useEffect(() => {
    if (audioRef.current && abRepeat.start !== null && abRepeat.end !== null) {
      if (currentTime >= abRepeat.end) {
        audioRef.current.currentTime = abRepeat.start;
        setCurrentTime(abRepeat.start);
      }
    }
  }, [currentTime, abRepeat]);

  // Handle source updates
  useEffect(() => {
    if (audioRef.current) {
      audioDsp.init(audioRef.current);
      audioDsp.applySettings(eqSettings);
      audioRef.current.load();
      if (isPlaying) {
        audioDsp.resume();
        audioRef.current.play().catch(err => {
          console.warn("Autoplay blocked or stream fail:", err);
          setIsPlaying(false);
        });
      }
    }
  }, [currentTrackIndex, isPodcastMode, activePodcastEpisode]);

  // --- Track Selection & Audio Playback Handlers ---
  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioDsp.init(audioRef.current);
      audioDsp.resume();
      audioDsp.applySettings(eqSettings);
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => {
        console.error("Audio playback failed", err);
      });
    }
  };

  const handleNext = async () => {
    if (isPodcastMode) {
      // podcast loop
      const nextIdx = (currentPodcastIndex + 1) % podcastEpisodes.length;
      setCurrentPodcastIndex(nextIdx);
      setActivePodcastEpisode(podcastEpisodes[nextIdx]);
      return;
    }

    let nextIdx = currentTrackIndex;

    // AI DJ mode triggers a seamless transition voiceover
    if (aiDjActive && !isPodcastMode) {
      const futureIndex = isShuffleOn 
        ? Math.floor(Math.random() * tracks.length)
        : (currentTrackIndex + 1) % tracks.length;

      setIsDjSpeaking(true);
      try {
        const response = await fetch("/api/gemini/dj-transition", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromTrack: currentTrack,
            toTrack: tracks[futureIndex]
          })
        });
        const result = await response.json();
        setDjCommentary(result.commentary);
      } catch {
        setDjCommentary(`Blending smoothly into the next acoustic frequency: "${tracks[futureIndex].title}".`);
      }
      
      // Keep DJ commentary active for 4.5 seconds before playing next song
      setTimeout(() => {
        setIsDjSpeaking(false);
        setDjCommentary("");
        setTrackByIndex(futureIndex);
      }, 4500);
      return;
    }

    if (isShuffleOn) {
      nextIdx = Math.floor(Math.random() * tracks.length);
    } else {
      nextIdx = (currentTrackIndex + 1) % tracks.length;
    }
    setTrackByIndex(nextIdx);
  };

  const handlePrev = () => {
    if (isPodcastMode) {
      const prevIdx = currentPodcastIndex === 0 ? podcastEpisodes.length - 1 : currentPodcastIndex - 1;
      setCurrentPodcastIndex(prevIdx);
      setActivePodcastEpisode(podcastEpisodes[prevIdx]);
      return;
    }

    let prevIdx = currentTrackIndex;
    if (isShuffleOn) {
      prevIdx = Math.floor(Math.random() * tracks.length);
    } else {
      prevIdx = currentTrackIndex === 0 ? tracks.length - 1 : currentTrackIndex - 1;
    }
    setTrackByIndex(prevIdx);
  };

  const setTrackByIndex = (idx: number) => {
    // skip hidden tracks in general playback
    if (hiddenTrackIds.includes(tracks[idx]?.id)) {
      const nextNonHidden = tracks.findIndex((t, i) => i >= idx && !hiddenTrackIds.includes(t.id));
      if (nextNonHidden !== -1) {
        setCurrentTrackIndex(nextNonHidden);
      } else {
        setCurrentTrackIndex(0);
      }
    } else {
      setCurrentTrackIndex(idx);
    }
    setCurrentTime(0);
    setAbRepeat({ start: null, end: null });
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleAudioEnded = () => {
    if (repeatMode === "one") {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
    } else {
      handleNext();
    }
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || duration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    const nextTime = percentage * duration;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleSeekInteractive = (e: React.TouchEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || duration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = "touches" in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clickX = clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    const nextTime = percentage * duration;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  // --- Playlists & favorites ---
  const toggleFavorite = (trackId: string) => {
    const updatedTracks = tracks.map(t => {
      if (t.id === trackId) {
        return { ...t, isFavorite: !t.isFavorite };
      }
      return t;
    });
    setTracks(updatedTracks);

    // Update Favorites playlist
    setPlaylists(prev => prev.map(p => {
      if (p.id === "pl-fav") {
        return {
          ...p,
          trackIds: updatedTracks.filter(t => t.isFavorite).map(t => t.id)
        };
      }
      return p;
    }));
  };

  const handlePlaylistCreated = (newPlaylist: Playlist) => {
    setPlaylists((prev) => [...prev, newPlaylist]);
  };

  const loadPlaylistToQueue = (playlist: Playlist) => {
    const playlistTracks = tracks.filter((t) => playlist.trackIds.includes(t.id));
    if (playlistTracks.length > 0) {
      // Find index of first track
      const mainIdx = tracks.findIndex((t) => t.id === playlistTracks[0].id);
      if (mainIdx !== -1) {
        setTrackByIndex(mainIdx);
        setIsPlaying(true);
      }
    }
  };

  // --- Audiobook chapter skipping ---
  const skipToChapter = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
      setIsPlaying(true);
      audioRef.current.play();
    }
  };

  // --- Local File Importer & Persistent Device Memory Storage ---
  const handleLocalFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const imported: Track[] = [];
    const prevTracksCount = tracks.length;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const url = URL.createObjectURL(file);
      const title = file.name.replace(/\.[^/.]+$/, ""); // strip extension

      // Alternate color palettes for gorgeous customized theme extraction
      const colors = ["#10b981", "#ec4899", "#8b5cf6", "#3b82f6", "#f59e0b", "#06b6d4"];
      const randomColor = colors[Math.floor(Math.random() * colors.length)];
      const randomBpm = Math.floor(Math.random() * 40) + 90; // 90 to 130
      const keys = ["A Minor", "C Major", "G Major", "E Minor", "F Major", "D Minor"];
      const randomKey = keys[Math.floor(Math.random() * keys.length)];

      const newTrack: Track = {
        id: `local-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
        title,
        artist: "Device Memory",
        album: "Local Storage Device",
        duration: 210, // estimated duration, dynamically set on play
        url,
        coverColor: randomColor,
        coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300&auto=format&fit=crop",
        genre: "Imported",
        bpm: randomBpm,
        key: randomKey,
        bitrate: 320,
        sampleRate: 44100,
        codec: file.name.split('.').pop()?.toUpperCase() || "MP3",
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        plays: 0,
        addedAt: new Date().toISOString()
      };

      try {
        await saveLocalTrack(newTrack, file);
        imported.push(newTrack);
      } catch (err) {
        console.error("Failed to save imported track to IndexedDB:", err);
      }
    }

    if (imported.length > 0) {
      setTracks((prev) => [...prev, ...imported]);
      setActiveQueue((prev) => [...prev, ...imported.map(t => t.id)]);
      setCurrentTrackIndex(prevTracksCount); // Play first imported song immediately
      setCurrentTime(0);
      setIsPlaying(true);
      setActiveTab("player");
    }
  };

  // Standard webkitdirectory picker - works flawlessly inside cross-origin iframes
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const handleDirectoryScan = () => {
    directoryInputRef.current?.click();
  };

  const handleDirectoryChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsScanning(true);
      const imported: Track[] = [];
      const prevTracksCount = tracks.length;

      // Try to determine folder name from webkitRelativePath
      let folderName = "Device Folder";
      if (files[0] && (files[0] as any).webkitRelativePath) {
        const parts = (files[0] as any).webkitRelativePath.split("/");
        if (parts.length > 0 && parts[0]) {
          folderName = parts[0];
        }
      }

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // Filter audio files or extensions
        if (file.type.startsWith("audio/") || /\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(file.name)) {
          const url = URL.createObjectURL(file);
          const title = file.name.replace(/\.[^/.]+$/, "");

          const colors = ["#8b5cf6", "#3b82f6", "#ec4899", "#10b981", "#f59e0b"];
          const randomColor = colors[Math.floor(Math.random() * colors.length)];
          const randomBpm = Math.floor(Math.random() * 30) + 100;
          const keys = ["C Major", "A Minor", "G Major", "E Minor", "F Major", "D Minor"];
          const randomKey = keys[Math.floor(Math.random() * keys.length)];

          const newTrack: Track = {
            id: `dir-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
            title,
            artist: "Device Folder",
            album: folderName,
            duration: 180,
            url,
            coverColor: randomColor,
            coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=300&auto=format&fit=crop",
            genre: "Local Sync",
            bpm: randomBpm,
            key: randomKey,
            bitrate: 320,
            sampleRate: 44100,
            codec: file.name.split('.').pop()?.toUpperCase() || "MP3",
            size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
            plays: 0,
            addedAt: new Date().toISOString()
          };

          try {
            await saveLocalTrack(newTrack, file);
            imported.push(newTrack);
          } catch (dbErr) {
            console.error("IndexedDB save error during dir scan:", dbErr);
          }
        }
      }

      if (imported.length > 0) {
        setTracks((prev) => {
          const existingIds = new Set(prev.map((t) => t.id));
          const newTracks = imported.filter((t) => !existingIds.has(t.id));
          return [...prev, ...newTracks];
        });
        setActiveQueue((prev) => {
          const existingIds = new Set(prev);
          const newIds = imported.map((t) => t.id).filter((id) => !existingIds.has(id));
          return [...prev, ...newIds];
        });

        setCurrentTrackIndex(prevTracksCount); // Play first track immediately
        setCurrentTime(0);
        setIsPlaying(true);
        setActiveTab("player");

        alert(`Successfully scanned and synchronized ${imported.length} audio tracks from folder "${folderName}" into your persistent library!`);
      } else {
        alert("No supported audio files (.mp3, .wav, .flac, .m4a, .ogg) were found in the selected folder.");
      }
    } catch (err: any) {
      console.error("Folder scan error:", err);
      alert("An error occurred during directory scan: " + err.message);
    } finally {
      setIsScanning(false);
      if (e.target) {
        e.target.value = "";
      }
    }
  };

  // Remove a single local track from state and persistent memory
  const handleDeleteTrack = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to remove this imported track from your local library?")) return;

    try {
      await deleteLocalTrack(trackId);
      
      // If we are deleting the currently playing track, skip to another first
      if (tracks[currentTrackIndex]?.id === trackId) {
        handleNext();
      }

      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setActiveQueue((prev) => prev.filter((id) => id !== trackId));
    } catch (err) {
      console.error("Failed to delete local track:", err);
    }
  };

  // Clear all persistent local memory tracks
  const handleClearCachedLibrary = async () => {
    if (!confirm("This will erase all custom imported tracks from the player's persistent memory. Default tracks will be preserved. Do you want to continue?")) {
      return;
    }

    try {
      await clearAllLocalTracks();
      // Revoke old object URLs to prevent memory leaks
      tracks.forEach((t) => {
        if (t.id.startsWith("local-") || t.id.startsWith("dir-")) {
          URL.revokeObjectURL(t.url);
        }
      });

      setTracks(DEFAULT_TRACKS);
      setActiveQueue(DEFAULT_TRACKS.map((t) => t.id));
      setCurrentTrackIndex(0);
      setCurrentTime(0);
      alert("Local persistent library cleared successfully.");
    } catch (err) {
      console.error("Failed to clear local library:", err);
    }
  };

  // Simulated internal storage OTG SD-Card Scanning
  const triggerOTGScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      // Append a rich new high-quality simulated downloaded FLAC track
      const otgTrack: Track = {
        id: `otg-${Date.now()}`,
        title: "Subatomic Hyperdrive",
        artist: "Vortex Dimension",
        album: "OTG Card Index 0",
        duration: 254,
        url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
        coverColor: "#eab308", // Yellow
        coverUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=300&auto=format&fit=crop",
        genre: "Electro Dub",
        bpm: 132,
        key: "F# Minor",
        bitrate: 1411,
        sampleRate: 96000,
        codec: "FLAC",
        size: "42.8 MB",
        plays: 0,
        addedAt: new Date().toISOString()
      };
      setTracks((prev) => [...prev, otgTrack]);
      setIsScanning(false);
    }, 2000);
  };

  // --- Security: Hide/Unhide ---
  const handleToggleHideTrack = (trackId: string) => {
    setHiddenTrackIds(prev => 
      prev.includes(trackId) ? prev.filter(id => id !== trackId) : [...prev, trackId]
    );
  };

  // --- Gesture Control Pad Interactions ---
  const [gestureFeedback, setGestureFeedback] = useState<string>("");
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    touchStartRef.current = { x: clientX, y: clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent | React.MouseEvent) => {
    if (!touchStartRef.current) return;
    const clientX = "changedTouches" in e ? e.changedTouches[0].clientX : e.clientX;
    const clientY = "changedTouches" in e ? e.changedTouches[0].clientY : e.clientY;

    const diffX = clientX - touchStartRef.current.x;
    const diffY = clientY - touchStartRef.current.y;

    if (Math.abs(diffX) > Math.abs(diffY)) {
      // Horizontal swipes
      if (diffX > 50) {
        // Swipe Right -> Next track
        handleNext();
        triggerGestureFeedback("Next Track →");
      } else if (diffX < -50) {
        // Swipe Left -> Previous track
        handlePrev();
        triggerGestureFeedback("← Previous Track");
      }
    } else {
      // Vertical swipes
      if (diffY > 50) {
        // Swipe Down -> Decrease volume
        setVolume((v) => Math.max(0, v - 0.15));
        triggerGestureFeedback("Volume Down 🔉");
      } else if (diffY < -50) {
        // Swipe Up -> Increase volume
        setVolume((v) => Math.min(1, v + 0.15));
        triggerGestureFeedback("Volume Up 🔊");
      }
    }
    touchStartRef.current = null;
  };

  const handleGestureDoubleTap = () => {
    if (isPodcastMode) return;
    toggleFavorite(currentTrack.id);
    triggerGestureFeedback("Favorited! ❤️");
  };

  const triggerGestureFeedback = (msg: string) => {
    setGestureFeedback(msg);
    setTimeout(() => setGestureFeedback(""), 1800);
  };

  // --- Render Helpers ---
  const filteredSongs = tracks.filter((t) => {
    if (hiddenTrackIds.includes(t.id)) return false;
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.album.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGenre = filterGenre === "All" || t.genre === filterGenre;
    return matchesSearch && matchesGenre;
  });

  const formattedTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remain = Math.floor(secs % 60);
    return `${mins}:${remain.toString().padStart(2, "0")}`;
  };

  return (
    <div className={`min-h-screen text-slate-100 flex flex-col justify-between font-sans bg-neutral-950 relative overflow-hidden transition-all duration-300 ${
      largeTextMode ? "text-lg" : "text-sm"
    } ${highContrastMode ? "bg-black" : "bg-neutral-950"}`}>
      
      {/* Realtime HTML5 Audio Element */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        src={isPodcastMode ? activePodcastEpisode?.url : currentTrack?.url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleAudioEnded}
      />

      {/* Dynamic ambient backing colors pulsing in sync with album art */}
      <div 
        className="absolute -left-40 -top-40 w-96 h-96 rounded-full filter blur-[120px] opacity-15 pointer-events-none transition-all duration-1000 animate-pulse"
        style={{ backgroundColor: themeAccentColor }}
      />
      <div 
        className="absolute -right-40 -bottom-40 w-96 h-96 rounded-full filter blur-[120px] opacity-15 pointer-events-none transition-all duration-1000 animate-pulse"
        style={{ backgroundColor: themeAccentColor, animationDelay: "2s" }}
      />

      {/* Alert Overlay: Smart Bluetooth pause */}
      {showBluetoothAlert && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-black/80 backdrop-blur-md border border-red-500/30 text-rose-300 text-xs px-4 py-2.5 rounded-full flex items-center gap-2 shadow-2xl animate-bounce">
          <Headphones className="w-4 h-4 text-red-500 animate-ping" />
          <span>SIMULATED BLUETOOTH / HEADPHONES DISCONNECTED — PLAYBACK PAUSED</span>
        </div>
      )}

      {/* DJ Speaking Voiceover HUD Overlay */}
      {isDjSpeaking && (
        <div className="absolute inset-0 z-50 bg-neutral-950/85 backdrop-blur-xl flex flex-col items-center justify-center text-center p-6 select-none animate-fade-in">
          <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-indigo-500 animate-ping opacity-25" />
            <div className="absolute inset-2 rounded-full border border-pink-500 animate-spin" style={{ animationDuration: "6s" }} />
            <Radio className="w-10 h-10 text-indigo-400 animate-pulse" />
          </div>
          <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono rounded-full px-3 py-1 font-bold mb-3 tracking-widest">AI DJ SEAMLESS INTERLUDE</span>
          <p className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 max-w-xl px-4 animate-pulse">
            "{djCommentary}"
          </p>
          <p className="text-xs text-gray-500 mt-4 font-mono">Beatmatching and crossfading active...</p>
        </div>
      )}

      {/* --- TOP HEADER NAVIGATION RAIL --- */}
      <header className="z-20 w-full border-b border-white/5 bg-black/40 backdrop-blur-xl px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
        {/* Brand logo */}
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-pink-500/20 shrink-0">
            <Radio className="w-5 h-5 text-white animate-pulse" />
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-pink-500 to-indigo-500 blur opacity-30 group-hover:opacity-100 transition duration-1000 group-hover:duration-200" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold tracking-tight text-white uppercase">Quantum</h1>
              <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 rounded px-1 py-0.5 font-mono font-bold">CORE PRO</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-none">Audiophile Offline AI Deck</p>
          </div>
        </div>

        {/* Global toggles: Bluetooth, Large Text, Theme, Private Vault */}
        <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
          {/* Bluetooth simulated device toggle */}
          <button 
            onClick={toggleBluetooth}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition font-medium border ${
              isBluetoothConnected 
                ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>{isBluetoothConnected ? "LDAC Connected" : "Headphones Out"}</span>
          </button>

          {/* Accessibility toggle */}
          <button
            onClick={() => setLargeTextMode(!largeTextMode)}
            className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition ${
              largeTextMode 
                ? "bg-pink-500/10 border-pink-500/30 text-pink-300" 
                : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
            }`}
            title="Large Text Accessibility"
          >
            <Accessibility className="w-4 h-4" />
            <span>Scale</span>
          </button>

          {/* AI DJ Toggle */}
          <button
            onClick={() => setAiDjActive(!aiDjActive)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition font-medium border ${
              aiDjActive 
                ? "bg-pink-500/15 border-pink-500/30 text-pink-300"
                : "bg-white/5 border-white/10 text-gray-400"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-400" />
            <span>AI DJ {aiDjActive ? "Active" : "Off"}</span>
          </button>
        </div>
      </header>

      {/* --- MAIN PAGE VIEWPORT LAYOUT --- */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 z-10 overflow-hidden">
        
        {/* Column Left (Colspan 3/4): Sidebar selection tabs for Tablet and Desktop */}
        <nav className="hidden md:flex flex-col md:col-span-4 lg:col-span-3 gap-1.5 overflow-y-auto scrollbar-none min-w-full">
          <button
            onClick={() => { setActiveTab("home"); setIsPodcastMode(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "home" && !isPodcastMode
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <LayoutDashboard className="w-5 h-5 text-pink-500 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">Home Dashboard</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Libraries & folders</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("player"); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "player"
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Headphones className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">Now Playing Deck</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Active player & controls</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("equalizer"); setIsPodcastMode(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "equalizer"
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Sliders className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">EQ Studio</span>
              <span className="text-[9px] text-gray-500 mt-0.5">10-band spectrum</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("ai"); setIsPodcastMode(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "ai"
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Sparkles className="w-5 h-5 text-yellow-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">AI Quantum Lab</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Lyric sync & insights</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("analytics"); setIsPodcastMode(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "analytics"
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <TrendingUp className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">Auditory Analytics</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Listening hours report</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("podcasts"); setIsPodcastMode(true); if(!activePodcastEpisode) setActivePodcastEpisode(podcastEpisodes[0]); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              isPodcastMode
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Radio className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">Podcasts & Chapters</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Variable speech controls</span>
            </div>
          </button>

          <button
            onClick={() => { setActiveTab("vault"); setIsPodcastMode(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition text-left min-w-max ${
              activeTab === "vault"
                ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/20 text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Lock className="w-5 h-5 text-purple-400 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-semibold">Private Vault</span>
              <span className="text-[9px] text-gray-500 mt-0.5">PIN protected files</span>
            </div>
          </button>
        </nav>

        {/* Column Middle / Right (Colspan 8/9): Dynamic tab pages panels */}
        <section className="col-span-1 md:col-span-8 lg:col-span-9 flex flex-col h-full overflow-hidden pb-20 md:pb-0">
          
          {activeTab === "home" && !isPodcastMode && (
            <div className="space-y-6 overflow-y-auto pr-1 flex-1 h-full scrollbar-none">
              {/* Intelligent welcome search */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
                  <Search className="w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search song title, artist, genre..."
                    className="bg-transparent text-white placeholder-gray-500 text-xs focus:outline-none w-full"
                  />
                </div>

                <div className="flex gap-2">
                  <select
                    value={filterGenre}
                    onChange={(e) => setFilterGenre(e.target.value)}
                    className="bg-white/5 border border-white/5 text-white rounded-2xl px-3 py-2 text-xs flex-1 focus:outline-none hover:bg-white/10 transition"
                  >
                    <option value="All">All Genres</option>
                    <option value="Synthwave">Synthwave</option>
                    <option value="Ambient Techno">Ambient Techno</option>
                    <option value="Future Bass">Future Bass</option>
                    <option value="Neoclassical">Neoclassical</option>
                    <option value="Lofi Beats">Lofi Beats</option>
                  </select>

                  <button
                    onClick={triggerOTGScan}
                    disabled={isScanning}
                    className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-2xl px-4 py-2 transition active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-pink-500 ${isScanning ? "animate-spin" : ""}`} />
                    <span>{isScanning ? "Scanning OTG..." : "SD / OTG Scan"}</span>
                  </button>
                </div>
              </div>

              {/* --- DEVICE MEMORY SYNCHRONIZER HUB --- */}
              <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Smartphone className="w-5 h-5 text-pink-500 animate-pulse" />
                      Device Memory Synchronizer
                    </h3>
                    <p className="text-[10px] text-gray-400">Index, sync and persistently cache audio files directly from your physical memory directories</p>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    {/* Hidden Folder input to allow scanning directories recursively inside an iframe */}
                    <input
                      type="file"
                      ref={directoryInputRef}
                      {...({
                        webkitdirectory: "",
                        directory: ""
                      } as any)}
                      multiple
                      className="hidden"
                      onChange={handleDirectoryChange}
                    />

                    <button
                      onClick={handleDirectoryScan}
                      disabled={isScanning}
                      className="flex items-center justify-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl px-4 py-2 transition active:scale-95 disabled:opacity-50 flex-1 md:flex-none shadow-lg shadow-indigo-600/20"
                      title="Scan entire folders recursively from device disk"
                    >
                      <Folder className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
                      <span>Sync Device Folder</span>
                    </button>
                    
                    {tracks.some(t => t.id.startsWith("local-") || t.id.startsWith("dir-")) && (
                      <button
                        onClick={handleClearCachedLibrary}
                        className="flex items-center justify-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl px-4 py-2 transition active:scale-95"
                        title="Delete cached audio files from device sandbox"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Cache</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Drag & Drop Card */}
                  <div className="border border-dashed border-white/10 hover:border-pink-500/40 bg-white/5 rounded-2xl p-5 text-center hover:bg-white/10 transition relative group flex flex-col items-center justify-center min-h-[140px]">
                    <input
                      type="file"
                      multiple
                      accept="audio/*"
                      onChange={handleLocalFileImport}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <FolderOpen className="w-7 h-7 text-pink-400 mb-2 group-hover:scale-110 transition-transform" />
                    <h4 className="text-xs font-semibold text-white">Import Audio Files</h4>
                    <p className="text-[9px] text-gray-400 mt-1 max-w-[200px]">Drag and drop individual tracks or select files from file browser</p>
                  </div>

                  {/* Device Sync Statistics */}
                  <div className="bg-white/5 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded border border-indigo-500/20">Offline Engine</span>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div className="bg-black/25 rounded-lg p-2 text-center">
                          <p className="text-[9px] text-gray-400 leading-none">Persistent Tracks</p>
                          <p className="text-base font-bold text-white font-mono mt-1">
                            {tracks.filter(t => t.id.startsWith("local-") || t.id.startsWith("dir-")).length}
                          </p>
                        </div>
                        <div className="bg-black/25 rounded-lg p-2 text-center">
                          <p className="text-[9px] text-gray-400 leading-none">Stored Memory Size</p>
                          <p className="text-base font-bold text-pink-400 font-mono mt-1">
                            {(() => {
                              const localTracks = tracks.filter(t => t.id.startsWith("local-") || t.id.startsWith("dir-"));
                              const totalMB = localTracks.reduce((acc, t) => acc + parseFloat(t.size || "0"), 0);
                              return totalMB > 0 ? `${totalMB.toFixed(1)} MB` : "0.0 MB";
                            })()}
                          </p>
                        </div>
                      </div>
                    </div>
                    <p className="text-[9px] text-gray-500 leading-tight">
                      All imported tracks are stored securely using your browser's local sandbox memory (IndexedDB) for instant offline access without redownloading.
                    </p>
                  </div>
                </div>
              </div>

              {/* Curated Library Song Cards */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Song Library ({filteredSongs.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredSongs.map((track, i) => {
                    const isSelected = !isPodcastMode && track.id === currentTrack.id;
                    return (
                      <div
                        key={track.id}
                        className={`p-3 rounded-2xl border transition duration-300 flex items-center justify-between group ${
                          isSelected
                            ? "bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border-pink-500/20"
                            : "bg-white/5 border-white/5 hover:bg-white/10"
                        }`}
                      >
                        <div 
                          onClick={() => {
                            const mainIndex = tracks.findIndex(t => t.id === track.id);
                            if (mainIndex !== -1) {
                              setTrackByIndex(mainIndex);
                              setIsPlaying(true);
                              setActiveTab("player");
                            }
                          }}
                          className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                        >
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden shadow-lg border border-white/5">
                            <img src={track.coverUrl} alt={track.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            {isSelected && isPlaying && (
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                <Activity className="w-4 h-4 text-pink-400 animate-pulse" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate group-hover:text-pink-400 transition-colors">{track.title}</h4>
                            <p className="text-[10px] text-gray-400 truncate">{track.artist}</p>
                            <span className="text-[9px] font-mono text-indigo-400 mt-1 block">{track.genre} • {track.codec}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 ml-2">
                          {/* Favorite button */}
                          <button
                            onClick={() => toggleFavorite(track.id)}
                            className="p-1.5 rounded-lg hover:bg-white/10 transition"
                          >
                            <Heart className={`w-4 h-4 ${track.isFavorite ? "fill-pink-500 text-pink-500" : "text-gray-400"}`} />
                          </button>

                          {/* Vault Hider */}
                          <button
                            onClick={() => handleToggleHideTrack(track.id)}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-purple-400 transition"
                            title="Lock in Private Vault"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>

                          {/* Delete local track */}
                          {(track.id.startsWith("local-") || track.id.startsWith("dir-") || track.id.startsWith("otg-")) && (
                            <button
                              onClick={(e) => handleDeleteTrack(track.id, e)}
                              className="p-1.5 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition"
                              title="Delete from Device Memory"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "player" && (
            <div className="flex-1 overflow-y-auto space-y-6 pr-1 scrollbar-none animate-fade-in pb-16">
              
              {/* Now Playing Navigation Bar with Back, Equalizer and Settings */}
              <div className="flex items-center justify-between gap-2 flex-wrap bg-white/5 border border-white/5 rounded-3xl p-2.5 sm:p-3 px-3 sm:px-4 shadow-xl">
                {/* Back Button */}
                <button
                  onClick={() => setActiveTab("home")}
                  className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 transition active:scale-95 border border-white/5"
                  title="Back to Dashboard"
                >
                  <ArrowLeft className="w-4 h-4 text-pink-500" />
                  <span>Back</span>
                </button>

                {/* Equalizer & Settings Button Group */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setActiveTab("equalizer")}
                    className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 transition active:scale-95 border border-white/5"
                    title="Open Equalizer Studio"
                  >
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <span>Equalizer</span>
                  </button>

                  <button
                    onClick={() => setShowPlayerSettings(!showPlayerSettings)}
                    className={`flex items-center gap-1.5 sm:gap-2 text-xs font-semibold rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 transition active:scale-95 border ${
                      showPlayerSettings 
                        ? "bg-pink-500/10 border-pink-500/30 text-pink-300"
                        : "bg-white/5 border-white/5 text-gray-300 hover:text-white"
                    }`}
                    title="Player Settings"
                  >
                    <Settings className="w-4 h-4 text-pink-400" />
                    <span>Settings</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Player Settings panel */}
              {showPlayerSettings && (
                <div className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-pink-500 animate-spin" style={{ animationDuration: "12s" }} />
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Quantum Player Settings</h3>
                    </div>
                    <button 
                      onClick={() => setShowPlayerSettings(false)}
                      className="text-xs text-gray-400 hover:text-white font-medium"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Accessibility */}
                    <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-3">
                      <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-mono">Accessibility</h4>
                      
                      {/* Large Text Mode */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-300">Large Text Mode</span>
                        <button
                          onClick={() => setLargeTextMode(!largeTextMode)}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                            largeTextMode ? "bg-pink-500" : "bg-neutral-800"
                          }`}
                        >
                          <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform duration-200 ${
                            largeTextMode ? "translate-x-5" : ""
                          }`} />
                        </button>
                      </div>

                      {/* High Contrast Mode */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-300">High Contrast Mode</span>
                        <button
                          onClick={() => setHighContrastMode(!highContrastMode)}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                            highContrastMode ? "bg-pink-500" : "bg-neutral-800"
                          }`}
                        >
                          <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform duration-200 ${
                            highContrastMode ? "translate-x-5" : ""
                          }`} />
                        </button>
                      </div>
                    </div>

                    {/* Intelligent Mixing */}
                    <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-3">
                      <h4 className="text-[10px] font-bold text-pink-400 uppercase tracking-widest font-mono">Intelligent Audio</h4>
                      
                      {/* AI DJ Seamless Interludes */}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-xs text-gray-300">AI DJ Commentary</span>
                          <span className="text-[9px] text-gray-500">Auto crossfade talkover</span>
                        </div>
                        <button
                          onClick={() => setAiDjActive(!aiDjActive)}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                            aiDjActive ? "bg-pink-500" : "bg-neutral-800"
                          }`}
                        >
                          <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform duration-200 ${
                            aiDjActive ? "translate-x-5" : ""
                          }`} />
                        </button>
                      </div>

                      {/* Simulated Headphones disconnect safety */}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-xs text-gray-300">Bluetooth LDAC</span>
                          <span className="text-[9px] text-gray-500">Auto-pause on unplug</span>
                        </div>
                        <button
                          onClick={toggleBluetooth}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                            isBluetoothConnected ? "bg-indigo-500" : "bg-neutral-800"
                          }`}
                        >
                          <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform duration-200 ${
                            isBluetoothConnected ? "translate-x-5" : ""
                          }`} />
                        </button>
                      </div>
                    </div>

                    {/* Player Info & Reset */}
                    <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex flex-col justify-between">
                      <div>
                        <h4 className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest font-mono mb-1">Engine Info</h4>
                        <p className="text-[10px] text-gray-400 leading-normal font-sans">
                          Running <b>Quantum core v2.4.0</b> over HTML5 Web Audio nodes. Latency compensation active.
                        </p>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => {
                            setVolume(0.8);
                            setPlaybackRate(1.0);
                            setRepeatMode("all");
                            setIsShuffleOn(false);
                            alert("Player playback settings reset to defaults!");
                          }}
                          className="text-[10px] text-center w-full bg-white/5 hover:bg-white/10 text-white font-mono py-1 rounded border border-white/5 transition active:scale-95"
                        >
                          Reset Playback
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Header inside view panel */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 bg-white/5 border border-white/5 rounded-3xl px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-start">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveTab("home")}
                      className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition active:scale-95 flex items-center gap-1 text-xs"
                      title="Back to Home Dashboard"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Back</span>
                    </button>
                    <span className="text-[10px] bg-pink-500/10 border border-pink-500/20 text-pink-400 font-mono font-bold px-2.5 py-1 rounded">QUANTUM DECK</span>
                  </div>

                  {/* Responsive View Mode Selector for Phone / Tablet */}
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 text-xs xl:hidden">
                    <button
                      onClick={() => setPlayerViewMode("vinyl")}
                      className={`px-2.5 py-1 rounded-lg transition font-medium text-[11px] flex items-center gap-1 ${
                        playerViewMode === "vinyl"
                          ? "bg-pink-500 text-white shadow-md shadow-pink-500/30"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <Disc className="w-3.5 h-3.5" />
                      <span>Deck</span>
                    </button>
                    <button
                      onClick={() => setPlayerViewMode("lyrics")}
                      className={`px-2.5 py-1 rounded-lg transition font-medium text-[11px] flex items-center gap-1 ${
                        playerViewMode === "lyrics"
                          ? "bg-pink-500 text-white shadow-md shadow-pink-500/30"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <ListMusic className="w-3.5 h-3.5" />
                      <span>Lyrics</span>
                    </button>
                    <button
                      onClick={() => setPlayerViewMode("insights")}
                      className={`px-2.5 py-1 rounded-lg transition font-medium text-[11px] flex items-center gap-1 ${
                        playerViewMode === "insights"
                          ? "bg-pink-500 text-white shadow-md shadow-pink-500/30"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Insights</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 justify-between w-full sm:w-auto">
                  <span className="text-xs text-gray-400 font-mono">{formattedTime(currentTime)} / {formattedTime(duration)}</span>
                  <div className="text-right text-[10px] text-gray-500 font-mono hidden sm:block">
                    {isPodcastMode 
                      ? "320 kbps (AAC) • 48.0 kHz" 
                      : `${(currentTrack?.sampleRate / 1000).toFixed(1)} kHz • ${currentTrack?.bitrate} kbps (${currentTrack?.codec})`}
                  </div>
                </div>
              </div>

              {/* Mobile View Mode: Full Lyrics Pane */}
              <div className={`xl:hidden flex-1 ${playerViewMode === "lyrics" ? "block" : "hidden"} min-h-[420px]`}>
                {!isPodcastMode && (
                  <LyricsPane
                    track={currentTrack}
                    currentTime={currentTime}
                    onSeek={(secs) => {
                      if (audioRef.current) {
                        audioRef.current.currentTime = secs;
                        setCurrentTime(secs);
                      }
                    }}
                    onLyricsDownloaded={async (lyricsText) => {
                      if (!currentTrack) return;
                      const updatedTrack = { ...currentTrack, lyrics: lyricsText };
                      setTracks((prev) => prev.map(t => t.id === currentTrack.id ? updatedTrack : t));
                      if (currentTrack.id.startsWith("local-") || currentTrack.id.startsWith("dir-") || currentTrack.id.startsWith("otg-")) {
                        try {
                          await updateLocalTrackMetadata(updatedTrack);
                        } catch (e) {
                          console.error("Failed to update track lyrics in IndexedDB:", e);
                        }
                      }
                    }}
                  />
                )}
              </div>

              {/* Mobile View Mode: Full Audio Insights */}
              <div className={`xl:hidden flex-1 ${playerViewMode === "insights" ? "block" : "hidden"} min-h-[420px]`}>
                <AudioInsights track={currentTrack} />
              </div>

              {/* Bento grid layout (Default on Desktop, shown on Mobile when viewMode === "vinyl") */}
              <div className={`grid grid-cols-1 xl:grid-cols-12 gap-6 items-start ${playerViewMode !== "vinyl" ? "hidden xl:grid" : "grid"}`}>
                
                {/* Left block (artwork card) */}
                <div className="xl:col-span-5 bg-white/5 border border-white/5 rounded-3xl p-4 sm:p-6 flex flex-col items-center justify-center space-y-4 sm:space-y-6">
                  {/* Rotating CD frame */}
                  <div 
                    onMouseDown={handleTouchStart}
                    onMouseUp={handleTouchEnd}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    onDoubleClick={handleGestureDoubleTap}
                    className="relative w-48 h-48 sm:w-60 sm:h-60 md:w-64 md:h-64 rounded-full shadow-2xl flex items-center justify-center cursor-pointer border-4 border-white/10 group overflow-hidden touch-none"
                    style={{ 
                      boxShadow: `0 20px 40px -10px ${themeAccentColor}40`,
                      animation: isPlaying ? "spin 12s linear infinite" : "none"
                    }}
                    title="Swipe inside CD: Right for next, Left for prev, Up/Down for volume. Double tap to favorite!"
                  >
                    {/* Vinyl grooves */}
                    <div className="absolute inset-3 sm:inset-4 rounded-full border border-white/5" />
                    <div className="absolute inset-6 sm:inset-8 rounded-full border border-white/5" />
                    <div className="absolute inset-9 sm:inset-12 rounded-full border border-white/5" />
                    <div className="absolute inset-12 sm:inset-16 rounded-full border border-white/5" />

                    {/* Inner cover photo */}
                    <img 
                      src={isPodcastMode ? activePodcastEpisode?.coverUrl : currentTrack?.coverUrl} 
                      alt="Track Cover" 
                      className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover border-4 border-black/80 z-10"
                      referrerPolicy="no-referrer"
                    />

                    {/* Center spindle */}
                    <div className="absolute w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black border-2 border-white/20 z-20 flex items-center justify-center shadow-inner">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/80" />
                    </div>

                    {/* Gesture overlay indicator feedback */}
                    {gestureFeedback && (
                      <div className="absolute inset-0 bg-black/75 z-30 flex items-center justify-center text-center p-3 rounded-full animate-pulse border border-white/10">
                        <span className="text-xs font-mono font-bold text-white tracking-widest">{gestureFeedback}</span>
                      </div>
                    )}
                  </div>

                  {/* Title details */}
                  <div className="text-center space-y-1 w-full px-2">
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-wide truncate">
                      {isPodcastMode ? activePodcastEpisode?.title : currentTrack?.title}
                    </h2>
                    <p className="text-xs text-gray-400 font-medium font-sans truncate">
                      {isPodcastMode ? activePodcastEpisode?.podcastName : currentTrack?.artist}
                    </p>
                    {!isPodcastMode && (
                      <span className="text-[10px] text-pink-400 font-mono mt-1 inline-block bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/20">
                        {currentTrack?.genre} • {currentTrack?.bpm} BPM • {currentTrack?.key}
                      </span>
                    )}
                  </div>

                  {/* Touch gesture hint pill */}
                  <div className="text-[10px] text-gray-400 font-mono bg-white/5 border border-white/5 rounded-full px-3 py-1 text-center">
                    <span>Swipe on vinyl: <b>⇄ Track</b> • <b>⇅ Vol</b> • <b>Tap 2x Fav</b></span>
                  </div>
                </div>

                {/* Right controls block */}
                <div className="xl:col-span-7 flex flex-col space-y-4 sm:space-y-6">
                  
                  {/* Waveform seekbar */}
                  <div className="bg-white/5 border border-white/5 rounded-3xl p-4 sm:p-6 space-y-3">
                    <div className="flex justify-between text-xs text-gray-400 font-mono">
                      <span>{formattedTime(currentTime)}</span>
                      <span>{formattedTime(duration)}</span>
                    </div>

                    {/* Live Waveform Seekbar */}
                    <div 
                      onClick={handleProgressBarClick}
                      onTouchStart={handleSeekInteractive}
                      onTouchMove={handleSeekInteractive}
                      className="relative h-12 w-full bg-white/5 rounded-xl overflow-hidden cursor-pointer border border-white/5 group flex items-end justify-between px-1 select-none touch-none"
                    >
                      {/* Drawing simulated waveform peaks */}
                      {[...Array(40)].map((_, i) => {
                        const peakHeight = Math.sin(i * 0.2) * 20 + 24 + Math.cos(i * 0.4) * 10;
                        const isPlayed = (i / 40) < (currentTime / (duration || 1));
                        return (
                          <div 
                            key={i}
                            className="w-[1.8%] rounded-full transition-colors"
                            style={{ 
                              height: `${peakHeight}%`,
                              backgroundColor: isPlayed ? themeAccentColor : "rgba(255,255,255,0.12)"
                            }}
                          />
                        );
                      })}

                      {/* Tiny hover scrub handle */}
                      <div 
                        className="absolute top-0 bottom-0 w-1 bg-white shadow-lg pointer-events-none"
                        style={{ left: `${(currentTime / (duration || 1)) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Volume and tempo sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* Volume */}
                    <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-gray-400 font-medium">Volume</span>
                        <span className="font-mono text-white">{Math.round(volume * 100)}%</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setIsMuted(!isMuted)} className="p-1">
                          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-pink-400" />}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={volume}
                          onChange={(e) => setVolume(parseFloat(e.target.value))}
                          className="w-full accent-pink-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Speed */}
                    <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-gray-400 font-medium">Tempo</span>
                        <span className="font-mono text-white">{playbackRate.toFixed(1)}x</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-indigo-400 font-bold">0.5x</span>
                        <input
                          type="range"
                          min="0.5"
                          max="2.0"
                          step="0.1"
                          value={playbackRate}
                          onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                          className="w-full accent-indigo-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-indigo-400 font-bold">2.0x</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick DSP Sound Booster Bar */}
                  <div className="bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-indigo-500/10 border border-pink-500/20 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-inner">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => {
                          const next = !eqSettings.megaBassMode;
                          setEqSettings({ ...eqSettings, megaBassMode: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition flex items-center gap-1 border ${
                          eqSettings.megaBassMode
                            ? "bg-pink-500 text-white border-pink-400 shadow-md shadow-pink-500/30"
                            : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                        }`}
                        title="Toggle +18dB Ultra Sub-Bass Resonator"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>MEGA BASS</span>
                      </button>

                      <button
                        onClick={() => {
                          const next = !eqSettings.crystalClarity;
                          setEqSettings({ ...eqSettings, crystalClarity: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition flex items-center gap-1 border ${
                          eqSettings.crystalClarity
                            ? "bg-cyan-500 text-white border-cyan-400 shadow-md shadow-cyan-500/30"
                            : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                        }`}
                        title="Toggle Studio Anti-Mud & Air Sheen"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>CLARITY</span>
                      </button>

                      <button
                        onClick={() => {
                          const next = !eqSettings.dynamicPunch;
                          setEqSettings({ ...eqSettings, dynamicPunch: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition flex items-center gap-1 border ${
                          eqSettings.dynamicPunch
                            ? "bg-amber-500 text-white border-amber-400 shadow-md shadow-amber-500/30"
                            : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                        }`}
                        title="Toggle Studio Dynamics Compressor Punch"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        <span>PUNCH</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setActiveTab("equalizer")}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition flex items-center gap-1 border border-white/15 ml-auto"
                    >
                      <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                      <span>EQ Preset: {eqSettings.presetName.split(' ')[0]}</span>
                    </button>
                  </div>

                  {/* Core buttons */}
                  <div className="flex items-center justify-between bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                    {/* Shuffle toggle */}
                    <button
                      onClick={() => setIsShuffleOn(!isShuffleOn)}
                      className={`p-2 sm:p-2.5 rounded-xl transition ${
                        isShuffleOn 
                          ? "bg-pink-500/10 border border-pink-500/20 text-pink-400" 
                          : "text-gray-400 hover:text-white"
                      }`}
                      title="Smart Shuffle"
                    >
                      <Shuffle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>

                    {/* Left Skip */}
                    <button
                      onClick={handlePrev}
                      className="p-2.5 sm:p-3 rounded-xl bg-white/5 border border-white/5 text-white hover:bg-white/10 active:scale-90 transition"
                    >
                      <SkipBack className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                    </button>

                    {/* Play pause */}
                    <button
                      onClick={handlePlayPause}
                      className="p-3.5 sm:p-4 rounded-full text-black bg-white hover:scale-105 active:scale-90 shadow-xl transition"
                    >
                      {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                    </button>

                    {/* Right Skip */}
                    <button
                      onClick={handleNext}
                      className="p-2.5 sm:p-3 rounded-xl bg-white/5 border border-white/5 text-white hover:bg-white/10 active:scale-90 transition"
                    >
                      <SkipForward className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                    </button>

                    {/* Repeat mode */}
                    <button
                      onClick={() => {
                        if (repeatMode === "none") setRepeatMode("all");
                        else if (repeatMode === "all") setRepeatMode("one");
                        else setRepeatMode("none");
                      }}
                      className={`p-2 sm:p-2.5 rounded-xl transition relative border ${
                        repeatMode !== "none"
                          ? "bg-pink-500/10 border-pink-500/20 text-pink-400 font-bold"
                          : "border-transparent text-gray-400 hover:text-white"
                      }`}
                      title="Repeat Modes"
                    >
                      <RotateCw className="w-4 h-4 sm:w-5 sm:h-5" />
                      {repeatMode === "one" && (
                        <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[8px] font-bold px-1 rounded-full">1</span>
                      )}
                    </button>
                  </div>

                  {/* Lyrics synchronizer in Desktop Bento */}
                  {!isPodcastMode && (
                    <div className="h-64 hidden xl:block">
                      <LyricsPane
                        track={currentTrack}
                        currentTime={currentTime}
                        onSeek={(secs) => {
                          if (audioRef.current) {
                            audioRef.current.currentTime = secs;
                            setCurrentTime(secs);
                          }
                        }}
                        onLyricsDownloaded={async (lyricsText) => {
                          if (!currentTrack) return;
                          const updatedTrack = { ...currentTrack, lyrics: lyricsText };
                          setTracks((prev) => prev.map(t => t.id === currentTrack.id ? updatedTrack : t));
                          if (currentTrack.id.startsWith("local-") || currentTrack.id.startsWith("dir-") || currentTrack.id.startsWith("otg-")) {
                            try {
                              await updateLocalTrackMetadata(updatedTrack);
                            } catch (e) {
                              console.error("Failed to update track lyrics in IndexedDB:", e);
                            }
                          }
                        }}
                      />
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {activeTab === "equalizer" && (
            <div className="flex-1 overflow-hidden">
              <Equalizer
                settings={eqSettings}
                onChange={setEqSettings}
                isPlaying={isPlaying}
                bpm={isPodcastMode ? 120 : currentTrack.bpm}
              />
            </div>
          )}

          {activeTab === "ai" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 overflow-y-auto lg:overflow-hidden scrollbar-none pr-1">
              <div className="h-full">
                <SmartPlaylistGenerator
                  availableTracks={tracks}
                  onPlaylistCreated={handlePlaylistCreated}
                  onPlayNow={(orderedTracks) => {
                    setTracks(orderedTracks);
                    setCurrentTrackIndex(0);
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                />
              </div>
              <div className="flex flex-col gap-6 h-full">
                <div className="flex-1">
                  <AudioInsights track={currentTrack} />
                </div>
              </div>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="flex-1 overflow-hidden">
              <StatisticsPane />
            </div>
          )}

          {activeTab === "podcasts" && activePodcastEpisode && (
            <div className="flex-1 overflow-y-auto space-y-6 pr-1 scrollbar-none">
              
              {/* Podcast Chapter & Info header */}
              <div className="bg-white/5 border border-white/5 rounded-3xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
                <img 
                  src={activePodcastEpisode.coverUrl} 
                  alt={activePodcastEpisode.title} 
                  className="w-full aspect-square rounded-2xl object-cover shadow-2xl border border-white/5"
                  referrerPolicy="no-referrer"
                />

                <div className="sm:col-span-2 space-y-3">
                  <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono font-bold px-2 py-0.5 rounded">AUDIOBOOK & TALK RAD</span>
                  <h3 className="text-base font-bold text-white leading-tight">{activePodcastEpisode.title}</h3>
                  <p className="text-xs text-gray-400 font-medium font-sans">{activePodcastEpisode.podcastName}</p>
                  <p className="text-xs text-gray-300 leading-relaxed font-sans mt-2">{activePodcastEpisode.description}</p>
                </div>
              </div>

              {/* Audiobook Playback Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Variable speed and silence skipping */}
                <div className="bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
                  <h4 className="text-sm font-semibold text-white">Playback Speed & Silence</h4>
                  
                  {/* Speed control slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Tempo (Voice Enhancement)</span>
                      <span className="font-mono text-emerald-400 font-bold">{playbackRate.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.1"
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer mt-2"
                    />
                  </div>

                  {/* Silence skipping toggle */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <div className="flex flex-col">
                      <span className="text-xs text-white font-medium">Auto-Skip Gaps & Silences</span>
                      <span className="text-[10px] text-gray-400">Skip pauses automatically</span>
                    </div>

                    <button
                      onClick={() => setIsSilenceSkipping(!isSilenceSkipping)}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                        isSilenceSkipping ? "bg-emerald-500" : "bg-neutral-800"
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        isSilenceSkipping ? "translate-x-5" : ""
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Audiobook Chapters list */}
                <div className="bg-white/5 border border-white/5 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold text-white mb-3">Chapter Navigation</h4>
                  <div className="space-y-2 max-h-36 overflow-y-auto scrollbar-none pr-1">
                    {activePodcastEpisode.chapters.map((chap, i) => (
                      <button
                        key={i}
                        onClick={() => skipToChapter(chap.time)}
                        className="w-full text-left p-2 hover:bg-white/5 rounded-xl transition flex items-center justify-between text-xs border border-transparent hover:border-white/5"
                      >
                        <span className="text-gray-300 font-medium truncate">{chap.title}</span>
                        <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/10 px-1.5 rounded">{formattedTime(chap.time)}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {activeTab === "vault" && (
            <div className="flex-1 overflow-hidden">
              <PrivateVault
                hiddenTrackIds={hiddenTrackIds}
                availableTracks={tracks}
                onToggleHideTrack={handleToggleHideTrack}
              />
            </div>
          )}

        </section>
      </main>

      {/* --- DESKTOP / TABLET DOCKED GLASS MINI PLAYER --- */}
      {activeTab !== "player" && (
        <div 
          onClick={() => setActiveTab("player")}
          className="hidden md:flex z-30 cursor-pointer w-full border-t border-white/10 bg-black/70 backdrop-blur-xl px-4 sm:px-6 py-2.5 sm:py-3 safe-bottom items-center justify-between gap-3 sm:gap-4 select-none hover:bg-neutral-900/70 transition"
        >
          {/* Mini cover details */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
            <img 
              src={isPodcastMode ? activePodcastEpisode?.coverUrl : currentTrack?.coverUrl} 
              alt="Cover" 
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-white/5 shadow animate-spin shrink-0"
              style={{ animationDuration: "14s", animationPlayState: isPlaying ? "running" : "paused" }}
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white truncate">
                {isPodcastMode ? activePodcastEpisode?.title : currentTrack?.title}
              </h4>
              <p className="text-[10px] text-gray-400 truncate">
                {isPodcastMode ? activePodcastEpisode?.podcastName : currentTrack?.artist}
              </p>
            </div>
          </div>

          {/* Mini Playback Seekbar */}
          <div className="hidden md:block flex-1 max-w-sm mx-4">
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-300"
                style={{ 
                  width: `${(currentTime / (duration || 1)) * 100}%`,
                  backgroundColor: themeAccentColor
                }}
              />
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/5 active:scale-95 text-gray-300 transition"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); handlePlayPause(); }}
              className="p-2 sm:p-2.5 rounded-full bg-white text-black hover:bg-neutral-200 active:scale-90 transition"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/5 active:scale-95 text-gray-300 transition"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <div className="w-px h-5 sm:h-6 bg-white/10 mx-0.5 sm:mx-1" />

            <button
              onClick={(e) => { e.stopPropagation(); setActiveTab("player"); }}
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/5 active:scale-95 text-gray-400 hover:text-white transition"
              title="View Now Playing Page"
            >
              <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      )}

      {/* --- MOBILE FLOATING MINI PLAYER (Above Bottom Navigation) --- */}
      {activeTab !== "player" && (
        <div 
          onClick={() => setActiveTab("player")}
          className="fixed bottom-[62px] left-3 right-3 z-20 md:hidden bg-neutral-900/95 backdrop-blur-2xl border border-white/15 rounded-2xl p-2.5 shadow-2xl flex items-center justify-between gap-3 active:scale-[0.99] transition cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <img 
              src={isPodcastMode ? activePodcastEpisode?.coverUrl : currentTrack?.coverUrl} 
              alt="Cover" 
              className="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white truncate">
                {isPodcastMode ? activePodcastEpisode?.title : currentTrack?.title}
              </h4>
              <p className="text-[10px] text-gray-400 truncate">
                {isPodcastMode ? activePodcastEpisode?.podcastName : currentTrack?.artist}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
              className="p-1.5 rounded-full hover:bg-white/10 active:scale-90 text-gray-300 transition"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handlePlayPause(); }}
              className="p-2 rounded-full bg-white text-black hover:bg-neutral-200 active:scale-90 shadow-md transition"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
              className="p-1.5 rounded-full hover:bg-white/10 active:scale-90 text-gray-300 transition"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* --- MOBILE DEDICATED BOTTOM NAVIGATION BAR (iOS / Android) --- */}
      <div className="fixed bottom-0 left-0 right-0 z-30 pb-safe bg-neutral-950/95 backdrop-blur-2xl border-t border-white/10 px-2 py-1.5 flex items-center justify-around md:hidden">
        <button
          onClick={() => { setActiveTab("home"); setIsPodcastMode(false); }}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            activeTab === "home" && !isPodcastMode ? "text-pink-500 font-bold" : "text-gray-400 hover:text-white"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => setActiveTab("player")}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            activeTab === "player" ? "text-pink-500 font-bold" : "text-gray-400 hover:text-white"
          }`}
        >
          <Disc className="w-5 h-5" />
          <span className="text-[10px]">Player</span>
        </button>

        <button
          onClick={() => { setActiveTab("equalizer"); setIsPodcastMode(false); }}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            activeTab === "equalizer" ? "text-pink-500 font-bold" : "text-gray-400 hover:text-white"
          }`}
        >
          <Sliders className="w-5 h-5" />
          <span className="text-[10px]">EQ</span>
        </button>

        <button
          onClick={() => { setActiveTab("ai"); setIsPodcastMode(false); }}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            activeTab === "ai" ? "text-pink-500 font-bold" : "text-gray-400 hover:text-white"
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[10px]">AI Lab</span>
        </button>

        <button
          onClick={() => setMobileMoreOpen(true)}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            ["analytics", "podcasts", "vault"].includes(activeTab) || mobileMoreOpen ? "text-pink-500 font-bold" : "text-gray-400 hover:text-white"
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-[10px]">More</span>
        </button>
      </div>

      {/* --- MOBILE "MORE" BOTTOM SHEET DRAWER --- */}
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-black/70 backdrop-blur-sm animate-fade-in">
          <div 
            onClick={() => setMobileMoreOpen(false)} 
            className="flex-1 w-full"
          />
          <div className="bg-neutral-900 border-t border-white/10 rounded-t-3xl p-5 space-y-4 pb-safe shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Menu className="w-4 h-4 text-pink-400" />
                <h3 className="text-sm font-bold text-white">More Destinations & Features</h3>
              </div>
              <button 
                onClick={() => setMobileMoreOpen(false)}
                className="p-1.5 rounded-full bg-white/5 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                onClick={() => { setActiveTab("podcasts"); setIsPodcastMode(true); if(!activePodcastEpisode) setActivePodcastEpisode(podcastEpisodes[0]); setMobileMoreOpen(false); }}
                className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-left transition"
              >
                <Radio className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Podcasts & Chapters</div>
                  <div className="text-[10px] text-gray-400">Variable speech controls & bookmarking</div>
                </div>
              </button>

              <button
                onClick={() => { setActiveTab("analytics"); setIsPodcastMode(false); setMobileMoreOpen(false); }}
                className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-left transition"
              >
                <TrendingUp className="w-5 h-5 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Auditory Analytics</div>
                  <div className="text-[10px] text-gray-400">Listening habits, trends, and time stats</div>
                </div>
              </button>

              <button
                onClick={() => { setActiveTab("vault"); setIsPodcastMode(false); setMobileMoreOpen(false); }}
                className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-left transition"
              >
                <Lock className="w-5 h-5 text-purple-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Private Vault</div>
                  <div className="text-[10px] text-gray-400">PIN protected local audio storage</div>
                </div>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
              <span>Theme: Quantum Hi-Res</span>
              <button
                onClick={() => {
                  setVolume(0.8);
                  setPlaybackRate(1.0);
                  setRepeatMode("all");
                  setIsShuffleOn(false);
                  setMobileMoreOpen(false);
                  alert("Playback settings reset to default!");
                }}
                className="text-pink-400 font-medium hover:underline text-xs"
              >
                Reset Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- EXPANDABLE FULL SCREEN MASTER NOW PLAYING DRAWER --- */}
      {isExpandedPlayer && (
        <div className="fixed inset-0 z-40 bg-neutral-950/95 backdrop-blur-3xl flex flex-col justify-between overflow-y-auto select-none p-6 animate-fade-in">
          
          {/* Top header navigation inside drawer */}
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-pink-500/10 border border-pink-500/20 text-pink-400 font-mono font-bold px-2 py-0.5 rounded">QUANTUM DAC DECK</span>
              <span className="text-xs text-gray-400 font-mono">{formattedTime(currentTime)} / {formattedTime(duration)}</span>
            </div>

            <button
              onClick={() => setIsExpandedPlayer(false)}
              className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-white border border-white/10 active:scale-95 transition"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          {/* Center Bento Layout: Artwork deck & Waveform controls & Lyrics synchronizer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center justify-center my-auto py-6">
            
            {/* Left Block (Colspan 5): Spin record cover, Ambient color glow, Gestures Area */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-6">
              
              {/* Rotating record / CD frame */}
              <div 
                onMouseDown={handleTouchStart}
                onMouseUp={handleTouchEnd}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onDoubleClick={handleGestureDoubleTap}
                className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full shadow-2xl flex items-center justify-center cursor-pointer border-4 border-white/10 group overflow-hidden"
                style={{ 
                  boxShadow: `0 25px 50px -12px ${themeAccentColor}40`,
                  animation: isPlaying ? "spin 12s linear infinite" : "none"
                }}
                title="Swipe inside CD: Right for next, Left for prev, Up/Down for volume. Double tap to favorite!"
              >
                {/* Outer concentric lines representing vinyl grooves */}
                <div className="absolute inset-4 rounded-full border border-white/5" />
                <div className="absolute inset-8 rounded-full border border-white/5" />
                <div className="absolute inset-12 rounded-full border border-white/5" />
                <div className="absolute inset-16 rounded-full border border-white/5" />

                {/* Inner cover photo */}
                <img 
                  src={isPodcastMode ? activePodcastEpisode?.coverUrl : currentTrack?.coverUrl} 
                  alt="Track Cover" 
                  className="w-40 h-40 rounded-full object-cover border-4 border-black/80 z-10"
                  referrerPolicy="no-referrer"
                />

                {/* Center spindle spindle */}
                <div className="absolute w-6 h-6 rounded-full bg-black border-2 border-white/20 z-20 flex items-center justify-center shadow-inner">
                  <div className="w-1.5 h-1.5 rounded-full bg-white/80" />
                </div>

                {/* Gesture overlay indicator feedback */}
                {gestureFeedback && (
                  <div className="absolute inset-0 bg-black/75 z-30 flex items-center justify-center text-center p-3 rounded-full animate-pulse border border-white/10">
                    <span className="text-sm font-mono font-bold text-white tracking-widest">{gestureFeedback}</span>
                  </div>
                )}
              </div>

              {/* Tracks Title and Artist name details */}
              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold text-white tracking-wide">
                  {isPodcastMode ? activePodcastEpisode?.title : currentTrack?.title}
                </h2>
                <p className="text-xs text-gray-400 font-medium font-sans">
                  {isPodcastMode ? activePodcastEpisode?.podcastName : currentTrack?.artist}
                </p>
                {!isPodcastMode && (
                  <span className="text-[10px] text-pink-400 font-mono mt-1 inline-block bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/20">
                    {currentTrack?.genre} • {currentTrack?.bpm} BPM • {currentTrack?.key}
                  </span>
                )}
              </div>

            </div>

            {/* Right Block (Colspan 7): Audio details, Waveform progress bar, Volume, Tempo, Repeat/Shuffle */}
            <div className="lg:col-span-7 flex flex-col space-y-6">
              
              {/* Live Waveform Seekbar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-gray-400 font-mono">
                  <span>{formattedTime(currentTime)}</span>
                  <span>{formattedTime(duration)}</span>
                </div>

                {/* Custom simulated waveform seeking track bar */}
                <div 
                  onClick={handleProgressBarClick}
                  className="relative h-12 w-full bg-white/5 rounded-xl overflow-hidden cursor-pointer border border-white/5 group flex items-end justify-between px-1 select-none"
                >
                  {/* Drawing simulated waveform peaks */}
                  {[...Array(40)].map((_, i) => {
                    const peakHeight = Math.sin(i * 0.2) * 20 + 24 + Math.cos(i * 0.4) * 10;
                    const isPlayed = (i / 40) < (currentTime / (duration || 1));
                    return (
                      <div 
                        key={i}
                        className="w-[1.8%] rounded-full transition-colors"
                        style={{ 
                          height: `${peakHeight}%`,
                          backgroundColor: isPlayed ? themeAccentColor : "rgba(255,255,255,0.12)"
                        }}
                      />
                    );
                  })}

                  {/* Tiny hover scrub handle */}
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 pointer-events-none group-hover:bg-white"
                    style={{ left: `${(currentTime / (duration || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Sliders and speed boosts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Volume slider */}
                <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-gray-400 font-medium">Listening Volume</span>
                    <span className="font-mono text-white">{Math.round(volume * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setIsMuted(!isMuted)}>
                      {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-pink-400" />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full accent-pink-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>

                {/* Tempo / Pitch Speed boost */}
                <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-gray-400 font-medium">Acoustic Speed (Tempo)</span>
                    <span className="font-mono text-white">{playbackRate.toFixed(1)}x</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-indigo-400 font-bold">0.5x</span>
                    <input
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.1"
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                      className="w-full accent-indigo-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-[10px] font-mono text-indigo-400 font-bold">2.0x</span>
                  </div>
                </div>

              </div>

              {/* Master playback deck control bar (shuffle, prev, play, next, repeat) */}
              <div className="flex items-center justify-between bg-white/5 rounded-2xl p-3 border border-white/5">
                
                {/* Shuffle toggle */}
                <button
                  onClick={() => setIsShuffleOn(!isShuffleOn)}
                  className={`p-2.5 rounded-xl transition ${
                    isShuffleOn 
                      ? "bg-pink-500/10 border border-pink-500/20 text-pink-400" 
                      : "text-gray-400 hover:text-white"
                  }`}
                  title="Smart Shuffle"
                >
                  <Shuffle className="w-5 h-5" />
                </button>

                {/* Left Skip */}
                <button
                  onClick={handlePrev}
                  className="p-3 rounded-xl bg-white/5 border border-white/5 text-white hover:bg-white/10 active:scale-90 transition"
                >
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>

                {/* Giant play pause */}
                <button
                  onClick={handlePlayPause}
                  className="p-4.5 rounded-full text-black bg-white hover:scale-105 active:scale-90 shadow-xl transition"
                >
                  {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
                </button>

                {/* Right Skip */}
                <button
                  onClick={handleNext}
                  className="p-3 rounded-xl bg-white/5 border border-white/5 text-white hover:bg-white/10 active:scale-90 transition"
                >
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>

                {/* Repeat mode */}
                <button
                  onClick={() => {
                    if (repeatMode === "none") setRepeatMode("all");
                    else if (repeatMode === "all") setRepeatMode("one");
                    else setRepeatMode("none");
                  }}
                  className={`p-2.5 rounded-xl transition relative border ${
                    repeatMode !== "none"
                      ? "bg-pink-500/10 border-pink-500/20 text-pink-400 font-bold"
                      : "border-transparent text-gray-400 hover:text-white"
                  }`}
                  title="Repeat Modes"
                >
                  <RotateCw className="w-5 h-5" />
                  {repeatMode === "one" && (
                    <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[8px] font-bold px-1 rounded-full">1</span>
                  )}
                </button>

              </div>

              {/* Expandable Lyrics synchronized section */}
              {!isPodcastMode && (
                <div className="h-64">
                  <LyricsPane
                    track={currentTrack}
                    currentTime={currentTime}
                    onSeek={(secs) => {
                      if (audioRef.current) {
                        audioRef.current.currentTime = secs;
                        setCurrentTime(secs);
                      }
                    }}
                  />
                </div>
              )}

            </div>

          </div>

          {/* Footer of the expanded player */}
          <div className="flex items-center justify-between border-t border-white/5 pt-4 text-xs text-gray-500 font-mono">
            <span>BITRATE: {isPodcastMode ? "320 kbps (AAC)" : `${currentTrack?.bitrate} kbps (${currentTrack?.codec})`}</span>
            <span>SAMPLE: {isPodcastMode ? "48.0 kHz" : `${(currentTrack?.sampleRate / 1000).toFixed(1)} kHz`}</span>
          </div>

        </div>
      )}

    </div>
  );
}
