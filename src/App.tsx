import { useCallback, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ScrollContainerProvider } from './context/ScrollContainerContext';
import { useMomentumScrollSnap } from './hooks/useMomentumScrollSnap';
import { BackgroundVideo } from './components/BackgroundVideo';
import { DynamicWebBackground } from './components/DynamicWebBackground';
import { InkParticlesCanvas } from './components/InkParticlesCanvas';
import { KineticCursor } from './components/KineticCursor';
import { AudioController } from './components/AudioController';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { TopNav } from './components/TopNav';
import { SideSceneNav } from './components/SideSceneNav';
import { HeroCinemaSection } from './components/HeroCinemaSection';
import { AboutSpiderSense } from './components/AboutSpiderSense';
import { SkillsWebSection } from './components/SkillsWebSection';
import { ContactFinalScene } from './components/ContactFinalScene';
import { InkMaskReveal, InkSplashTransition } from './components/InkSplashTransition';
import { CameraShakeStage } from './components/CameraShakeStage';
import { CinemaPreloader } from './components/CinemaPreloader';
import { PerformanceDebugOverlay } from './components/PerformanceDebugOverlay';
import { MultiverseGlitchEgg } from './components/MultiverseGlitchEgg';
import { ScrollSpiderSense } from './components/ScrollSpiderSense';
import { ConnectModal } from './components/ConnectModal';

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useMomentumScrollSnap(mainRef);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connectSubject, setConnectSubject] = useState<string | undefined>(undefined);

  const handleOpenConnect = useCallback((subject?: string) => {
    setConnectSubject(subject);
    setConnectOpen(true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ScrollContainerProvider value={mainRef}>
        <div
          ref={stageRef}
          className="relative h-screen w-full overflow-hidden bg-[#060608] text-[#F2EFEA]"
        >
          {/* Spider-Verse Theatrical Opening Preloader */}
          <CinemaPreloader />

          {/* Hidden Multiverse Glitch Easter Egg (Konami Code or Triple-Click) */}
          <MultiverseGlitchEgg stageRef={stageRef} />

          {/* Crimson Gradient Scroll Progress Bar pinned at the top of the main layout */}
          <ScrollProgressBar containerRef={mainRef} />

          {/* Top 3-Zone Navigation */}
          <TopNav onOpenConnect={() => handleOpenConnect()} />

          {/* Minimalist Side-Navigation Scene Dot Menu */}
          <SideSceneNav />

          {/* Spatial Interaction Crimson Kinetic Cursor */}
          <KineticCursor />

          {/* Subtle Cinematic Web Audio Controller (Scroll Sub-Pulses + Web-Swing CTA SFX) */}
          <AudioController />

          {/* Hidden Keyboard-Toggled Performance Debug Overlay (Shift+D / Ctrl+Shift+D) */}
          <PerformanceDebugOverlay />

          {/* Scroll-Reactive Spider-Sense Tingle Overlay */}
          <ScrollSpiderSense />

          {/* Framer Motion Velocity-Driven Camera Shake Stage */}
          <CameraShakeStage>
            {/* Persistent Full-Screen Glowing Background Video (2.0s–19.0s) */}
            <BackgroundVideo />

            {/* Living Interactive Spider-Verse Dynamic Web Background */}
            <DynamicWebBackground />

            {/* Lightweight 60fps Red & White Floating Ink Particles */}
            <InkParticlesCanvas />

            {/* Spider-Verse Movie Intro & Scroll-Snap Cinematic Stage */}
            <main
              ref={mainRef}
              className="scroll-snap-container relative z-10 h-screen w-full overflow-x-hidden overflow-y-auto"
            >
              {/* Scenes 01 & 02: Cinematic Entrance + Sticky Multi-Layer Ink Parallax */}
              <HeroCinemaSection onOpenConnect={() => handleOpenConnect()} />

              {/* Spider-Verse Ink Splash Cut: Hero -> About */}
              <InkSplashTransition variant="slash-right" />

              {/* Scene 03: About Me — Self-Drawing Spider-Sense Web + Crimson Highlights */}
              <InkMaskReveal variant="slash-right">
                <AboutSpiderSense />
              </InkMaskReveal>

              {/* Spider-Verse Ink Splash Cut: About -> Skills */}
              <InkSplashTransition variant="slash-left" />

              {/* Scene 04: Skills — Animated Web-Connected Floating Cards */}
              <InkMaskReveal variant="slash-left">
                <SkillsWebSection />
              </InkMaskReveal>

              {/* Spider-Verse Ink Splash Cut: Skills -> Contact Finale */}
              <InkSplashTransition variant="radial-burst" />

              {/* Scene 05: Contact — Radial Web Finale & Glowing Let's Connect CTA */}
              <InkMaskReveal variant="radial-burst">
                <ContactFinalScene onOpenConnect={() => handleOpenConnect()} />
              </InkMaskReveal>
            </main>
          </CameraShakeStage>

          {/* Interactive Contact & Commission Modal */}
          <ConnectModal
            open={connectOpen}
            initialSubject={connectSubject}
            onClose={() => setConnectOpen(false)}
          />
        </div>
      </ScrollContainerProvider>
    </MotionConfig>
  );
}
