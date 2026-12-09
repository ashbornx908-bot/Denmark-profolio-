import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Activity, ChevronDown, RotateCcw, Volume2, VolumeX, Wind } from 'lucide-react';
import {
  cinemaAudio,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_WEB_STRAND_VOLUME,
  DEFAULT_WIND_VOLUME,
} from '../audio/cinemaAudioEngine';

interface ChannelSliderProps {
  id: string;
  label: string;
  description: string;
  value: number;
  disabled?: boolean;
  icon: 'master' | 'wind' | 'web';
  onChange: (next: number) => void;
  onCommit?: () => void;
}

function ChannelSlider({
  id,
  label,
  description,
  value,
  disabled = false,
  icon,
  onChange,
  onCommit,
}: ChannelSliderProps) {
  const pct = Math.round(value * 100);
  const isSilent = disabled || pct === 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#F2EFEA] select-none"
        >
          {icon === 'master' ? (
            <Volume2
              className={`h-3.5 w-3.5 shrink-0 ${isSilent ? 'text-[#9B9AA3]' : 'text-[#E11D38]'}`}
              aria-hidden="true"
            />
          ) : icon === 'wind' ? (
            <Wind
              className={`h-3.5 w-3.5 shrink-0 ${isSilent ? 'text-[#9B9AA3]' : 'text-[#E11D38]'}`}
              aria-hidden="true"
            />
          ) : (
            <Activity
              className={`h-3.5 w-3.5 shrink-0 ${isSilent ? 'text-[#9B9AA3]' : 'text-[#E11D38]'}`}
              aria-hidden="true"
            />
          )}
          <span>{label}</span>
        </label>

        <span
          className={`font-mono text-[11px] font-medium tabular-nums ${
            isSilent ? 'text-[#9B9AA3]' : 'text-[#F2EFEA]'
          }`}
        >
          {pct}%
        </span>
      </div>

      <div className="relative flex h-6 items-center rounded-full focus-within:ring-2 focus-within:ring-[#E11D38]/80 focus-within:ring-offset-2 focus-within:ring-offset-[#0B0B11]">
        {/* Track base */}
        <div
          aria-hidden="true"
          className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]"
        >
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-75 ${
              disabled ? 'bg-white/25' : 'bg-gradient-to-r from-[#E11D38] to-[#FF2E4C]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Thumb visual indicator synced to percentage */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-[0_0_10px_rgba(225,29,56,0.45)] transition-transform duration-75 ${
            disabled
              ? 'border-white/30 bg-[#181822]'
              : 'border-[#F2EFEA]/85 bg-[#E11D38]'
          }`}
          style={{ left: `${pct}%` }}
        />

        {/* Accessible native range input overlay */}
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          aria-label={label}
          aria-valuetext={`${pct} percent`}
          onChange={(e) => onChange(Number(e.target.value) / 100)}
          onPointerUp={onCommit}
          onKeyUp={onCommit}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <p className="text-[11px] leading-snug text-[#9B9AA3]">{description}</p>
    </div>
  );
}

/**
 * Floating audio settings dropdown menu in TopNav allowing independent real-time control
 * of Master Audio, Ambient Wind, and Web-Strand Hover sound volumes.
 */
export function AudioSettingsMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const prefersReducedMotion = useReducedMotion();

  const audioState = useSyncExternalStore(
    cinemaAudio.subscribe,
    cinemaAudio.getSnapshot,
    cinemaAudio.getSnapshot
  );

  const isAudible = audioState.enabled && audioState.masterVolume > 0.001;
  const isAtDefaults =
    Math.abs(audioState.masterVolume - DEFAULT_MASTER_VOLUME) < 0.005 &&
    Math.abs(audioState.windVolume - DEFAULT_WIND_VOLUME) < 0.005 &&
    Math.abs(audioState.webStrandVolume - DEFAULT_WEB_STRAND_VOLUME) < 0.005;

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggleMute = () => {
    if (!audioState.enabled) {
      cinemaAudio.setEnabled(true);
      if (audioState.masterVolume <= 0.001) {
        cinemaAudio.setMasterVolume(DEFAULT_MASTER_VOLUME);
      }
      cinemaAudio.unlock();
      window.setTimeout(() => {
        cinemaAudio.triggerFilmTick();
      }, 25);
    } else if (!audioState.running) {
      cinemaAudio.unlock();
      window.setTimeout(() => {
        cinemaAudio.triggerFilmTick();
      }, 25);
    } else {
      cinemaAudio.setEnabled(false);
    }
  };

  const handleMasterChange = (next: number) => {
    if (next > 0 && !audioState.enabled) {
      cinemaAudio.setEnabled(true);
    }
    cinemaAudio.setMasterVolume(next);
    if (next > 0) {
      cinemaAudio.unlock();
    }
  };

  const handleWindChange = (next: number) => {
    if (next > 0 && !audioState.enabled) {
      cinemaAudio.setEnabled(true);
    }
    cinemaAudio.setWindVolume(next);
    if (next > 0) {
      cinemaAudio.unlock();
    }
  };

  const handleWebStrandChange = (next: number) => {
    if (next > 0 && !audioState.enabled) {
      cinemaAudio.setEnabled(true);
    }
    cinemaAudio.setWebStrandVolume(next);
    if (next > 0) {
      cinemaAudio.unlock();
    }
  };

  const handlePreviewWebStrand = () => {
    if (audioState.enabled && audioState.webStrandVolume > 0.001) {
      cinemaAudio.unlock();
      cinemaAudio.triggerWebStrandTension(0, 1);
    }
  };

  const handleReset = () => {
    cinemaAudio.resetVolumes();
    if (!audioState.enabled) {
      cinemaAudio.setEnabled(true);
    }
    cinemaAudio.unlock();
    window.setTimeout(() => {
      cinemaAudio.triggerFilmTick();
    }, 25);
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={panelId}
        aria-label="Audio settings"
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
          open
            ? 'border-[#E11D38]/80 bg-[#14141D] text-[#F2EFEA]'
            : isAudible && audioState.running
              ? 'border-white/[0.14] bg-[#0D0D14]/90 text-[#F2EFEA] hover:border-[#E11D38]/60 hover:bg-[#14141D]'
              : 'border-white/[0.12] bg-[#0D0D14]/80 text-[#9B9AA3] hover:border-white/[0.26] hover:text-[#F2EFEA]'
        }`}
      >
        {isAudible ? (
          <Volume2
            className={`h-3.5 w-3.5 shrink-0 ${audioState.running ? 'text-[#E11D38]' : 'text-[#F2EFEA]'}`}
            aria-hidden="true"
          />
        ) : (
          <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#9B9AA3]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Audio</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-[#9B9AA3] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#F2EFEA]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="Audio mixer settings"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2.5 w-[292px] sm:w-[312px] overflow-hidden rounded-xl border border-white/[0.14] bg-[#0B0B11]/96 shadow-[0_22px_54px_rgba(0,0,0,0.82)] backdrop-blur-md"
          >
            {/* Subtle crimson top accent rule */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-[#E11D38] via-[#FF2E4C]/55 to-transparent"
            />

            <div className="p-4 space-y-4">
              {/* Header row */}
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                <div>
                  <h2 className="font-display text-sm font-semibold tracking-wider text-[#F2EFEA] uppercase">
                    Audio Mixer
                  </h2>
                  <p className="text-[11px] text-[#9B9AA3]">
                    {!audioState.enabled
                      ? 'Audio muted'
                      : audioState.running
                        ? 'Live spatial soundscape'
                        : 'Adjust a slider to activate'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isAtDefaults && audioState.enabled}
                    aria-label="Reset audio levels to defaults"
                    title="Reset defaults"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.03] text-[#9B9AA3] transition-colors hover:border-white/[0.24] hover:text-[#F2EFEA] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-pressed={audioState.enabled && audioState.running}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      audioState.enabled && audioState.running
                        ? 'border-[#E11D38]/65 bg-[#E11D38]/15 text-[#F2EFEA] hover:bg-[#E11D38]/25'
                        : 'border-white/[0.14] bg-white/[0.04] text-[#F2EFEA] hover:border-white/[0.28]'
                    }`}
                  >
                    {audioState.enabled && audioState.running ? (
                      <>
                        <VolumeX className="h-3 w-3 text-[#FF2E4C]" aria-hidden="true" />
                        <span>Mute</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-[#E11D38]" aria-hidden="true" />
                        <span>{audioState.enabled ? 'Enable' : 'Unmute'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Independent volume channels */}
              <div className="space-y-4">
                <ChannelSlider
                  id={`${panelId}-master`}
                  label="Master Volume"
                  description="Overall loudness for ambience, scroll pulses & transitions."
                  value={audioState.masterVolume}
                  disabled={!audioState.enabled}
                  icon="master"
                  onChange={handleMasterChange}
                />

                <ChannelSlider
                  id={`${panelId}-wind`}
                  label="Ambient Wind"
                  description="Continuous rooftop wind that swells dynamically while scrolling."
                  value={audioState.windVolume}
                  disabled={!audioState.enabled}
                  icon="wind"
                  onChange={handleWindChange}
                />

                <ChannelSlider
                  id={`${panelId}-web`}
                  label="Web-Strand Hover"
                  description="Spatial silk tension pluck when hovering Skills web cards."
                  value={audioState.webStrandVolume}
                  disabled={!audioState.enabled}
                  icon="web"
                  onChange={handleWebStrandChange}
                  onCommit={handlePreviewWebStrand}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
