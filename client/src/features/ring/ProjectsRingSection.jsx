import { useGSAP } from '@gsap/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eyebrow, Section } from '@/components/common/Section';
import { Button } from '@/components/ui/button';
import { MOBILE_QUERY } from '@/features/hero/heroConfig';
import { RING, RING_COPY, RING_IMAGES, RING_SCROLL } from '@/features/ring/ringConfig';
import { prefersReducedMotion, supportsWebGL } from '@/lib/device';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useLenis } from '@/providers/SmoothScrollProvider';
import { useUiStore } from '@/store/ui';

const RingScene3D = lazy(() => import('@/features/ring/RingScene3D'));

const ringCaption = (image) => RING.captions[image.file] ?? image.caption;
const pad2 = (n) => String(n).padStart(2, '0');
const TITLE_ID = 'projects-ring-title';

/** Ring images in RING.order; anything not listed follows alphabetically. */
const ORDERED_RING = (() => {
  const rank = (file) => {
    const i = RING.order.indexOf(file);
    return i < 0 ? RING.order.length : i;
  };
  return [...RING_IMAGES].sort((a, b) => rank(a.file) - rank(b.file) || a.file.localeCompare(b.file));
})();

function RingActions({ source }) {
  const openDialog = useUiStore((s) => s.openDialog);
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Button size="lg" onClick={() => openDialog('site-visit', { residence: 'Alphafour Infrastructure', source })}>
        Book a site visit
      </Button>
      <Button asChild size="lg" variant="outline-light">
        <Link to="/residences">Explore projects</Link>
      </Button>
    </div>
  );
}

/**
 * "Spaces we have built": the project images on a 360° ring in the sky. As the section scrolls into
 * view the sky and ring fade in; then it stays pinned while the scroll turns the ring exactly once,
 * with the same lazy, gliding scroll the hero used to have. Reduced motion and browsers without
 * WebGL get a row of cards instead.
 */
export function ProjectsRingSection() {
  const [still] = useState(() => prefersReducedMotion() || !supportsWebGL());
  return still ? <RingStill /> : <RingScroll />;
}

function RingScroll() {
  const [isMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [images] = useState(() => (isMobile ? ORDERED_RING.slice(0, RING.mobileCount) : ORDERED_RING));
  const lenis = useLenis();

  const sectionRef = useRef(null);
  const sceneLayerRef = useRef(null);
  const copyRef = useRef(null);
  const footRef = useRef(null);
  const barRef = useRef(null);

  // Mutable state the timeline writes and the 3D layer reads every frame (no React renders while scrolling).
  const state = useRef({ ring: { turn: 0 } }).current;

  const [mounted, setMounted] = useState(false);
  const [live, setLive] = useState(false);
  const [focus, setFocus] = useState(0);
  const onFocus = useCallback((index) => setFocus(index), []);

  // The 3D layer loads when the section is a screen away, and renders only while it is on screen.
  useEffect(() => {
    const section = sectionRef.current;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMounted(true);
        near.disconnect();
      },
      { rootMargin: '100% 0px' },
    );
    const onScreen = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    near.observe(section);
    onScreen.observe(section);
    return () => {
      near.disconnect();
      onScreen.disconnect();
    };
  }, []);

  useGSAP(
    () => {
      // The timeline runs from the section's top entering the screen to its bottom reaching the
      // screen's bottom: the first `entry` of it scrolls the section into view, the rest is pinned.
      const entry = 100 / RING_SCROLL.vh;
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'bottom bottom', scrub: RING_SCROLL.smoothing },
      });
      timeline
        .to({}, { duration: 1 }, 0)
        .fromTo(sceneLayerRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: entry * 0.6, ease: 'power1.inOut' }, entry * 0.3)
        .fromTo(copyRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: entry * 0.45, ease: 'power2.out' }, entry * 0.5)
        .fromTo(footRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: entry * 0.4, ease: 'power2.out' }, entry * 0.6)
        // sine.inOut eases in as the ring arrives and settles onto the first image as the section unpins.
        .fromTo(state.ring, { turn: 0 }, { turn: 1, duration: 1 - entry * 0.5, ease: 'sine.inOut' }, entry * 0.5)
        .fromTo(barRef.current, { scaleX: 0 }, { scaleX: 1, duration: 1 - entry }, entry);
    },
    { scope: sectionRef },
  );

  // Slower, heavier scrolling while the ring is pinned; the site's normal feel everywhere else.
  useEffect(() => {
    if (!lenis) return undefined;
    const virtual = lenis.virtualScroll?.options;
    const base = { wheel: virtual?.wheelMultiplier, touch: virtual?.touchMultiplier, lerp: lenis.options.lerp };
    const { feel } = RING_SCROLL;
    const apply = (lazy) => {
      if (virtual) {
        virtual.wheelMultiplier = lazy ? feel.wheelMultiplier : base.wheel;
        virtual.touchMultiplier = lazy ? feel.touchMultiplier : base.touch;
      }
      lenis.options.lerp = lazy ? feel.lerp : base.lerp;
    };
    const trigger = ScrollTrigger.create({ trigger: sectionRef.current, start: 'top 20%', end: 'bottom bottom', onToggle: (self) => apply(self.isActive) });
    apply(trigger.isActive);
    return () => {
      trigger.kill();
      apply(false);
    };
  }, [lenis]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      data-tone="dark"
      data-nav-dark
      aria-labelledby={TITLE_ID}
      className="relative bg-navy"
      style={{ height: `${RING_SCROLL.vh}vh` }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden text-ivory">
        {/* 3D layer: the project ring in the sky */}
        <div ref={sceneLayerRef} className="invisible absolute inset-0 opacity-0">
          {mounted && (
            <Suspense fallback={null}>
              <RingScene3D state={state} live={live} isMobile={isMobile} ringImages={images} onFocus={onFocus} />
            </Suspense>
          )}
        </div>

        <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_50%_55%,transparent_40%,rgba(5,8,18,.7)_100%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-40 bg-gradient-to-b from-navy/70 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-64 bg-gradient-to-t from-navy/80 to-transparent" />

        <div ref={copyRef} className="pointer-events-none absolute inset-x-0 top-24 z-[2] px-5 text-center sm:top-28">
          <p className="flex items-center justify-center gap-3 text-micro uppercase text-gold">
            <span aria-hidden className="h-px w-8 bg-gold/80" /> {RING_COPY.kicker} <span aria-hidden className="h-px w-8 bg-gold/80" />
          </p>
          <h2 id={TITLE_ID} className="mt-4 text-balance font-display text-display-lg font-light drop-shadow-[0_4px_30px_rgba(11,22,48,.6)]">
            {RING_COPY.title}
          </h2>
        </div>

        <div ref={footRef} className="absolute inset-x-0 bottom-24 z-[2] flex flex-col items-center gap-6 px-5 text-center sm:bottom-28">
          <p aria-live="polite" className="pointer-events-none min-h-[1.75rem] font-display text-2xl italic text-ivory drop-shadow-[0_2px_16px_rgba(5,7,13,.9)] sm:text-3xl">
            {ringCaption(images[focus] ?? images[0])}
          </p>
          <RingActions source="home/ring" />
        </div>

        {/* Captions as text for screen readers and search engines */}
        <ul className="sr-only">
          {images.map((image) => (
            <li key={image.file}>{ringCaption(image)}</li>
          ))}
        </ul>

        {/* Bottom bar: which project, progress through the turn */}
        <div className="absolute inset-x-0 bottom-0 z-[3] px-5 pb-6 sm:px-10 lg:px-16">
          <p aria-hidden className="glass-dark inline-block rounded-full px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] tabular-nums">
            {pad2(focus + 1)} / {pad2(images.length)}
          </p>
          <div aria-hidden className="mt-4 h-px w-full bg-ivory/15">
            <div ref={barRef} className="h-px origin-left bg-gold-foil" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Reduced motion or no WebGL: no pin, no 3D. The projects as a row of cards. */
function RingStill() {
  return (
    <Section id="projects" tone="navy" data-nav-dark aria-labelledby={TITLE_ID}>
      <Eyebrow tone="dark">{RING_COPY.kicker}</Eyebrow>
      <h2 id={TITLE_ID} className="mt-3 font-display text-display-lg font-light">
        {RING_COPY.title}
      </h2>
      <ul className="mt-8 flex snap-x gap-4 overflow-x-auto pb-4">
        {ORDERED_RING.map((image) => (
          <li key={image.file} className="w-72 shrink-0 snap-start sm:w-80">
            <img
              src={image.mobile}
              srcSet={`${image.mobile} 800w, ${image.desktop} 1280w`}
              sizes="20rem"
              alt={ringCaption(image)}
              loading="lazy"
              decoding="async"
              width={800}
              height={533}
              className="aspect-[3/2] w-full rounded-2xl object-cover"
            />
            <p className="mt-3 font-display text-xl italic">{ringCaption(image)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex justify-start">
        <RingActions source="home/ring-still" />
      </div>
    </Section>
  );
}
