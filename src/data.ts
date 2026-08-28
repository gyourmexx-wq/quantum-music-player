import { Track, Playlist, PodcastEpisode } from "./types";

export const DEFAULT_TRACKS: Track[] = [
  {
    id: "q-1",
    title: "Quantum Horizon",
    artist: "Aether Flux",
    album: "Simulated Resonance",
    duration: 372, // 6:12
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    coverColor: "#ec4899", // Pink
    coverUrl: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600&auto=format&fit=crop",
    genre: "Synthwave",
    bpm: 120,
    key: "G# Minor",
    bitrate: 320,
    sampleRate: 44100,
    codec: "MP3",
    size: "14.2 MB",
    plays: 42,
    addedAt: "2026-06-15T08:00:00Z",
    isFavorite: true,
    lyrics: `Looking into the static haze
Lost inside the neon maze
The frequencies begin to rise
Reaching for the digital skies
[Synthesizer Solo]
We are the ghost in the machine
Living in a neon dream`
  },
  {
    id: "q-2",
    title: "Entropy Wave",
    artist: "Subatomic Void",
    album: "Thermodynamic Vibe",
    duration: 423, // 7:03
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    coverColor: "#8b5cf6", // Purple
    coverUrl: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?q=80&w=600&auto=format&fit=crop",
    genre: "Ambient Techno",
    bpm: 115,
    key: "C Minor",
    bitrate: 1411, // FLAC Quality
    sampleRate: 96000, // Hi-Res
    codec: "FLAC",
    size: "71.4 MB",
    plays: 18,
    addedAt: "2026-06-20T10:30:00Z",
    isFavorite: false,
    lyrics: `In the silence of the black hole
Entropy will take its toll
Frequencies collapsing down
Into a virtual golden crown
[Bass Drop]
Can you hear the sub-bass call?
Watching gravity start to fall`
  },
  {
    id: "q-3",
    title: "Hyperdimensional Drift",
    artist: "Vortex Engine",
    album: "Singularity Overdrive",
    duration: 302, // 5:02
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    coverColor: "#06b6d4", // Cyan
    coverUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=600&auto=format&fit=crop",
    genre: "Future Bass",
    bpm: 128,
    key: "F# Major",
    bitrate: 320,
    sampleRate: 48000,
    codec: "AAC",
    size: "11.5 MB",
    plays: 84,
    addedAt: "2026-06-10T14:15:00Z",
    isFavorite: true,
    lyrics: `Spinning through the fourth dimension
Paying close to your attention
Time is warping, space is bending
Is this journey never ending?
[Slick Synth Fill]
Hyperdrift beyond the sun
We have only just begun`
  },
  {
    id: "q-4",
    title: "Planck Scale Serenade",
    artist: "Nano Symphony",
    album: "Quantum Strings",
    duration: 502, // 8:22
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    coverColor: "#10b981", // Emerald
    coverUrl: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=600&auto=format&fit=crop",
    genre: "Neoclassical",
    bpm: 95,
    key: "A Major",
    bitrate: 2822, // DSD Quality!
    sampleRate: 192000, // Ultra Hi-Res
    codec: "DSD",
    size: "164.8 MB",
    plays: 29,
    addedAt: "2026-06-25T11:45:00Z",
    isFavorite: false,
    lyrics: `Vibrating strings of absolute small
Answering the universe's call
Piano keys drift in a pool of grace
Through the fabric of time and space
[Piano Interlude]
Gentle echoes, planck length size
Hidden deep from human eyes`
  },
  {
    id: "q-5",
    title: "Schrödinger's Beat",
    artist: "Observer Effect",
    album: "Superposition",
    duration: 341, // 5:41
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    coverColor: "#f59e0b", // Amber
    coverUrl: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=600&auto=format&fit=crop",
    genre: "Lofi Beats",
    bpm: 80,
    key: "E Minor",
    bitrate: 320,
    sampleRate: 44100,
    codec: "MP3",
    size: "13.0 MB",
    plays: 128,
    addedAt: "2026-06-27T02:00:00Z",
    isFavorite: true,
    lyrics: `Both alive and both deceased
In the shadow of the beast
Until you open up the box
And unlock the paradox
[Vinyl Crackle Scratch]
Chilling on a rainy night
Superposition is just right`
  }
];

export const DEFAULT_PODCASTS: PodcastEpisode[] = [
  {
    id: "p-1",
    title: "Quantum Computing & Auditory Frequencies",
    podcastName: "The Quantum Lab Podcast",
    duration: 540, // 9 mins
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    coverUrl: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?q=80&w=600&auto=format&fit=crop",
    playbackPosition: 124,
    description: "In this episode, we explore how superpositions and qubits can encode advanced sound fields and represent lossless audio formats of the future.",
    chapters: [
      { title: "Introduction to Qubits", time: 0 },
      { title: "Sound Field Quantization", time: 120 },
      { title: "Dolby Atmos vs Quantum Mapping", time: 300 },
      { title: "Auditory Entanglement Insights", time: 480 }
    ]
  },
  {
    id: "p-2",
    title: "Audiobooks: The Metaphysics of Sound",
    podcastName: "Philosophy of the Universe",
    duration: 610, // 10 mins
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
    coverUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop",
    playbackPosition: 0,
    description: "Chapter 1: The First Resonance. An audiobook investigating the origin of cosmic vibrations and how string theory structures soundscapes.",
    chapters: [
      { title: "Chapter 1: The Pre-Big Bang Silence", time: 0 },
      { title: "Chapter 2: Cosmic Background Hum", time: 180 },
      { title: "Chapter 3: String Harmonics", time: 400 }
    ]
  }
];

export const DEFAULT_EQUALIZER_PRESETS = [
  {
    name: "Quantum Master (Ultra Bass & Clarity)",
    gains: [10, 11, 8, 3, -2, 1, 4, 6, 8, 9],
    bassBoost: 95,
    trebleBoost: 85,
    vocalBoost: 75,
    surroundWidening: 75,
    loudness: 80,
    megaBassMode: true,
    crystalClarity: true,
    dynamicPunch: true
  },
  {
    name: "Mega Bass Dominator (Max Power)",
    gains: [14, 15, 12, 6, 1, -1, 1, 3, 5, 6],
    bassBoost: 100,
    trebleBoost: 60,
    vocalBoost: 40,
    surroundWidening: 50,
    loudness: 90,
    megaBassMode: true,
    crystalClarity: true,
    dynamicPunch: true
  },
  {
    name: "Club & EDM Sub-Rumble",
    gains: [12, 13, 9, 4, -2, 2, 5, 7, 8, 10],
    bassBoost: 95,
    trebleBoost: 80,
    vocalBoost: 50,
    surroundWidening: 85,
    loudness: 85,
    megaBassMode: true,
    crystalClarity: true,
    dynamicPunch: true
  },
  {
    name: "Studio Hi-Res Clarity & Punch",
    gains: [6, 7, 4, 0, -2, 3, 5, 7, 9, 10],
    bassBoost: 75,
    trebleBoost: 90,
    vocalBoost: 85,
    surroundWidening: 60,
    loudness: 70,
    megaBassMode: true,
    crystalClarity: true,
    dynamicPunch: true
  },
  {
    name: "Acoustic / Speech Clarity",
    gains: [2, 3, 4, 1, -1, 5, 7, 8, 7, 6],
    bassBoost: 45,
    trebleBoost: 85,
    vocalBoost: 95,
    surroundWidening: 35,
    loudness: 50,
    megaBassMode: false,
    crystalClarity: true,
    dynamicPunch: true
  },
  {
    name: "Audiophile Flat",
    gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bassBoost: 0,
    trebleBoost: 0,
    vocalBoost: 0,
    surroundWidening: 0,
    loudness: 0,
    megaBassMode: false,
    crystalClarity: false,
    dynamicPunch: false
  }
];

export const DEFAULT_STATS = [
  { day: "Mon", minutes: 45 },
  { day: "Tue", minutes: 72 },
  { day: "Wed", minutes: 110 },
  { day: "Thu", minutes: 65 },
  { day: "Fri", minutes: 125 },
  { day: "Sat", minutes: 180 },
  { day: "Sun", minutes: 140 }
];

export const GENRE_STATS = [
  { name: "Synthwave", value: 40, color: "#ec4899" },
  { name: "Ambient Techno", value: 25, color: "#8b5cf6" },
  { name: "Future Bass", value: 15, color: "#06b6d4" },
  { name: "Lofi Beats", value: 12, color: "#f59e0b" },
  { name: "Neoclassical", value: 8, color: "#10b981" }
];
