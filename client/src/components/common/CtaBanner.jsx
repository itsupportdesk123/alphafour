import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Parallax } from '@/components/common/Reveal';
import { Container, Eyebrow } from '@/components/common/Section';
import { SmartImage } from '@/components/common/SmartImage';
import { Button } from '@/components/ui/button';
import { fadeUp, stagger, viewportOnce } from '@/lib/motion';

/**
 * Closing banner shared by the inner pages: a parallax photograph under navy shading with a
 * gold-accented heading and one call to action. Each page passes its own photograph so none repeat.
 */
export function CtaBanner({ id, image, eyebrow, title, description, to, cta }) {
  return (
    <section data-tone="dark" data-nav-dark aria-labelledby={id} className="relative isolate overflow-hidden bg-navy text-ivory">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Parallax speed={0.12} className="absolute inset-[-12%_0]">
          <SmartImage src={image} alt="" className="size-full" sizes="100vw" />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-b from-navy/60 via-navy/35 to-navy/75" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      </div>
      <Container>
        <motion.div variants={stagger(0.1)} initial="hidden" whileInView="show" viewport={viewportOnce} className="mx-auto flex max-w-3xl flex-col items-center py-24 text-center md:py-32">
          {eyebrow && (
            <motion.div variants={fadeUp}>
              <Eyebrow tone="dark" withRule={false}>
                {eyebrow}
              </Eyebrow>
            </motion.div>
          )}
          <motion.h2 variants={fadeUp} id={id} className="mt-6 text-balance text-display-lg">
            {title}
          </motion.h2>
          {description && <motion.p variants={fadeUp} className="mt-6 max-w-xl text-pretty text-lg text-ivory/75">{description}</motion.p>}
          <motion.div variants={fadeUp} className="mt-10">
            <Button asChild size="lg">
              <Link to={to}>
                {cta}
                <ArrowRight className="transition-transform duration-500 ease-luxe group-hover/btn:translate-x-1" aria-hidden />
              </Link>
            </Button>
          </motion.div>
        </motion.div>
      </Container>
    </section>
  );
}
