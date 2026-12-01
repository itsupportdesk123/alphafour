import { Bot, Briefcase, Building2, Gem, GraduationCap, Hammer, Leaf, Lightbulb, RefreshCw, Rocket, ShieldCheck, Sparkles, Users, Wifi } from 'lucide-react';

/**
 * About and Directors page content, cloned from D:\alphafour-website
 * (client/src/data/company.json `about` / `directorsPage`, and data/directors.json `profile`).
 * Images were copied into public/assets/about and public/assets/directors.
 */

export const ABOUT_HERO = {
  eyebrow: 'Discover Alphafour Infrastructure Pvt Ltd',
  title: ['Rooted in Chennai,', 'built for tomorrow.'],
  tagline: 'Excellence in Infrastructure & Innovation',
  intro:
    'At AlphaFour Infrastructure, we create sustainable, innovative and future-ready spaces that inspire growth, connect communities and build a better tomorrow.',
  image: '/assets/about/hero-bg.webp',
};

export const ABOUT_STORY = {
  heading: 'About Alphafour Infrastructure Pvt Ltd',
  positioning: 'Revolutionizing the construction industry with a blend of modern technology',
  description:
    'Alphafour Infrastructure is a premier real estate development company committed to creating exceptional living spaces. With years of experience and a team of dedicated professionals, we have established a reputation for delivering high-quality residential projects that stand the test of time.',
  paragraphs: [
    'Welcome to Alphafour Infrastructure Pvt Ltd, where we redefine construction experiences with innovation, integrity, and excellence. Our company is committed to transforming the way people buy, sell, rent, and invest in properties, offering personalized services and cutting-edge solutions tailored to meet our clients’ diverse needs.',
    'Alphafour Infrastructure Pvt Ltd is a leading upcoming construction company spearheaded by a team of seasoned professionals and highly experienced management experts who have effectively overseen numerous businesses with turnovers exceeding Rs 5,000 crores across multiple countries.',
    'Our primary focus is on delivering top-notch construction services for buildings, commercial spaces, and infrastructure projects, aiming to establish new standards for quality, innovation, and client satisfaction on a global scale.',
  ],
  images: [
    { src: '/assets/about/aboutcard.webp', width: 1080, height: 675, alt: 'A contemporary residence with a white and charcoal facade, lit at dusk' },
    { src: '/assets/about/aerial-dusk.webp', width: 1800, height: 1013, alt: 'AV Ramana Towers seen from above at dusk, artist impression' },
  ],
};

export const ABOUT_STATS = [
  { value: 25, suffix: '+', label: 'Years of leadership experience' },
  { value: 2.5, decimals: 1, suffix: 'M+', label: 'Sq ft developed in Chennai' },
  { value: 5000, prefix: '₹', suffix: '+', label: 'Crore business turnover led' },
  { value: 6, suffix: '+', label: 'Companies led' },
];

export const PURPOSE = [
  {
    title: 'Our Mission',
    text: 'To transform the real estate landscape by providing innovative, high-quality, and sustainable construction solutions that exceed client expectations and set new benchmarks in the industry.',
  },
  {
    title: 'Our Vision',
    text: 'To be a global leader in construction, known for our commitment to excellence, integrity, and customer satisfaction.',
  },
];

export const PURPOSE_IMAGE = {
  src: '/assets/pages/about-purpose.webp',
  width: 849,
  height: 489,
  alt: 'A residential tower lit at night',
};

export const VALUES = [
  { title: 'Innovation', text: 'Cutting-edge solutions tailored to meet our clients’ diverse needs.' },
  { title: 'Integrity', text: 'A commitment to excellence, integrity and customer satisfaction in every project.' },
  { title: 'Excellence', text: 'New standards for quality, innovation and client satisfaction.' },
];

export const COMMITMENTS = [
  { icon: ShieldCheck, title: 'Earthquake Resistance', text: 'Our buildings are designed with earthquake-resistant features to ensure safety and stability in seismic events, giving our clients peace of mind.' },
  { icon: Hammer, title: 'Expert Craftsmanship', text: 'Our team of experienced professionals upholds the highest standards of craftsmanship, striving to exceed industry benchmarks.' },
  { icon: Gem, title: 'Premium Materials', text: 'We use only the finest materials and advanced construction technologies to ensure durability and aesthetic appeal.' },
  { icon: Leaf, title: 'Sustainable Practices', text: 'We incorporate energy-efficient systems and eco-friendly materials to minimize environmental impact and promote sustainable living.' },
  { icon: Users, title: 'Client-Centered Approach', text: 'We prioritize our clients’ needs, working closely with them to create homes that perfectly reflect their vision.' },
  { icon: RefreshCw, title: 'Continuous Improvement', text: 'We are committed to refining our processes and enhancing our quality to deliver apartments that stand the test of time.' },
];

export const LANDMARK = {
  title: ['From land', 'to landmark.'],
  intro: 'Every Alphafour project starts as a plot of land and a plan, and ends as an address people are proud of.',
  before: { src: '/assets/about/about-land.webp', width: 2400, height: 1340, alt: 'The AV Ramana Towers site in T. Nagar during construction', label: 'Land · under construction' },
  after: { src: '/assets/about/about-landmark.webp', width: 2400, height: 1340, alt: 'AV Ramana Towers completed and lit at night on the same street, artist impression', label: 'Landmark · AV Ramana Towers' },
};

/** Mr. Parthiban A.P.'s professional experience, shown on the About page. */
export const PROFILE_LABEL = 'Mr. Parthiban A.P.';

export const EXPERIENCES = [
  {
    title: 'Managing Director, Alphafour Infrastructure Pvt Ltd',
    text: 'As the Managing Director of Alphafour Infrastructure Pvt Ltd, Mr Parthiban A.P. has led the development of over 2.5 million square feet of infrastructure in Chennai. His exceptional project management skills and strategic vision have ensured the successful completion of large-scale projects, significantly enhancing the region’s infrastructure landscape.',
  },
  {
    title: 'Director, Enexio Power Cooling Solutions India Private Limited',
    text: 'ENEXIO Power Cooling Solutions India Pvt Ltd is steered by Mr. Parthiban A.P., a seasoned expert in the power cooling industry. As Director, Mr. Parthiban A.P. is dedicated to driving innovation, upholding operational excellence, and delivering superior solutions to meet the changing demands of clients. With a strong focus on customer satisfaction, he oversees both the strategic direction and daily operations of the company, ensuring that ENEXIO remains at the forefront of the cooling solutions market.',
  },
  {
    title: 'Director, BGR NEO Limited',
    text: 'Mr Parthiban A.P. also serves as a Director at BGR NEO Limited, a company specializing in robotics and automation solutions for the FMCG sector worldwide. His role involves guiding the strategic direction and operational excellence of BGR NEO Limited, contributing to its global expansion and innovation in the field of robotics.',
  },
  {
    title: 'Director, Swadhika Foods LLP',
    text: 'Swadhika Foods LLP is steered by Mr. Parthiban A.P., a visionary Director dedicated to preserving the natural taste and health benefits of food. With decades of experience, Mr. Parthiban A.P. emphasizes innovation, quality, and freshness, ensuring that all products are free from preservatives and synthetic colors. His mission is to establish a global benchmark in product excellence and build trust-based partnerships with clients.',
  },
  {
    title: 'Finance Director, Nanoax',
    text: 'In his current role as Finance Director at Nanoax, Mr. Parthiban A.P. oversees financial strategies and operations for the company. Nanoax specializes in low-code/no-code technology solutions catering to the fintech sector globally. His financial acumen and leadership have been instrumental in driving Nanoax’s growth and establishing it as a global fintech leader.',
  },
  {
    title: 'IoT Platform Expertise with STROBS USA',
    text: 'Mr Parthiban A.P. has deep expertise in the Internet of Things (IoT), working with STROBS USA to introduce niche IoT products across various sectors, including life sciences, hospitality, and education. His innovative solutions have been implemented in Texas, USA, China, India, and Sri Lanka, significantly improving operational efficiencies and opening new business opportunities across these platforms.',
  },
  {
    title: 'Entrepreneurial Ventures',
    text: 'A dedicated entrepreneur, Mr. Parthiban A.P. has served as a business analyst for numerous startups. His strategic insights and comprehensive business analysis have helped many emerging businesses overcome challenges and achieve sustainable growth. His commitment to innovation and entrepreneurship has made him a sought-after advisor in the startup community.',
  },
];

export const PROFILE_NOTES = [
  {
    icon: GraduationCap,
    title: 'Educational Background',
    text: 'Mr Parthiban A.P. holds a postgraduate degree in Finance and Management, which has provided him with a strong foundation to excel in various business environments and leadership roles.',
  },
  {
    icon: Sparkles,
    title: 'Personal Attributes',
    text: 'Mr Parthiban A.P. is recognized for his entrepreneurial mindset and strategic thinking. His dedication to innovation and excellence has made him a respected figure in the infrastructure, technology, fintech, and robotics sectors.',
  },
];

export const EXPERTISE = [
  { icon: Building2, title: 'Infrastructure Management', text: 'Proven track record in managing and delivering large-scale infrastructure projects, including the development of over 2.5 million square feet in Chennai.' },
  { icon: Wifi, title: 'IoT Integration', text: 'Expertise in implementing IoT-based niche products across diverse sectors such as life sciences, hospitality, and education in multiple countries.' },
  { icon: Rocket, title: 'Startup Consultancy', text: 'Skilled in providing strategic business analysis and support to startups, fostering their growth and sustainability.' },
  { icon: Briefcase, title: 'Financial Leadership', text: 'Experienced in formulating and executing financial strategies as the Finance Director at Nanoax, a global fintech innovator.' },
  { icon: Bot, title: 'Robotics & Automation', text: 'Strategic leadership in robotics and automation solutions for the FMCG sector as a Director at BGR NEO Limited.' },
  { icon: Lightbulb, title: 'Innovation Strategy', text: 'Cross-sector innovation and strategic business analysis with a focus on emerging technologies and market opportunities.' },
];

export const DIRECTORS_PAGE = {
  eyebrow: 'Leadership',
  title: ['The people', 'behind the build.'],
  intro: 'Meet the visionary leaders driving innovation and excellence.',
  image: '/assets/directors/hero-bg.webp',
  card: { src: '/assets/directors/hero-card.webp', width: 740, height: 463, alt: 'A director’s office with a sculpted desk and city views' },
};

export const STORY_STAT = { value: 2.5, decimals: 1, suffix: 'M+', label: 'Sq ft developed in Chennai' };
export const STORY_ASIDE_IMAGE = {
  src: '/assets/about/aerial-dusk.webp',
  width: 1800,
  height: 1013,
  alt: 'AV Ramana Towers seen from above at dusk, artist impression',
  caption: 'AV Ramana Towers · T. Nagar',
};

export const LANDOWNERS = {
  label: 'For landowners',
  title: 'Partner with Alphafour.',
  intro:
    'Own land in or around Chennai? We develop it with you through a joint venture, or buy it outright. Share a few details and our land team will be in touch.',
  options: [
    { title: 'Joint venture', text: 'Keep a share of the finished development in an agreed ratio, while we fund, design, approve and build.' },
    { title: 'Outright sale', text: 'A clear valuation and a straightforward purchase, with transparent paperwork from start to finish.' },
  ],
  image: '/assets/about/landowners.webp',
};

export const CTA_IMAGES = { about: '/assets/pages/cta-about.webp', directors: '/assets/pages/cta-directors.webp', projects: '/assets/pages/cta-projects.webp', contact: '/assets/pages/cta-contact.webp', gallery: '/assets/pages/cta-gallery.webp' };

/** Mr. Parthiban A.P.'s roles as tilt-stack cards (Directors page). Text = EXPERIENCES; images: AV Ramana Towers + Unsplash. */
const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1800&q=78`;
const ROLE_META = [
  { kicker: 'Managing Director', image: '/assets/pages/role-md.webp', alt: 'A construction site at dusk', tags: ['Infrastructure', '2.5M+ sq ft', 'Chennai'] },
  { kicker: 'Director', image: U('1473341304170-971dccb5ac1e'), alt: 'Power transmission lines at dusk', tags: ['Power cooling', 'Operations', 'Strategy'] },
  { kicker: 'Director', image: U('1485827404703-89b55fcc595e'), alt: 'A humanoid robot', tags: ['Robotics', 'Automation', 'FMCG'] },
  { kicker: 'Director', image: U('1542838132-92c53300491e'), alt: 'Fresh produce at a market', tags: ['Food', 'No preservatives', 'Quality'] },
  { kicker: 'Finance Director', image: U('1460925895917-afdab827c52f'), alt: 'Financial analytics on a laptop', tags: ['Fintech', 'Low-code', 'Finance'] },
  { kicker: 'IoT expertise', image: U('1518770660439-4636190af475'), alt: 'Close-up of a circuit board', tags: ['IoT', 'USA · China · India · Sri Lanka'] },
  { kicker: 'Entrepreneur', image: U('1522071820081-009f0129c71c'), alt: 'A startup team working together', tags: ['Startups', 'Business analysis', 'Advisory'] },
];
export const ROLE_CARDS = EXPERIENCES.map((e, i) => {
  const at = e.title.indexOf(', ');
  return { ...ROLE_META[i], title: at > 0 ? e.title.slice(at + 2) : e.title, description: e.text };
});
