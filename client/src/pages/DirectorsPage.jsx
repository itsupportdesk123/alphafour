import { CtaBanner } from '@/components/common/CtaBanner';
import { Reveal } from '@/components/common/Reveal';
import { GlassCard, Section, SectionHeading } from '@/components/common/Section';
import { Seo } from '@/components/common/Seo';
import { PageHero } from '@/components/layout/PageHero';
import TiltStackScroll from '@/components/ui/tilt-stack-scroll';
import { CTA_IMAGES, DIRECTORS_PAGE, EXPERTISE, PROFILE_LABEL, PROFILE_NOTES, ROLE_CARDS } from '@/data/about';
import { DIRECTORS, LEADERS } from '@/data/team';
import { CareerShowcase } from '@/features/directors/CareerShowcase';
import { DirectorsSection } from '@/features/directors/DirectorsSection';

/** Directors page: same sections and content as D:\alphafour-website's Directors page, in this template's UI. */
export default function DirectorsPage() {
  return (
    <>
      <Seo
        title="Directors"
        description={`Meet the directors of Alphafour Infrastructure Pvt Ltd: ${DIRECTORS.map((d) => `${d.name}, ${d.position}`).join('; ')}.`}
        path="/directors"
      />
      <PageHero
        eyebrow={DIRECTORS_PAGE.eyebrow}
        title={
          <>
            {DIRECTORS_PAGE.title[0]} <em className="italic text-gold">{DIRECTORS_PAGE.title[1]}</em>
          </>
        }
        description={DIRECTORS_PAGE.intro}
        image={DIRECTORS_PAGE.image}
        breadcrumbs={[{ label: 'Directors' }]}
      />

      <DirectorsSection />

      {/* Managing Director: professional experience, education and attributes */}
      <CareerShowcase label={PROFILE_LABEL} director={DIRECTORS[0]} notes={PROFILE_NOTES} stats={LEADERS[0].highlights}>
        <TiltStackScroll ariaLabel="Professional experience of Mr. Parthiban A.P." cards={ROLE_CARDS} />
      </CareerShowcase>

      {/* Areas of expertise */}
      <Section tone="surface">
        <SectionHeading eyebrow="Areas of expertise" title="Expertise across industries." />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERTISE.map(({ icon: Icon, title, text }, i) => (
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

      <CtaBanner id="directors-cta-title" image={CTA_IMAGES.directors} eyebrow="Our projects" title={<>Curious what we’re <em className="italic text-gold">building next?</em></>} to="/residences" cta="See our projects" />
    </>
  );
}
