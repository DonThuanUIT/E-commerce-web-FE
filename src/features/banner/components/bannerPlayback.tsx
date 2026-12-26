import { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { msg } from '../../../shared/i18n/language.ts';

interface Props {
  src?: string | null;
  slides: boolean;
  hold: boolean;
  paused: boolean;
  toggle: () => void;
  next: () => void;
}

export function BannerPlayback({
  src,
  slides,
  hold,
  paused,
  toggle,
  next,
}: Props) {
  const anchor = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const active = visible && !paused;
  const video = src && !failed;
  useEffect(() => {
    const element = anchor.current!;
    let inside = false;
    const update = () => setVisible(inside && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    const el = player.current;
    if (!el || !video || !active || ended) return;
    let disposed = false;
    el.muted = true;
    const fail = () => {
      if (!disposed) setFailed(true);
    };
    const timer = window.setTimeout(() => {
      if (el.readyState < 3 || el.paused) fail();
    }, 3000);
    void el.play().catch(fail);
    return () => {
      disposed = true;
      clearTimeout(timer);
      el.pause();
    };
  }, [active, video, ended]);

  useEffect(() => {
    if (!slides || hold || !active || (video && !ended)) return;
    const timer = window.setTimeout(next, ended ? 0 : 6000);
    return () => window.clearTimeout(timer);
  }, [active, slides, hold, video, ended, next]);

  return (
    <>
      <div
        ref={anchor}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        {video && (active || ready) && (
          <video
            ref={player}
            src={src}
            playsInline
            muted
            loop={!slides}
            preload="none"
            onPlaying={() => setReady(true)}
            onEnded={() => setEnded(true)}
            onError={() => setFailed(true)}
            className={
              'size-full object-cover transition-opacity duration-300 ' +
              (ready ? 'opacity-100' : 'opacity-0')
            }
          />
        )}
      </div>
      {(src || slides) && (
        <button
          type="button"
          aria-label={
            failed
              ? msg('Retry video')
              : paused
                ? msg('Play banner')
                : msg('Pause banner')
          }
          onClick={() => {
            if (failed) {
              setFailed(false);
              setReady(false);
              setEnded(false);
              if (paused) toggle();
            } else toggle();
          }}
          className="absolute top-20 right-4 z-10 grid size-11 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 sm:right-8 desk:top-24"
        >
          {paused || failed ? <Play size={18} /> : <Pause size={18} />}
        </button>
      )}
    </>
  );
}
