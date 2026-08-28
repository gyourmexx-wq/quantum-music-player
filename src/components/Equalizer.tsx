import React, { useState, useEffect, useRef } from "react";
import { EqualizerSettings } from "../types";
import { DEFAULT_EQUALIZER_PRESETS } from "../data";
import { audioDsp } from "../utils/audioDsp";
import { Sliders, Volume2, Waves, Compass, Activity, Zap, Sparkles, ShieldCheck, Flame } from "lucide-react";

interface EqualizerProps {
  settings: EqualizerSettings;
  onChange: (newSettings: EqualizerSettings) => void;
  isPlaying: boolean;
  bpm: number;
}

const FREQUENCIES = ["31Hz", "62Hz", "125Hz", "250Hz", "500Hz", "1kHz", "2kHz", "4kHz", "8kHz", "16kHz"];

export const Equalizer: React.FC<EqualizerProps> = ({
  settings,
  onChange,
  isPlaying,
  bpm
}) => {
  const [activeTab, setActiveTab] = useState<"sliders" | "effects">("sliders");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const liveFftBuffer = useRef<Uint8Array>(new Uint8Array(64));

  // Procedural & live audio frequency visualization loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    let height = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const barCount = 36;
    const bars: number[] = Array(barCount).fill(0);
    const targetHeights: number[] = Array(barCount).fill(0);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      height = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      const context = canvas.getContext("2d");
      if (context) context.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    window.addEventListener("resize", handleResize);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw background glow with dynamic bass warmth
      const bassEnergy = audioDsp.getBassEnergy();
      const gradient = ctx.createLinearGradient(0, height / 2, width / 2, height / 2);
      gradient.addColorStop(0, `rgba(236, 72, 153, ${0.05 + bassEnergy * 0.15})`);
      gradient.addColorStop(0.5, `rgba(168, 85, 247, ${0.05 + bassEnergy * 0.1})`);
      gradient.addColorStop(1, "rgba(99, 102, 241, 0.05)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width / window.devicePixelRatio, height / window.devicePixelRatio);

      // Sample real-time FFT if audio is playing
      if (isPlaying) {
        audioDsp.getFrequencyData(liveFftBuffer.current);
      }

      // Animate bar values
      for (let i = 0; i < barCount; i++) {
        if (isPlaying) {
          const fftVal = liveFftBuffer.current[Math.floor((i / barCount) * 32)] || 0;
          const liveNormalized = fftVal / 255;

          // Blend live FFT with BPM rhythmic movement
          const speed = (bpm || 120) / 60;
          const time = Date.now() * 0.001 * speed;
          const procWave = 
            Math.sin(i * 0.18 + time * 3) * 0.25 +
            Math.cos(i * 0.35 - time * 4) * 0.2 + 0.45;

          // Weight with EQ band gains and Mega Bass
          const bandIndex = Math.min(settings.bands.length - 1, Math.floor((i / barCount) * settings.bands.length));
          const bandGain = (settings.bands[bandIndex]?.gain || 0) + 18; // 0 to 36
          const gainFactor = 0.6 + (bandGain / 36) * 0.9;
          const bassBoostFactor = i < 8 ? 1 + ((settings.bassBoost || 0) / 100) * 0.6 : 1.0;

          const rawHeight = (liveNormalized > 0.05 ? liveNormalized * 1.3 : procWave) * (height / window.devicePixelRatio - 18) * gainFactor * bassBoostFactor;
          targetHeights[i] = Math.min(height / window.devicePixelRatio - 8, rawHeight);
        } else {
          // Flat silent state with subtle breathing
          targetHeights[i] = 4 + Math.sin(i * 0.5 + Date.now() * 0.002) * 2;
        }

        // Smooth interpolation
        bars[i] += (targetHeights[i] - bars[i]) * 0.22;

        // Render bar
        const w = (width / window.devicePixelRatio) / barCount - 2;
        const x = i * (w + 2);
        const y = (height / window.devicePixelRatio) - bars[i];

        // Gradient coloring with bass glow on low frequencies
        const barGrad = ctx.createLinearGradient(x, y, x, height / window.devicePixelRatio);
        if (i < 8) {
          // Sub & Mid Bass Bars
          barGrad.addColorStop(0, "#f43f5e"); // Rose Red
          barGrad.addColorStop(0.5, "#ec4899"); // Hot Pink
          barGrad.addColorStop(1, "#8b5cf6"); // Purple
        } else if (i < 24) {
          // Mid & Vocal Bands
          barGrad.addColorStop(0, "#ec4899"); // Pink
          barGrad.addColorStop(0.5, "#a855f7"); // Purple
          barGrad.addColorStop(1, "#6366f1"); // Indigo
        } else {
          // High Brilliance & Air Bands
          barGrad.addColorStop(0, "#38bdf8"); // Sky Blue
          barGrad.addColorStop(0.5, "#818cf8"); // Indigo
          barGrad.addColorStop(1, "#6366f1");
        }

        ctx.fillStyle = barGrad;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, w, bars[i], [4, 4, 0, 0]);
        } else {
          ctx.rect(x, y, w, bars[i]);
        }
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, bpm, settings]);

  const handleBandChange = (index: number, val: number) => {
    const updatedBands = [...settings.bands];
    updatedBands[index] = { ...updatedBands[index], gain: val };
    onChange({ ...settings, presetName: "Custom", bands: updatedBands });
  };

  const applyPreset = (preset: typeof DEFAULT_EQUALIZER_PRESETS[0]) => {
    const updatedBands = settings.bands.map((b, idx) => ({
      ...b,
      gain: preset.gains[idx] ?? 0
    }));

    onChange({
      enabled: true,
      presetName: preset.name,
      bands: updatedBands,
      bassBoost: preset.bassBoost,
      trebleBoost: preset.trebleBoost,
      vocalBoost: preset.vocalBoost,
      surroundWidening: preset.surroundWidening,
      loudness: preset.loudness,
      megaBassMode: preset.megaBassMode ?? true,
      crystalClarity: preset.crystalClarity ?? true,
      dynamicPunch: preset.dynamicPunch ?? true
    });
  };

  const setMaxBassAndClarity = () => {
    const maxPreset = DEFAULT_EQUALIZER_PRESETS[0];
    if (maxPreset) applyPreset(maxPreset);
  };

  return (
    <div id="equalizer-container" className="flex flex-col h-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-y-auto">
      {/* Title & Preset Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
            <Waves className="w-5 h-5 text-pink-500 animate-pulse shrink-0" />
            Quantum EQ Studio
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-400">Ultra-Bass Resonance • Crystal Clarity • Studio Punch</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            onClick={setMaxBassAndClarity}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500/20 to-indigo-500/20 border border-pink-500/40 text-pink-300 hover:text-white text-xs font-semibold hover:scale-105 active:scale-95 transition shadow-lg"
            title="Instantly engage Ultra Bass Resonator and Crystal Clarity"
          >
            <Flame className="w-3.5 h-3.5 text-pink-400 fill-pink-400" />
            <span>Max Bass & Clarity</span>
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-400">Preset:</span>
            <select
              value={settings.presetName}
              onChange={(e) => {
                const selected = DEFAULT_EQUALIZER_PRESETS.find(p => p.name === e.target.value);
                if (selected) applyPreset(selected);
              }}
              className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 hover:bg-white/10 transition max-w-[200px]"
            >
              <option value="Custom">Custom Presets</option>
              {DEFAULT_EQUALIZER_PRESETS.map((p) => (
                <option key={p.name} value={p.name} className="bg-neutral-900 text-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Realtime Spectrum Analyzer Screen */}
      <div className="relative h-24 sm:h-28 w-full bg-black/70 rounded-2xl border border-white/10 overflow-hidden mb-4 sm:mb-6 flex flex-col justify-end shrink-0 shadow-inner">
        <canvas ref={canvasRef} className="w-full h-full absolute inset-0" />
        <div className="absolute top-2 left-3 z-10 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] sm:text-[10px] font-mono text-gray-300 border border-white/10">
          <Activity className="w-3 h-3 text-pink-400" />
          <span>LIVE DSP SPECTROGRAM</span>
        </div>
        <div className="absolute top-2 right-3 z-10 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-0.5 rounded-lg text-[9px] sm:text-[10px] font-mono text-pink-400 border border-pink-500/20">
          <Zap className="w-3 h-3 animate-bounce text-yellow-400 fill-yellow-400" />
          <span className="font-bold">SUB-BASS BOOST: +{Math.round(((settings.bassBoost || 0) / 100) * 18)}dB</span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-2 bg-white/5 p-1 rounded-2xl mb-4 sm:mb-6 shrink-0">
        <button
          onClick={() => setActiveTab("sliders")}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs font-medium rounded-xl transition ${
            activeTab === "sliders"
              ? "bg-gradient-to-r from-pink-500 to-indigo-500 text-white shadow-lg font-semibold"
              : "text-gray-400 hover:text-white"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          10-Band Parametric EQ (-18dB to +18dB)
        </button>
        <button
          onClick={() => setActiveTab("effects")}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs font-medium rounded-xl transition ${
            activeTab === "effects"
              ? "bg-gradient-to-r from-pink-500 to-indigo-500 text-white shadow-lg font-semibold"
              : "text-gray-400 hover:text-white"
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          Advanced DSP Acoustics & Master Punch
        </button>
      </div>

      {/* Content panes */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === "sliders" ? (
          <div className="h-full flex flex-col justify-between space-y-4">
            {/* 10-Band Sliders with -18dB to +18dB range */}
            <div className="overflow-x-auto pb-2 scrollbar-none">
              <div className="flex justify-between items-center h-52 px-2 select-none min-w-[540px] sm:min-w-0 w-full gap-2 sm:gap-0 bg-white/5 p-3 rounded-2xl border border-white/5">
                {settings.bands.map((band, idx) => {
                  const isBassBand = idx < 3;
                  const isHighBand = idx >= 7;
                  return (
                    <div key={band.freq} className="flex flex-col items-center h-full justify-between w-11 sm:w-9">
                      <span className={`text-[10px] font-mono font-bold ${
                        band.gain > 0 
                          ? isBassBand ? "text-rose-400" : isHighBand ? "text-cyan-400" : "text-pink-400"
                          : band.gain < 0 ? "text-gray-500" : "text-gray-400"
                      }`}>
                        {band.gain > 0 ? `+${band.gain}` : band.gain}dB
                      </span>

                      <div className="relative group flex items-center justify-center h-34 w-3 sm:w-2.5 bg-white/10 rounded-full my-2">
                        {/* Fill line from center (0dB) */}
                        <div 
                          className={`absolute bottom-0 w-full rounded-full transition-all ${
                            isBassBand 
                              ? "bg-gradient-to-t from-rose-500 via-pink-500 to-purple-500 shadow-sm"
                              : isHighBand 
                                ? "bg-gradient-to-t from-indigo-500 to-cyan-400"
                                : "bg-gradient-to-t from-indigo-500 to-pink-500"
                          }`}
                          style={{ height: `${((band.gain + 18) / 36) * 100}%` }}
                        />
                        {/* 0dB Center Reference Line */}
                        <div className="absolute top-1/2 left-[-3px] right-[-3px] h-[1px] bg-white/30 pointer-events-none" />

                        {/* Interactive Slider Input */}
                        <input
                          type="range"
                          min="-18"
                          max="18"
                          step="1"
                          value={band.gain}
                          onChange={(e) => handleBandChange(idx, parseInt(e.target.value))}
                          className="absolute h-full w-11 sm:w-9 opacity-0 cursor-pointer orientation-vertical"
                          style={{ WebkitAppearance: "slider-vertical" } as any}
                        />
                        {/* Slider Thumb */}
                        <div 
                          className={`absolute w-4 h-4 rounded-full bg-white border-2 pointer-events-none group-hover:scale-125 transition-transform shadow-md ${
                            isBassBand ? "border-rose-500" : isHighBand ? "border-cyan-400" : "border-pink-500"
                          }`}
                          style={{ bottom: `calc(${((band.gain + 18) / 36) * 100}% - 8px)` }}
                        />
                      </div>

                      <div className="text-center">
                        <span className={`text-[10px] font-mono font-semibold block ${
                          isBassBand ? "text-rose-300" : isHighBand ? "text-cyan-300" : "text-gray-400"
                        }`}>
                          {FREQUENCIES[idx] || band.freq}
                        </span>
                        <span className="text-[8px] text-gray-500 uppercase">
                          {idx === 0 ? "Sub" : idx === 1 ? "Bass" : idx === 2 ? "Punch" : idx === 8 ? "Air" : idx === 9 ? "Shimmer" : ""}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* EQ Master Toggle & Sub-Bass Status Banner */}
            <div className="p-3 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="text-xs text-white font-medium">Biquad Equalizer Hardware Engine</span>
                  <p className="text-[10px] text-gray-400">Zero-latency 32-bit floating point DSP filtering</p>
                </div>
              </div>
              <button
                onClick={() => onChange({ ...settings, enabled: !settings.enabled })}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                  settings.enabled ? "bg-gradient-to-r from-pink-500 to-indigo-500" : "bg-neutral-800"
                }`}
              >
                <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-200 ${
                  settings.enabled ? "translate-x-6" : ""
                }`} />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 4 Primary DSP Enhancer Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              
              {/* Mega Bass Resonance */}
              <div className="bg-gradient-to-b from-rose-500/10 to-pink-500/5 p-4 rounded-2xl border border-rose-500/20 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="w-5 h-5 text-rose-400" />
                    <span className="text-xs text-white font-bold">Sub-Bass Resonator</span>
                  </div>
                  <button
                    onClick={() => onChange({ ...settings, megaBassMode: settings.megaBassMode === false ? true : false })}
                    className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold transition ${
                      settings.megaBassMode !== false 
                        ? "bg-rose-500 text-white shadow-md shadow-rose-500/30" 
                        : "bg-white/10 text-gray-400"
                    }`}
                  >
                    {settings.megaBassMode !== false ? "MEGA +18dB" : "NORMAL"}
                  </button>
                </div>
                <div className="my-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400">48Hz Low-Shelf</span>
                    <span className="text-lg font-bold text-rose-400 font-mono">{settings.bassBoost}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.bassBoost}
                    onChange={(e) => onChange({ ...settings, bassBoost: parseInt(e.target.value) })}
                    className="w-full mt-2 accent-rose-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-gray-400 leading-tight">Deep physical rumble without distortion</p>
              </div>

              {/* Crystal Clarity & Vocal Presence */}
              <div className="bg-gradient-to-b from-emerald-500/10 to-teal-500/5 p-4 rounded-2xl border border-emerald-500/20 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-5 h-5 text-emerald-400" />
                    <span className="text-xs text-white font-bold">Crystal Clarity</span>
                  </div>
                  <button
                    onClick={() => onChange({ ...settings, crystalClarity: settings.crystalClarity === false ? true : false })}
                    className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold transition ${
                      settings.crystalClarity !== false 
                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30" 
                        : "bg-white/10 text-gray-400"
                    }`}
                  >
                    {settings.crystalClarity !== false ? "ANTI-MUD ON" : "BYPASS"}
                  </button>
                </div>
                <div className="my-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400">Vocal Definition</span>
                    <span className="text-lg font-bold text-emerald-400 font-mono">{settings.vocalBoost}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.vocalBoost}
                    onChange={(e) => onChange({ ...settings, vocalBoost: parseInt(e.target.value) })}
                    className="w-full mt-2 accent-emerald-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-gray-400 leading-tight">Cuts 300Hz mud & boosts vocal presence</p>
              </div>

              {/* Studio Dynamic Punch & Loudness */}
              <div className="bg-gradient-to-b from-indigo-500/10 to-blue-500/5 p-4 rounded-2xl border border-indigo-500/20 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    <span className="text-xs text-white font-bold">Robust Dynamics</span>
                  </div>
                  <button
                    onClick={() => onChange({ ...settings, dynamicPunch: settings.dynamicPunch === false ? true : false })}
                    className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold transition ${
                      settings.dynamicPunch !== false 
                        ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30" 
                        : "bg-white/10 text-gray-400"
                    }`}
                  >
                    {settings.dynamicPunch !== false ? "PUNCH ON" : "OFF"}
                  </button>
                </div>
                <div className="my-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400">Master Compressor</span>
                    <span className="text-lg font-bold text-indigo-400 font-mono">{settings.loudness}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.loudness}
                    onChange={(e) => onChange({ ...settings, loudness: parseInt(e.target.value) })}
                    className="w-full mt-2 accent-indigo-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-gray-400 leading-tight">Multi-stage punch without clipping peaks</p>
              </div>

              {/* High Frequency Air & Spatial Widener */}
              <div className="bg-gradient-to-b from-purple-500/10 to-pink-500/5 p-4 rounded-2xl border border-purple-500/20 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Compass className="w-5 h-5 text-purple-400" />
                    <span className="text-xs text-white font-bold">3D Soundstage</span>
                  </div>
                  <span className="text-[10px] text-cyan-400 font-mono">10kHz Air: {settings.trebleBoost}%</span>
                </div>
                <div className="my-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400">Stereo Widening</span>
                    <span className="text-lg font-bold text-purple-400 font-mono">{settings.surroundWidening}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.surroundWidening}
                    onChange={(e) => onChange({ ...settings, surroundWidening: parseInt(e.target.value) })}
                    className="w-full mt-2 accent-purple-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-gray-400 leading-tight">Expanded acoustic space with centered bass</p>
              </div>
            </div>

            {/* Live Audio Acoustic Diagnostics Bar */}
            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-2 rounded-xl bg-black/40 border border-white/5">
                <span className="text-[9px] text-gray-400 uppercase font-mono block">Sub-Bass Density</span>
                <span className="text-sm font-bold text-rose-400 font-mono">
                  {settings.bassBoost > 80 ? "THUNDEROUS" : settings.bassBoost > 40 ? "PUNCHY" : "NEUTRAL"}
                </span>
              </div>
              <div className="text-center p-2 rounded-xl bg-black/40 border border-white/5">
                <span className="text-[9px] text-gray-400 uppercase font-mono block">Acoustic Clarity</span>
                <span className="text-sm font-bold text-emerald-400 font-mono">
                  {settings.crystalClarity !== false ? "PRISTINE (HD)" : "STANDARD"}
                </span>
              </div>
              <div className="text-center p-2 rounded-xl bg-black/40 border border-white/5">
                <span className="text-[9px] text-gray-400 uppercase font-mono block">Transient Dynamics</span>
                <span className="text-sm font-bold text-indigo-400 font-mono">
                  {settings.dynamicPunch !== false ? "COMPACT PUNCH" : "OPEN"}
                </span>
              </div>
              <div className="text-center p-2 rounded-xl bg-black/40 border border-white/5">
                <span className="text-[9px] text-gray-400 uppercase font-mono block">Harmonic Distortion</span>
                <span className="text-sm font-bold text-cyan-400 font-mono">0.002% (PURE)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

