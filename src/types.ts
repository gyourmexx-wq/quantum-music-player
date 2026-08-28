/**
 * Domain types for Quantum Music Player
 */

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  url: string; // real streaming or blob URL
  coverColor: string; // hex color for dynamic theme extraction
  coverUrl: string; // high-quality visual art or unsplash url
  genre: string;
  bpm: number;
  key: string;
  bitrate: number; // e.g. 320, 1411 (FLAC)
  sampleRate: number; // e.g. 44100, 96000 (Hi-Res)
  codec: string; // MP3, FLAC, ALAC, etc.
  size: string; // e.g. "8.4 MB"
  lyrics?: string;
  isFavorite?: boolean;
  plays: number;
  addedAt: string; // ISO date
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  type: "user" | "ai" | "smart" | "preset";
}

export interface PodcastEpisode {
  id: string;
  title: string;
  podcastName: string;
  duration: number;
  url: string;
  coverUrl: string;
  playbackPosition: number;
  chapters: { title: string; time: number }[];
  description: string;
}

export interface Bookmark {
  id: string;
  trackId: string;
  time: number;
  note: string;
  createdAt: string;
}

export interface EqualizerSettings {
  enabled: boolean;
  presetName: string;
  bands: { freq: string; gain: number }[]; // gains from -18 to +18
  bassBoost: number; // 0 to 100 (Sub & mid bass power)
  trebleBoost: number; // 0 to 100 (Crystal High Frequency)
  vocalBoost: number; // 0 to 100 (Vocal Presence & Clarity)
  surroundWidening: number; // 0 to 100 (3D Spatial soundstage)
  loudness: number; // 0 to 100 (Robust Dynamic Punch & Compression)
  megaBassMode?: boolean; // Ultra-deep sub-bass resonance engine
  crystalClarity?: boolean; // Anti-mud de-boxer & upper-harmonic acoustic exciter
  dynamicPunch?: boolean; // Studio dynamics compressor for punchy, robust transients
  subHarmonics?: number; // 0 to 100 (Warm sub-harmonic saturation)
}

export interface ListeningStat {
  day: string; // E.g. "Mon"
  minutes: number;
}

export interface GenreBreakdown {
  name: string;
  value: number;
  color: string;
}
