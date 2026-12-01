import { Seo } from '@/components/common/Seo';
import { HeroVideo } from '@/features/hero/HeroVideo';
import { FeaturedSection } from '@/features/home/FeaturedSection';
import { IntroSection } from '@/features/home/IntroSection';
import {
  AmenitiesSection,
  BlogSection,
  EmiSection,
  FloorPlansSection,
  GroupSection,
  LocationSection,
  SiteVisitSection,
  TestimonialsSection,
} from '@/features/home/MoreSections';
import { StatsSection } from '@/features/home/StatsSection';
import { TourSection } from '@/features/home/TourSection';
import { ProjectsRingSection } from '@/features/ring/ProjectsRingSection';
import { FLAGSHIP } from '@/data/residences';
import { organizationSchema, websiteSchema } from '@/lib/seo';
import { FEATURES, site } from '@/config/site';

const flagshipSchema = {
  '@context': 'https://schema.org',
  '@type': 'Residence',
  name: FLAGSHIP.name,
  description: FLAGSHIP.description.split('\n')[0],
  address: { '@type': 'PostalAddress', streetAddress: FLAGSHIP.address, addressLocality: FLAGSHIP.city, addressCountry: 'IN' },
  geo: { '@type': 'GeoCoordinates', latitude: FLAGSHIP.coordinates[0], longitude: FLAGSHIP.coordinates[1] },
  url: `${site.url}/residences/${FLAGSHIP.slug}`,
};

export default function HomePage() {
  return (
    <>
      <Seo title={site.name} jsonLd={[websiteSchema(), organizationSchema(), flagshipSchema]} />
      <HeroVideo />
      <IntroSection />
      <ProjectsRingSection />
      <StatsSection />
      <FeaturedSection />
      <TourSection />
      <AmenitiesSection />
      {FEATURES.floorPlans && <FloorPlansSection />}
      <BlogSection />
      <LocationSection />
      <TestimonialsSection />
      <EmiSection />
      <GroupSection />
      <SiteVisitSection />
    </>
  );
}
