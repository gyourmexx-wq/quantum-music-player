import React, { useState } from "react";
import { Track } from "../types";
import { Lock, Unlock, ShieldAlert, Key, EyeOff, Eye, Sparkles, Fingerprint, RefreshCw } from "lucide-react";

interface PrivateVaultProps {
  hiddenTrackIds: string[];
  availableTracks: Track[];
  onToggleHideTrack: (id: string) => void;
}

export const PrivateVault: React.FC<PrivateVaultProps> = ({
  hiddenTrackIds,
  availableTracks,
  onToggleHideTrack,
}) => {
  const [isLocked, setIsLocked] = useState<boolean>(true);
  const [pin, setPin] = useState<string>("");
  const [savedPin, setSavedPin] = useState<string>("1111"); // default PIN
  const [isSettingNewPin, setIsSettingNewPin] = useState<boolean>(false);
  const [newPinInput, setNewPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<boolean>(false);

  const hiddenTracks = availableTracks.filter((t) => hiddenTrackIds.includes(t.id));

  const handleKeypadPress = (num: string) => {
    setPinError(false);
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);

      // Auto check when 4 digits reached
      if (nextPin === savedPin) {
        setIsLocked(false);
        setPin("");
      } else if (nextPin.length === 4) {
        // Error
        setTimeout(() => {
          setPinError(true);
          setPin("");
        }, 200);
      }
    }
  };

  const handleBiometricUnlock = () => {
    // Simulated fingerprint authorization
    setIsLocked(false);
    setPin("");
  };

  const handleClearPin = () => {
    setPin("");
    setPinError(false);
  };

  const handleSetNewPin = () => {
    if (newPinInput.length === 4) {
      setSavedPin(newPinInput);
      setNewPinInput("");
      setIsSettingNewPin(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6 select-none justify-between overflow-y-auto scrollbar-none">
      
      {/* Locked Keypad screen */}
      {isLocked ? (
        <div className="flex-1 flex flex-col items-center justify-between py-6">
          <div className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mb-3">
              <Lock className="w-5 h-5 text-pink-400 animate-pulse" />
            </div>
            <h3 className="text-base font-semibold text-white">Quantum Vault Encrypted</h3>
            <p className="text-xs text-gray-400 mt-1">Provide 4-digit security PIN or biometric scan</p>
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center gap-3 my-6">
            {[...Array(4)].map((_, i) => (
              <div 
                key={i}
                className={`w-4.5 h-4.5 rounded-full border transition-colors ${
                  pinError 
                    ? "bg-rose-500 border-rose-600 animate-bounce" 
                    : i < pin.length 
                    ? "bg-pink-500 border-pink-600 shadow-md shadow-pink-500/40" 
                    : "bg-white/5 border-white/10"
                }`}
              />
            ))}
          </div>

          {/* Keypad Matrix */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 max-w-[240px] w-full">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                onClick={() => handleKeypadPress(num)}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/5 hover:bg-white/10 active:scale-90 border border-white/10 text-white font-mono font-bold text-lg flex items-center justify-center transition mx-auto"
              >
                {num}
              </button>
            ))}
            <button
              onClick={handleClearPin}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full text-xs text-rose-400 hover:bg-rose-500/10 flex items-center justify-center font-bold font-mono mx-auto"
            >
              CLEAR
            </button>
            <button
              onClick={() => handleKeypadPress("0")}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/5 hover:bg-white/10 active:scale-90 border border-white/10 text-white font-mono font-bold text-lg flex items-center justify-center transition mx-auto"
            >
              0
            </button>
            <button
              onClick={handleBiometricUnlock}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto transition active:scale-90 border border-indigo-500/20"
              title="Simulated Fingerprint Scanner"
            >
              <Fingerprint className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
            </button>
          </div>

          <div className="text-[10px] text-gray-500 font-mono mt-4">
            DEFAULT PASS: 1111
          </div>
        </div>
      ) : (
        /* Unlocked Private Vault contents */
        <div className="flex-1 flex flex-col justify-between h-full space-y-4">
          
          {/* Top Info bar */}
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Unlock className="w-5 h-5 text-emerald-400" />
                Auditory Vault Unlocked
              </h3>
              <p className="text-xs text-gray-400">Manage hidden tracks and private audio archives</p>
            </div>

            <button
              onClick={() => setIsLocked(true)}
              className="flex items-center gap-1 text-[10px] font-mono text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-lg hover:bg-rose-500/20 active:scale-95 transition"
            >
              <Lock className="w-3 h-3" />
              LOCK VAULT
            </button>
          </div>

          {/* List of Hidden Tracks */}
          <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3 pr-2 scrollbar-none">
            {hiddenTracks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-white/5 rounded-2xl border border-white/5">
                <Eye className="w-8 h-8 text-indigo-400 mb-2" />
                <span className="text-xs text-white font-semibold">Vault is Empty</span>
                <p className="text-[10px] text-gray-400 max-w-xs mt-1">
                  You can hide any track from your public home dashboard using the context menus. Hiding them encrypts them here.
                </p>
              </div>
            ) : (
              hiddenTracks.map((track) => (
                <div 
                  key={track.id}
                  className="flex items-center justify-between p-2.5 bg-white/5 border border-white/5 rounded-2xl"
                >
                  <div className="flex items-center gap-3">
                    <img 
                      src={track.coverUrl} 
                      alt={track.title} 
                      className="w-9 h-9 rounded-xl object-cover border border-white/5"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">{track.title}</h4>
                      <p className="text-[10px] text-gray-400 truncate">{track.artist}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleHideTrack(track.id)}
                    className="flex items-center gap-1 text-[10px] bg-white/5 hover:bg-white/10 text-white rounded-lg px-2 py-1 transition border border-white/5"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>

          {/* PIN customiser settings */}
          <div className="border-t border-white/5 pt-4">
            {isSettingNewPin ? (
              <div className="flex items-center justify-between gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                <div className="flex flex-col flex-1">
                  <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider">New 4-digit PIN</span>
                  <input
                    type="password"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="bg-transparent text-white font-mono font-bold text-sm focus:outline-none placeholder-gray-600 tracking-widest mt-1"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSetNewPin}
                    disabled={newPinInput.length !== 4}
                    className="text-[10px] bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg transition"
                  >
                    SAVE
                  </button>
                  <button
                    onClick={() => {
                      setIsSettingNewPin(false);
                      setNewPinInput("");
                    }}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-1.5 rounded-lg transition"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setIsSettingNewPin(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-gray-300 rounded-xl transition font-medium"
              >
                <Key className="w-3.5 h-3.5" />
                Configure Security PIN
              </button>
            )}
          </div>

        </div>
      )}

    </div>
  );
};
