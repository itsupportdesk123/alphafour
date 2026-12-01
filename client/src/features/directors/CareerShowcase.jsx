import { Container } from '@/components/common/Section';
import { cn } from '@/lib/utils';

const FOIL = 'bg-gold-foil bg-clip-text text-transparent';

/**
 * The Managing Director's career as a private-bank style dossier: a heading row with the key figures,
 * a compact index of roles beside one large featured panel (the selected role's story, with a giant
 * outlined numeral and previous / next), then education and attributes as a two-column colophon.
 */
export function CareerShowcase({ label, director, notes, stats = [], children }) {

  return (
    <>
    <section data-tone="dark" aria-labelledby="career-title" className="relative isolate overflow-hidden bg-navy-950 py-24 text-ivory md:py-32">
      {/* Quiet light: one warm pool, one cool pool, fine grain */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_85%_15%,rgb(201_162_75/0.13),transparent_70%),radial-gradient(50%_60%_at_0%_100%,rgb(22_41_90/0.55),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />

      <Container>
        {/* Heading row */}
        {/* Portrait-led introduction */}
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {director && (
            <figure className="relative mx-auto w-full max-w-[26rem] lg:col-span-5 lg:mx-0 lg:max-w-none">
              {/* Offset gold outline behind the photograph */}
              <span aria-hidden className="absolute -bottom-5 -right-5 top-5 left-5 border border-gold/35" />
              <div className="relative bg-gold-foil p-px shadow-[0_60px_120px_-40px_rgb(0_0_0/0.95)]">
                <div className="relative overflow-hidden bg-navy" style={{ aspectRatio: '4 / 5' }}>
                  <img
                    src={director.portrait}
                    srcSet="/assets/directors/parthiban-800.webp 800w, /assets/directors/parthiban-1600.webp 1600w"
                    sizes="(min-width: 1024px) 36vw, 90vw"
                    alt={`Portrait of ${director.name}`}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover object-[50%_18%] transition-transform duration-[2000ms] ease-out hover:scale-[1.03]"
                  />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/10 to-transparent" />
                  <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,transparent_40%,rgb(6_12_28/0.35))]" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
                    <span aria-hidden className="block h-px w-12 bg-gold-foil" />
                    <span className="mt-4 block font-display text-3xl font-light italic sm:text-4xl">{director.name}</span>
                    <span className="mt-2 block text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-gold">{director.position}</span>
                  </figcaption>
                </div>
              </div>
            </figure>
          )}

          <div className="lg:col-span-7">
            <p className="flex items-center gap-4 text-[0.68rem] font-semibold uppercase tracking-[0.34em] text-gold">
              <span aria-hidden className="h-px w-12 bg-gold-foil" />
              {label}
            </p>
            <h2 id="career-title" className="mt-7 font-display text-[clamp(2.8rem,1.6rem+3.6vw,5.75rem)] font-light leading-[0.98] tracking-[-0.01em]">
              A career built <br className="hidden sm:block" />
              <em className={cn('pr-2 italic', FOIL)}>across industries.</em>
            </h2>
            {director?.bio && <p className="mt-8 max-w-xl text-[1.06rem] font-light leading-[1.9] text-ivory/70">{director.bio}</p>}
            {stats.length > 0 && (
              <dl className="mt-12 grid grid-cols-3 border-y border-gold/20 py-8">
                {stats.map((s, i) => (
                  <div key={s.label} className={cn('px-4 first:pl-0 sm:px-6', i > 0 && 'border-l border-gold/25')}>
                    <dd className={cn('font-display text-[clamp(2rem,1.4rem+1.6vw,3.25rem)] font-light leading-none', FOIL)}>{s.value}</dd>
                    <dt className="mt-3 text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-ivory/55">{s.label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        <div className="mt-16 h-px bg-gradient-to-r from-gold/60 via-gold/15 to-transparent md:mt-20" />

      </Container>
    </section>

    {children}

    <section aria-label="Education and attributes" className="relative isolate overflow-hidden bg-surface py-24 text-foreground md:py-32">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-0 -z-10 size-[30rem] rounded-full bg-gold/10 blur-[120px]" />
      <Container>
        <ul className="grid gap-6 md:grid-cols-2 md:gap-8">
          {notes.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="group relative rounded-[2px] bg-gradient-to-br from-gold/60 via-gold/15 to-gold/40 p-px shadow-[0_30px_70px_-35px_rgb(11_22_48/0.35)] transition-transform duration-700 ease-out hover:-translate-y-1.5">
              <article className="relative flex h-full flex-col overflow-hidden rounded-[1px] bg-background p-8 sm:p-10">
                {['left-3 top-3 border-l border-t', 'right-3 top-3 border-r border-t', 'bottom-3 left-3 border-b border-l', 'bottom-3 right-3 border-b border-r'].map((c) => (
                  <span key={c} aria-hidden className={cn('absolute size-4 border-gold/50 transition-colors duration-700 group-hover:border-gold', c)} />
                ))}
                <Icon aria-hidden strokeWidth={0.6} className="pointer-events-none absolute -bottom-8 -right-8 size-48 text-gold/[0.12] transition-all duration-1000 ease-out group-hover:-rotate-6 group-hover:text-gold/20" />
                <span className="relative grid size-14 place-items-center rounded-full bg-gold-foil p-px">
                  <span className="grid size-full place-items-center rounded-full bg-navy text-gold">
                    <Icon className="size-5" strokeWidth={1.25} aria-hidden />
                  </span>
                </span>
                <p className="relative mt-8 text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-gold-ink dark:text-gold">{i === 0 ? 'Education' : 'Character'}</p>
                <h3 className="relative mt-3 font-display text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] font-light leading-tight">{title}</h3>
                <span aria-hidden className="relative mt-6 block h-px w-14 bg-gold-foil transition-all duration-700 group-hover:w-28" />
                <p className="relative mt-6 leading-[1.85] text-muted-foreground">{text}</p>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
    </>
  );
}
