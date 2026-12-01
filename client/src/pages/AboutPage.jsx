import { Award, Lightbulb, Scale } from 'lucide-react';
import { CtaBanner } from '@/components/common/CtaBanner';
import { Reveal, SplitReveal } from '@/components/common/Reveal';
import { Eyebrow, GlassCard, Section, SectionHeading } from '@/components/common/Section';
import { Seo } from '@/components/common/Seo';
import { SmartImage } from '@/components/common/SmartImage';
import { NumberTicker } from '@/components/effects/NumberTicker';
import { Particles } from '@/components/effects/Particles';
import { EnquiryForm } from '@/components/forms/LeadForms';
import { PageHero } from '@/components/layout/PageHero';
import { LandToLandmark } from '@/features/about/LandToLandmark';
import { StoryAside } from '@/features/about/StoryAside';
import {
  ABOUT_HERO,
  ABOUT_STATS,
  ABOUT_STORY,
  COMMITMENTS,
  CTA_IMAGES,
  LANDMARK,
  LANDOWNERS,
  PURPOSE,
  STORY_ASIDE_IMAGE,
  STORY_STAT,
  VALUES,
} from '@/data/about';

const VALUE_ICONS = [Lightbulb, Scale, Award];

/** About page: same sections and content as D:\alphafour-website's About page, in this template's UI. */
export default function AboutPage() {
  return (
    <>
      <Seo title="About" description={ABOUT_HERO.intro} path="/about" />
      <PageHero
        eyebrow="About us"
        title={
          <>
            {ABOUT_HERO.title[0]} <em className="italic text-gold">{ABOUT_HERO.title[1]}</em>
          </>
        }
        description={ABOUT_HERO.intro}
        image={ABOUT_HERO.image}
        breadcrumbs={[{ label: 'About' }]}
      />

      {/* Our story */}
      <Section tone="light">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <Eyebrow>Our story</Eyebrow>
              <StoryAside image={STORY_ASIDE_IMAGE} stat={STORY_STAT} ring={`${ABOUT_HERO.tagline} · Chennai · `} />
            </div>
          </div>
          <div className="lg:col-span-8">
            <SplitReveal as="h2" className="text-display-lg" text={ABOUT_STORY.positioning} />
            <Reveal delay={0.1}>
              <p className="mt-8 text-lg leading-relaxed text-muted-foreground">{ABOUT_STORY.description}</p>
              <div className="mt-8 border-t border-gold/20 pt-8 leading-relaxed text-muted-foreground md:columns-2 md:gap-12">
                {ABOUT_STORY.paragraphs.map((text, i) => (
                  <p key={i} className="mb-5 last:mb-0">
                    {text}
                  </p>
                ))}
              </div>
            </Reveal>
            <Reveal className="mt-10">
              <SmartImage src={ABOUT_STORY.images[0].src} alt={ABOUT_STORY.images[0].alt} ratio={16 / 10} className="rounded-[1.75rem]" />
            </Reveal>
          </div>
        </div>
      </Section>

      {/* Leadership in numbers */}
      <Section tone="dark">
        <Particles quantity={40} />
        <dl className="relative grid grid-cols-2 gap-10 lg:grid-cols-4">
          {ABOUT_STATS.map((s) => (
            <div key={s.label} className="text-center">
              <dd className="font-display text-5xl font-light text-gold-foil sm:text-6xl">
                <NumberTicker value={s.value} decimals={s.decimals ?? 0} prefix={s.prefix} suffix={s.suffix} />
              </dd>
              <dt className="mt-3 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-ivory/75">{s.label}</dt>
            </div>
          ))}
        </dl>
      </Section>

      {/* Mission & vision */}
      <Section tone="surface">
        <SectionHeading eyebrow="Mission & vision" title="Mission and vision" />
        <div className="grid gap-6 lg:grid-cols-2">
          {PURPOSE.map(({ title, text }, i) => (
            <Reveal key={title} delay={i * 0.1}>
              <GlassCard className="h-full p-8 md:p-12">
                <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-gold-ink dark:text-gold">{title}</h3>
                <p className="mt-5 font-display text-3xl leading-snug">{text}</p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Values */}
      <Section tone="light">
        <SectionHeading eyebrow="Values" title="What we stand for." />
        <ul className="grid gap-6 md:grid-cols-3">
          {VALUES.map((v, i) => {
            const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
            return (
              <Reveal as="li" key={v.title} delay={i * 0.08}>
                <GlassCard interactive className="h-full p-8">
                  <span className="inline-flex size-12 items-center justify-center rounded-full bg-navy text-gold">
                    <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-display text-2xl">{v.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{v.text}</p>
                </GlassCard>
              </Reveal>
            );
          })}
        </ul>
      </Section>

      {/* Why Alphafour */}
      <Section tone="surface">
        <SectionHeading eyebrow={ABOUT_HERO.tagline} title="Why Alphafour." />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {COMMITMENTS.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={(i % 3) * 0.08}>
              <GlassCard interactive className="h-full p-7">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-navy text-gold">
                  <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </GlassCard>
            </Reveal>
          ))}
        </ul>
      </Section>

      <LandToLandmark data={LANDMARK} />

      {/* For landowners */}
      <Section id="landowners" tone="light" className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          <img src={LANDOWNERS.image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/90 via-background/80 to-background" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/60" />
        </div>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>{LANDOWNERS.label}</Eyebrow>
            <SplitReveal as="h2" className="mt-6 text-display-lg" text={LANDOWNERS.title} />
            <Reveal delay={0.1}>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{LANDOWNERS.intro}</p>
              <ul className="mt-8 space-y-4">
                {LANDOWNERS.options.map((o) => (
                  <li key={o.title}>
                    <GlassCard className="p-6">
                      <h3 className="font-display text-2xl">{o.title}</h3>
                      <p className="mt-2 leading-relaxed text-muted-foreground">{o.text}</p>
                    </GlassCard>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-6 lg:col-start-7">
            <GlassCard className="p-6 sm:p-9">
              <EnquiryForm source="website/landowners" />
            </GlassCard>
          </Reveal>
        </div>
      </Section>

      <CtaBanner id="about-cta-title" image={CTA_IMAGES.about} eyebrow="Our projects" title={<>Curious what we’re <em className="italic text-gold">building next?</em></>} to="/residences" cta="See our projects" />
    </>
  );
}
