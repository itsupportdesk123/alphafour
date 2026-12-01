import { useGSAP } from '@gsap/react';
import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { HEADLINES, HERO_MEDIA, HERO_VIDEO, MOBILE_QUERY } from '@/features/hero/heroConfig';
import { useIntroStore } from '@/features/intro/introStore';
import { prefersReducedMotion } from '@/lib/device';
import { gsap } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/ui';

const pad2 = (n) => String(n).padStart(2, '0');
const clamp01 = gsap.utils.clamp(0, 1);

/** Renders a headline title with its `emphasis` word in gold italics. */
function Title({ headline }) {
  const { title, emphasis } = headline;
  const at = emphasis ? title.indexOf(emphasis) : -1;
  if (at < 0) return title;
  return (
    <>
      {title.slice(0, at)}
      <em className="text-gold-foil animate-shimmer pr-2 italic">{emphasis}</em>
      {title.slice(at + emphasis.length)}
    </>
  );
}

function HeadlineCopy({ headline, index }) {
  const Heading = index === 0 ? 'h1' : 'h2';
  return (
    <>
      <p className="flex items-center gap-3 text-micro uppercase text-gold">
        <span aria-hidden className="h-px w-8 bg-gold/80" />
        {headline.kicker}
      </p>
      <Heading
        className={cn(
          'mt-4 text-balance font-display font-light leading-[0.95] tracking-[-0.02em] drop-shadow-[0_4px_30px_rgba(11,22,48,.55)]',
          index === 0 ? 'text-display-2xl' : 'text-display-xl',
        )}
      >
        <Title headline={headline} />
      </Heading>
      <p className="mt-5 max-w-md text-base text-ivory/80 sm:text-lg">{headline.body}</p>
    </>
  );
}

function HeroActions() {
  const openDialog = useUiStore((s) => s.openDialog);
  return (
    <div className="flex flex-wrap gap-3">
      <Button size="lg" onClick={() => openDialog('site-visit', { residence: 'Alphafour Infrastructure', source: 'hero' })}>
        Book a site visit
      </Button>
      <Button asChild size="lg" variant="outline-light">
        <Link to="/residences">Explore projects</Link>
      </Button>
    </div>
  );
}

/**
 * Home hero: the AlphaFour film, full-screen, muted, looping at its own speed. Each scene brings in
 * its headline (HERO_MEDIA.cutTimes), and the loop dips through dark, since the film ends at night
 * and starts in daylight. It pauses off screen and in background tabs, and has a pause button.
 * Reduced motion: the poster, with the film one press away.
 */
export function HeroVideo() {
  const [device] = useState(() => (window.matchMedia(MOBILE_QUERY).matches ? 'mobile' : 'desktop'));
  const [calm] = useState(prefersReducedMotion);
  const media = HERO_MEDIA[device];
  const introOpen = useIntroStore((s) => s.open);

  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const headRefs = useRef([]);
  const barRef = useRef(null);
  const dipRef = useRef(null);

  /** What the visitor wants: reduced motion starts paused. */
  const [paused, setPaused] = useState(calm);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  /** True once the film shows its first frame: it fades in over the poster. */
  const [started, setStarted] = useState(false);
  const [posterHidden, setPosterHidden] = useState(false);
  const [active, setActive] = useState(0);

  // The film starts downloading once the entry intro film is gone, so the intro keeps the bandwidth;
  // with reduced motion, only once asked for. After that it stays attached, paused or not.
  const [src, setSrc] = useState(null);
  const wanted = !introOpen && !paused;
  useEffect(() => {
    if (wanted) setSrc(media.src);
  }, [wanted, media.src]);

  // iOS only autoplays a video that is muted as an attribute, not just as a property.
  useEffect(() => {
    const video = videoRef.current;
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!src) return;
    if (!paused && inView && pageVisible) {
      video.play()?.catch((error) => {
        // Autoplay refused (iOS Low Power Mode, data saver): leave the poster up and offer the play button.
        if (error.name === 'NotAllowedError') setPaused(true);
      });
    } else {
      video.pause();
    }
  }, [src, paused, inView, pageVisible]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(sectionRef.current);
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Once the film has faded in over them, the poster and its blurred placeholder are hidden, so the
  // browser stops compositing two full-screen layers nobody can see.
  useEffect(() => {
    if (!started) return undefined;
    const timer = setTimeout(() => setPosterHidden(true), 900);
    return () => clearTimeout(timer);
  }, [started]);

  // Every frame while the film plays: the progress line, the scene's headline, the dip through dark at the loop.
  useEffect(() => {
    const video = videoRef.current;
    const { cutTimes } = HERO_MEDIA;
    const fade = HERO_VIDEO.loopFade;
    let last = 0;
    let looped = false;
    let scene = 0;
    let dip = -1;
    const onTick = () => {
      if (video.paused || video.readyState < 2) return;
      const time = video.currentTime;
      const duration = video.duration || HERO_MEDIA.duration;
      if (time + 1 < last) looped = true;
      last = time;
      barRef.current.style.transform = `scaleX(${(time / duration).toFixed(4)})`;
      const next = cutTimes.filter((cut) => time >= cut).length;
      if (next !== scene) {
        scene = next;
        setActive(next);
      }
      const nextDip = Math.max(clamp01(1 - (duration - time) / fade), looped ? clamp01(1 - time / fade) : 0);
      if (Math.abs(nextDip - dip) > 0.002) {
        dip = nextDip;
        dipRef.current.style.opacity = dip.toFixed(3);
      }
    };
    gsap.ticker.add(onTick);
    return () => gsap.ticker.remove(onTick);
  }, []);

  // Headlines: the scene's own one rises out of a blur, the previous one lifts away.
  const shown = useRef(0);
  const { duration, rise, blur } = HERO_VIDEO.headline;
  const hidden = calm ? { opacity: 0, y: 0 } : { opacity: 0, y: rise, filter: `blur(${blur}px)` };
  useGSAP(
    () => {
      gsap.set(headRefs.current.slice(1), hidden);
    },
    { scope: sectionRef },
  );
  useGSAP(
    () => {
      const heads = headRefs.current;
      const previous = shown.current;
      if (previous === active) return;
      shown.current = active;
      gsap.to(heads[previous], { ...hidden, y: calm ? 0 : -rise, duration: duration * 0.6, ease: 'power2.in', overwrite: true });
      gsap.fromTo(
        heads[active],
        hidden,
        { opacity: 1, y: 0, filter: calm ? 'none' : 'blur(0px)', duration, delay: duration * 0.45, ease: 'power3.out', overwrite: true },
      );
    },
    { scope: sectionRef, dependencies: [active] },
  );

  return (
    <section
      ref={sectionRef}
      id="top"
      data-tone="dark"
      data-nav-dark
      aria-label="Alphafour Infrastructure film"
      className="relative isolate h-[100svh] min-h-[34rem] w-full overflow-hidden bg-navy text-ivory"
    >
      <div aria-hidden className="absolute inset-0">
        <div className={cn('absolute inset-0 scale-110 bg-cover bg-center blur-2xl', posterHidden && 'invisible')} style={{ backgroundImage: `url("${HERO_MEDIA.placeholder}")` }} />
        <img src={media.poster} alt="" fetchpriority="high" decoding="async" className={cn('absolute inset-0 size-full object-cover', posterHidden && 'invisible')} />
        <video
          ref={videoRef}
          src={src ?? undefined}
          muted
          loop
          playsInline
          preload={src ? 'auto' : 'none'}
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          onPlaying={() => setStarted(true)}
          className={cn('absolute inset-0 size-full object-cover transition-opacity duration-700', started ? 'opacity-100' : 'opacity-0')}
        />
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-40 bg-gradient-to-b from-navy/70 to-transparent" />
      {/* Shade behind the copy: the film opens on a bright daytime shot */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full bg-gradient-to-r from-navy/60 via-navy/20 to-transparent sm:w-3/5" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[28rem] bg-gradient-to-t from-navy/90 via-navy/45 to-transparent" />

      {/* Per-scene headlines (real text), stacked and crossfaded as the film reaches each scene */}
      <div className="absolute inset-x-0 bottom-24 z-[2] px-5 sm:bottom-28 sm:px-10 lg:px-16">
        <div className="pointer-events-none grid max-w-[min(44rem,92vw)]">
          {HEADLINES.map((headline, index) => (
            <div
              key={headline.title}
              ref={(el) => {
                headRefs.current[index] = el;
              }}
              className="[grid-area:1/1] will-change-transform"
            >
              <HeadlineCopy headline={headline} index={index} />
            </div>
          ))}
        </div>
        <div className="mt-8">
          <HeroActions />
        </div>
      </div>

      {/* The dip to dark as the film loops: over the film and its headline, under the controls */}
      <div ref={dipRef} aria-hidden className="pointer-events-none absolute inset-0 z-[3] bg-[#05070d] opacity-0" />

      {/* Scroll cue */}
      <div aria-hidden className="pointer-events-none absolute bottom-28 right-6 z-[4] hidden flex-col items-center gap-3 sm:flex lg:right-1/2 lg:translate-x-1/2">
        <span className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-ivory/80">Scroll to explore</span>
        <span className="relative h-12 w-px overflow-hidden bg-ivory/25">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-scroll-cue bg-gold" />
        </span>
      </div>

      {/* Bottom bar: scene, pause, progress */}
      <div className="absolute inset-x-0 bottom-0 z-[4] px-5 pb-6 sm:px-10 lg:px-16">
        <div className="flex items-center gap-3 pr-16 sm:pr-20">
          <p aria-hidden className="glass-dark rounded-full px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] tabular-nums">
            {pad2(active + 1)} / {pad2(HEADLINES.length)}
          </p>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play film' : 'Pause film'}
            className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold"
          >
            {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
        <div aria-hidden className="mt-4 h-px w-full bg-ivory/15">
          <div ref={barRef} className="h-px origin-left bg-gold-foil" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
    </section>
  );
}
