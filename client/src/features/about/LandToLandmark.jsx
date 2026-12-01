import { useLayoutEffect, useRef } from 'react';
import { Container } from '@/components/common/Section';
import { gsap } from '@/lib/gsap';

const SWEEP = 'linear-gradient(135deg, #B8892F 0%, #F3DFA2 50%, #B8892F 100%)'; // tailwind gold-foil

/**
 * "From land to landmark" (ported from D:\alphafour-website): a full-bleed scene that pins while you
 * scroll. The construction site sits underneath; the finished towers rise over it from the bottom
 * edge (clip wipe with a gradient seam), the caption hands over from "Land" to "Landmark" and the
 * headline completes. Phones scrub without pinning; reduced motion shows the finished image.
 */
export function LandToLandmark({ data }) {
  const ref = useRef(null);
  const { before, after, title, intro } = data;

  useLayoutEffect(() => {
    const el = ref.current;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia(el);

    const build = (scrollTrigger) =>
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger })
        .fromTo(q('[data-after]'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, 0)
        .fromTo(q('[data-seam]'), { top: '100%' }, { top: '0%', duration: 1 }, 0)
        // Same viewpoint in both photos: one shared push-in keeps them registered.
        .fromTo(q('[data-before] img, [data-after] img'), { scale: 1.12 }, { scale: 1, duration: 1 }, 0)
        .fromTo(q('[data-chip="before"]'), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -12, duration: 0.2 }, 0.45)
        .fromTo(q('[data-chip="after"]'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.5)
        .fromTo(q('[data-line="2"]'), { autoAlpha: 0.18, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 0.45)
        .fromTo(q('[data-progress]'), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      build({ trigger: el, start: 'top top', end: '+=130%', pin: true, scrub: 0.6 });
    });
    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      build({ trigger: el, start: 'top 75%', end: 'bottom 25%', scrub: 0.6 });
    });
    return () => mm.revert();
  }, []);

  const chip =
    'col-start-1 row-start-1 rounded-full border border-white/15 bg-navy/45 px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur-md';

  return (
    <section ref={ref} data-tone="dark" aria-labelledby="landmark-title" className="relative h-[85svh] overflow-hidden bg-navy md:h-[100svh]">
      <div data-before className="absolute inset-0">
        <img src={before.src} width={before.width} height={before.height} alt={before.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      </div>

      <div data-after className="absolute inset-0 bg-navy">
        <img src={after.src} width={after.width} height={after.height} alt={after.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      </div>
      <div
        data-seam
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-full h-[3px] -translate-y-1/2 shadow-[0_0_24px_4px_rgb(201_162_75/0.55)] motion-reduce:hidden"
        style={{ backgroundImage: SWEEP }}
      />

      {/* Shade for the copy */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy/50 via-transparent via-45% to-navy/90" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy/60 via-navy/10 to-transparent" />

      <Container className="absolute inset-x-0 bottom-0 pb-10 text-ivory md:pb-14">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="max-w-3xl">
            <h2 id="landmark-title" className="font-display text-[clamp(2.6rem,1.4rem+4.6vw,6.5rem)] leading-[0.98]">
              <span data-line="1" className="block">
                {title[0]}
              </span>
              <span data-line="2" className="block italic text-gold">
                {title[1]}
              </span>
            </h2>
            {intro && <p className="mt-6 max-w-lg text-lg font-light leading-relaxed text-ivory/85">{intro}</p>}
          </div>

          <div className="relative grid min-w-[14rem] justify-items-start md:justify-items-end">
            <span data-chip="before" className={`${chip} motion-reduce:invisible`}>
              {before.label}
            </span>
            <span data-chip="after" className={`${chip} invisible motion-reduce:visible`}>
              {after.label}
            </span>
            <span aria-hidden className="mt-4 block h-px w-56 overflow-hidden bg-white/25 motion-reduce:hidden">
              <span data-progress className="block size-full origin-left scale-x-0" style={{ backgroundImage: SWEEP }} />
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
