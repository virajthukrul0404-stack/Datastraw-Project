import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EASE_OUT } from '../../motion/presets';
import styles from './IntroSplash.module.css';

interface IntroSplashProps {
  onFadeStart?: () => void;
  onComplete: () => void;
}

type SplashMode = 'video' | 'poster' | 'wordmark';

const INTRO_SEEN_KEY = 'covrd:intro-seen';
const FALLBACK_DELAY_MS = 1000;

export function IntroSplash({ onFadeStart, onComplete }: IntroSplashProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const completeTimer = useRef<number | null>(null);
  const closingRef = useRef(false);
  const onFadeStartRef = useRef(onFadeStart);
  const onCompleteRef = useRef(onComplete);
  onFadeStartRef.current = onFadeStart;
  onCompleteRef.current = onComplete;

  const [mode, setMode] = useState<SplashMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'wordmark'
      : 'video',
  );
  const [isClosing, setIsClosing] = useState(false);

  const complete = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    window.sessionStorage.setItem(INTRO_SEEN_KEY, 'true');
    setIsClosing(true);
    onFadeStartRef.current?.();
    window.setTimeout(() => onCompleteRef.current(), 400);
  }, []);

  const triggerFallback = useCallback((nextMode: 'poster' | 'wordmark') => {
    if (closingRef.current || completeTimer.current !== null) return;
    setMode(nextMode);
    completeTimer.current = window.setTimeout(complete, FALLBACK_DELAY_MS);
  }, [complete]);

  useEffect(() => {
    const alreadySeen = window.sessionStorage.getItem(INTRO_SEEN_KEY) === 'true';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (alreadySeen) {
      onFadeStartRef.current?.();
      onCompleteRef.current();
      return undefined;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') complete();
    };
    window.addEventListener('keydown', onKeyDown);

    if (reduceMotion) {
      triggerFallback('wordmark');
    } else {
      const video = videoRef.current;
      if (video) {
        void video.play().catch(() => triggerFallback('poster'));
      }
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (completeTimer.current !== null) {
        window.clearTimeout(completeTimer.current);
        completeTimer.current = null;
      }
    };
  }, [complete, triggerFallback]);

  return (
    <motion.section
      className={styles.splash}
      initial={{ opacity: 1 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
      aria-label="COVRD introduction"
    >
      {mode === 'video' && (
        <video
          ref={videoRef}
          className={styles.video}
          muted
          playsInline
          autoPlay
          preload="auto"
          poster="/media/intro-poster.jpg"
          onEnded={complete}
          onError={() => triggerFallback('poster')}
        >
          <source src="/media/intro.webm" type="video/webm" />
          <source src="/media/intro.mp4" type="video/mp4" onError={() => triggerFallback('poster')} />
        </video>
      )}
      {mode === 'poster' && (
        <img src="/media/intro-poster.jpg" alt="COVRD" className={styles.video} />
      )}
      {mode === 'wordmark' && <div className={styles.wordmark}>COVRD</div>}

      <button type="button" className={styles.skipButton} onClick={complete}>
        <span>Skip</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </motion.section>
  );
}
