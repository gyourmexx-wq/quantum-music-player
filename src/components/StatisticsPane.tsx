import React, { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { DEFAULT_STATS, GENRE_STATS } from "../data";
import { Calendar, Award, Clock, Smartphone, Download, Sparkles, TrendingUp, HelpCircle } from "lucide-react";

export const StatisticsPane: React.FC = () => {
  const [streak, setStreak] = useState<number>(14);
  const [activeHours, setActiveHours] = useState<string>("9 PM - 11 PM");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Weekly");

  const totalMinutes = DEFAULT_STATS.reduce((acc, curr) => acc + curr.minutes, 0);
  const avgMinutes = Math.round(totalMinutes / DEFAULT_STATS.length);

  // Simulated export listening reports
  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(
      JSON.stringify({
        period: selectedPeriod,
        totalListeningMinutes: totalMinutes,
        avgDailyMinutes: avgMinutes,
        streakDays: streak,
        activeHours,
        favoriteGenres: GENRE_STATS,
        weeklyData: DEFAULT_STATS
      }, null, 2)
    );
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Quantum_Music_Insights_Report_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="flex flex-col h-full bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-y-auto space-y-4 sm:space-y-6 select-none scrollbar-none">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400 animate-pulse shrink-0" />
            <span>Quantum Auditory Analytics</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-400">Personalized listening statistics and biometric metrics</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 hover:bg-white/10 transition"
          >
            <option value="Weekly" className="bg-neutral-900">Weekly Summary</option>
            <option value="Monthly" className="bg-neutral-900">Monthly Recap</option>
            <option value="Annual" className="bg-neutral-900">Yearly Music Wrap</option>
          </select>

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl px-3.5 py-2 font-medium transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Bento Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Time */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 mb-1 sm:mb-2" />
          <div>
            <span className="text-[9px] sm:text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Total Listening</span>
            <span className="text-base sm:text-xl font-bold text-white font-mono">{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</span>
          </div>
          <span className="text-[8px] sm:text-[9px] text-indigo-400 font-medium font-mono mt-1">This {selectedPeriod}</span>
        </div>

        {/* Listening Streak */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
          <Award className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400 mb-1 sm:mb-2" />
          <div>
            <span className="text-[9px] sm:text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Daily Streak</span>
            <span className="text-base sm:text-xl font-bold text-white font-mono">{streak} Days</span>
          </div>
          <span className="text-[8px] sm:text-[9px] text-pink-400 font-medium font-mono mt-1">Streaking strong 🔥</span>
        </div>

        {/* Favorite Hours */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
          <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 mb-1 sm:mb-2" />
          <div>
            <span className="text-[9px] sm:text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Peak Hours</span>
            <span className="text-xs sm:text-sm font-bold text-white mt-0.5 sm:mt-1 block truncate">{activeHours}</span>
          </div>
          <span className="text-[8px] sm:text-[9px] text-cyan-400 font-medium font-mono mt-1">Circadian focus</span>
        </div>

        {/* Active Device */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
          <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 mb-1 sm:mb-2" />
          <div>
            <span className="text-[9px] sm:text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Fav Device</span>
            <span className="text-xs sm:text-sm font-bold text-white mt-0.5 sm:mt-1 block truncate">Sony WH-1000XM5</span>
          </div>
          <span className="text-[8px] sm:text-[9px] text-emerald-400 font-medium font-mono mt-1">Bluetooth LDAC</span>
        </div>
      </div>

      {/* Recharts Area Chart for Playback Duration */}
      <div className="bg-white/5 border border-white/5 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 mb-3 sm:mb-4">
          <h3 className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-pink-400" />
            Active Listening Minutes
          </h3>
          <span className="text-[11px] sm:text-xs font-mono text-gray-400">Daily Average: {avgMinutes} mins</span>
        </div>

        <div className="h-40 sm:h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DEFAULT_STATS} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="day" 
                stroke="#9ca3af" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#9ca3af" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
              />
              <Tooltip 
                contentStyle={{ backgroundColor: "rgba(10, 10, 10, 0.9)", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "12px" }}
                labelClassName="text-xs text-gray-400 font-mono"
                itemStyle={{ color: "#ec4899", fontSize: "11px", fontWeight: "bold" }}
              />
              <Area 
                type="monotone" 
                dataKey="minutes" 
                stroke="#6366f1" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorMinutes)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Genre Breakdown & Device Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Genre Percentage Bar chart */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs sm:text-sm font-semibold text-white">Genre Spectrum</h4>
            <Sparkles className="w-4 h-4 text-yellow-400 animate-spin" style={{ animationDuration: "8s" }} />
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {GENRE_STATS.map((genre) => (
              <div key={genre.name} className="flex flex-col space-y-1">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-gray-300">{genre.name}</span>
                  <span className="text-white font-mono font-semibold">{genre.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${genre.value}%`, backgroundColor: genre.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Listening Hours insights */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-white mb-2">Quantum IQ Analysis</h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Your audio profile suggests a high preference for <strong className="text-indigo-400 font-medium">high-tempo focus frequencies</strong> during late evening hours. This aligns with productive circadian cycles.
            </p>
          </div>

          <div className="pt-4 border-t border-white/5 mt-4 flex items-center justify-between text-[10px] text-gray-500 font-mono">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-pink-500" />
              STREAK: 28 Days
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              LIVE METRICS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
