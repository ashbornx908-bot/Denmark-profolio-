import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cinemaAudio, DEFAULT_MASTER_VOLUME } from '../audio/cinemaAudioEngine';
import { useScrollContainer } from '../context/ScrollContainerContext';

const PRIMARY_CTA_SELECTOR = '[data-audio-cta="true"], .crimson-glow-btn';
const SKILL_CARD_SELECTOR = '[data-audio-skill-strand]';

/**
 * Subtle, cinematic audio controller pinned cleanly to the bottom-right corner.
 * Triggers low-frequency ambient sub-pulses on scroll, localized web-strand tension SFX
 * on SkillsWebSection cards, and a sharp 'web-swing' sound on primary CTA interactions.
 */
export function AudioController() {
  const scrollContainerRef = useScrollContainer();
  const audioState = useSyncExternalStore(
    cinemaAudio.subscribe,
    cinemaAudio.getSnapshot,
    cinemaAudio.getSnapshot
  );
  const { enabled, running: unlocked, masterVolume } = audioState;
  const lastHoveredCtaRef = useRef<Element | null>(null);
  const lastHoveredSkillRef = useRef<Element | null>(null);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current ?? null;
    const getScrollY = () => (scrollEl ? scrollEl.scrollTop : window.scrollY);
    let lastScrollY = getScrollY();
    let lastScrollTime = performance.now();
    let smoothedSpeed = 0;
    let scrollAccum = 0;
    let settleTimer = 0;

    const unlockAudioOnGesture = () => {
      if (!enabled) return;
      cinemaAudio.unlock();
    };

    const handleScroll = () => {
      if (!enabled) return;
      const now = performance.now();
      const currentY = getScrollY();
      const delta = Math.abs(currentY - lastScrollY);
      const dtMs = Math.max(6, now - lastScrollTime);

      lastScrollY = currentY;
      lastScrollTime = now;

      // Measure live scroll speed (px/s) and smoothly adjust ambient wind & film-reel projector volume
      const instantSpeed = (delta / dtMs) * 1000;
      smoothedSpeed = smoothedSpeed * 0.6 + instantSpeed * 0.4;
      const speedNorm = Math.min(1, smoothedSpeed / 2200);
      cinemaAudio.updateAmbientByScrollSpeed(speedNorm);

      // Ease wind and projector volume smoothly back to low-volume idle floor once scroll rests
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        smoothedSpeed = 0;
        cinemaAudio.updateAmbientByScrollSpeed(0);
      }, 150);

      scrollAccum += delta;

      if (scrollAccum >= 95) {
        const intensity = Math.min(1, Math.max(speedNorm, scrollAccum / 320));
        scrollAccum = 0;
        cinemaAudio.triggerScrollPulse(intensity);
      }
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (!enabled) return;
      const target = e.target as Element | null;
      const cta = target?.closest(PRIMARY_CTA_SELECTOR) ?? null;

      if (cta && cta !== lastHoveredCtaRef.current) {
        lastHoveredCtaRef.current = cta;
        cinemaAudio.triggerWebSwing();
      } else if (!cta) {
        lastHoveredCtaRef.current = null;
      }

      // Localized 'web-strand' tension SFX when hovering over SkillsWebSection cards
      const skillCard = target?.closest(SKILL_CARD_SELECTOR) ?? null;
      if (skillCard && skillCard !== lastHoveredSkillRef.current) {
        lastHoveredSkillRef.current = skillCard;
        const rect = skillCard.getBoundingClientRect();
        const centerRatio = (rect.left + rect.width * 0.5) / Math.max(1, window.innerWidth);
        const pan = (centerRatio * 2 - 1) * 0.65;
        const strandIndex = Number(skillCard.getAttribute('data-audio-skill-index') ?? '0');
        cinemaAudio.triggerWebStrandTension(pan, Number.isFinite(strandIndex) ? strandIndex : 0);
      } else if (!skillCard) {
        lastHoveredSkillRef.current = null;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      unlockAudioOnGesture();
      if (!enabled) return;
      const target = e.target as Element | null;
      if (target?.closest(PRIMARY_CTA_SELECTOR)) {
        cinemaAudio.triggerWebSwing();
      }
    };

    const scrollTarget: EventTarget = scrollEl ?? window;

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('keydown', unlockAudioOnGesture, { passive: true });
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('pointerover', handlePointerOver, { passive: true });

    return () => {
      window.clearTimeout(settleTimer);
      cinemaAudio.updateAmbientByScrollSpeed(0);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', unlockAudioOnGesture);
      scrollTarget.removeEventListener('scroll', handleScroll);
      document.removeEventListener('pointerover', handlePointerOver);
    };
  }, [enabled, scrollContainerRef]);

  const handleToggle = () => {
    if (!enabled || masterVolume <= 0.001) {
      cinemaAudio.setEnabled(true);
      if (masterVolume <= 0.001) {
        cinemaAudio.setMasterVolume(DEFAULT_MASTER_VOLUME);
      }
      cinemaAudio.unlock();
      window.setTimeout(() => {
        cinemaAudio.triggerWebSwing();
      }, 30);
    } else if (!unlocked) {
      cinemaAudio.unlock();
      window.setTimeout(() => {
        cinemaAudio.triggerWebSwing();
      }, 30);
    } else {
      cinemaAudio.setEnabled(false);
    }
  };

  const isActive = enabled && unlocked && masterVolume > 0.001;

  return (
    <div className="fixed right-5 bottom-5 z-40">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isActive}
        aria-label={isActive ? 'Mute cinematic audio' : 'Enable cinematic audio'}
        className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
          isActive
            ? 'border-[#E11D38]/65 bg-[#121218]/95 text-[#F2EFEA] hover:border-[#E11D38]'
            : 'border-white/[0.14] bg-[#0D0D12]/92 text-[#9B9AA3] hover:border-white/[0.28] hover:text-[#F2EFEA]'
        }`}
      >
        {isActive ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[#E11D38]" aria-hidden="true" />
            <span>Audio On</span>
          </>
        ) : (
          <>
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{enabled && masterVolume > 0.001 ? 'Enable Audio' : 'Audio Muted'}</span>
          </>
        )}
      </button>
    </div>
  );
}
