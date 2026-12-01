import { CtaBanner } from '@/components/common/CtaBanner';

/** Closing call to action over the Chennai skyline, leading to the projects. */
export function BlogCta() {
  return (
    <CtaBanner
      id="blogs-cta-title"
      image="/assets/pages/cta-blogs.webp"
      eyebrow="Our projects"
      title={
        <>
          Building Tomorrow Starts With Better <em className="italic text-gold">Perspectives.</em>
        </>
      }
      description="Discover how ALPHAFOUR transforms ideas into meaningful developments."
      to="/residences"
      cta="Explore Our Projects"
    />
  );
}
