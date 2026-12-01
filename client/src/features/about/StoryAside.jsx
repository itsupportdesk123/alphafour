import { useId } from 'react';
import { NumberTicker } from '@/components/effects/NumberTicker';
import { TiltCard } from '@/components/effects/TiltCard';

/**
 * Left column of "Our story" (ported from D:\alphafour-website): the AV Ramana Towers render in a
 * tilting arched frame, a slowly turning tagline seal on its shoulder and a glass stat chip at its foot.
 */
export function StoryAside({ image, stat, ring }) {
  const pathId = `seal-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const glass = 'border border-white/60 bg-white/75 shadow-[0_18px_40px_-18px_rgb(11_22_45/0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-navy/70';

  return (
    <figure className="mt-12">
      <div className="relative">
        <TiltCard maxTilt={6}>
          <div className="rounded-t-[999px] rounded-b-[12px] border border-gold/25 bg-surface p-2.5 shadow-luxe">
            <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[8px]" style={{ aspectRatio: '3 / 4' }}>
              <img src={image.src} width={image.width} height={image.height} alt={image.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(11_22_45/0.45))]" />
            </div>
          </div>
        </TiltCard>

        {/* Turning seal */}
        <div aria-hidden className={`absolute -right-4 -top-6 grid size-32 place-items-center rounded-full lg:-right-10 ${glass}`}>
          <svg viewBox="0 0 120 120" className="absolute inset-0 size-full animate-[spin_28s_linear_infinite] motion-reduce:animate-none">
            <defs>
              <path id={pathId} d="M60 60 m -46 0 a 46 46 0 1 1 92 0 a 46 46 0 1 1 -92 0" />
            </defs>
            <text className="fill-current font-sans" style={{ fontSize: 8.6, letterSpacing: '0.2em' }}>
              <textPath href={`#${pathId}`} textLength="286">
                {ring.toUpperCase()}
              </textPath>
            </text>
          </svg>
          <span className="grid size-14 place-items-center rounded-full bg-navy ring-1 ring-gold/50 shadow-[0_8px_24px_-6px_rgb(201_162_75/0.45)]">
            <img src="/assets/alphalogo-removebg-preview.png" alt="" className="h-7 w-auto brightness-0 invert sepia saturate-[3] hue-rotate-[5deg]" />
          </span>
        </div>

        {/* Stat chip */}
        {stat && (
          <div className={`absolute -bottom-7 -left-3 flex items-center gap-3 rounded-full py-3 pl-5 pr-6 lg:-left-5 ${glass}`}>
            <span className="whitespace-nowrap font-display text-[1.9rem] leading-none text-gold-ink dark:text-gold">
              <NumberTicker value={stat.value} decimals={stat.decimals ?? 0} prefix={stat.prefix} suffix={stat.suffix} />
            </span>
            <span className="max-w-[9rem] text-[0.6rem] font-semibold uppercase leading-snug tracking-[0.2em] text-muted-foreground">{stat.label}</span>
          </div>
        )}
      </div>
      <figcaption className="mt-14 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{image.caption}</figcaption>
    </figure>
  );
}
