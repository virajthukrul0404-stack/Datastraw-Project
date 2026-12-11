import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { EASE_OUT } from '../../motion/presets';
import styles from './IntroSplash.module.css';

interface IntroSplashProps {
  onComplete: () => void;
}

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    const startPlayback = async () => {
      try {
        // Attempt playback with sound first
        video.muted = false;
        setMuted(false);
        await video.play();
      } catch {
        if (cancelled) return;
        // Browser blocked unmuted autoplay before gesture: play muted and offer instant unmute
        video.muted = true;
        setMuted(true);
        try {
          await video.play();
        } catch {
          // If video fails completely, leave skip button ready
        }
      }
    };

    void startPlayback();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleSound = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (video.paused) {
      try {
        await video.play();
      } catch {
        // ignore
      }
    }
  };

  const handleSurfaceClick = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted) {
      video.muted = false;
      setMuted(false);
      if (video.paused) void video.play();
    }
  };

  return (
    <motion.div
      className={styles.splash}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.01 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
      onClick={handleSurfaceClick}
      role="region"
      aria-label="VIRK intro animation"
    >
      <video
        ref={videoRef}
        className={styles.video}
        src="/intro.mp4"
        playsInline
        preload="auto"
        onEnded={onComplete}
        onTimeUpdate={() => {
          const v = videoRef.current;
          if (v && v.duration > 0) {
            setProgress((v.currentTime / v.duration) * 100);
          }
        }}
      />

      <div className={styles.topBar}>
        <div className={styles.brandBadge}>
          <span className={styles.markGrid} aria-hidden="true">
            <span /><span /><span /><span /><span /><span />
          </span>
          <span>VIRK · Smart Roster</span>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <button
          type="button"
          className={styles.ctrlBtn}
          onClick={toggleSound}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <span>{muted ? 'Enable Sound' : 'Sound On'}</span>
        </button>

        <button
          type="button"
          className={`${styles.ctrlBtn} ${styles.skipBtn}`}
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
        >
          <span>Skip Intro</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className={styles.progressTrack} aria-hidden="true">
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>
    </motion.div>
  );
}
