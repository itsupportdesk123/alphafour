/**
 * AlphaFour company intro film, played full-screen when a visitor enters the site.
 *
 * The files are web encodes of public/assets/AlphaFourIntroVideo.mp4 (H.264, index at the front so
 * playback starts at once, silent audio track removed). The poster is the film's exact first frame,
 * so the splash in index.html, the poster and the first video frame are pixel-identical.
 * index.html also references the poster paths; keep them in sync if you rename one.
 * The portrait (phone) film and its poster come from `npm run intro:portrait`.
 */
export const INTRO = {
  sources: {
    /** Desktops and tablets. */
    large: '/videos/alphafour-intro-1080.mp4',
    /** Phones on their side and slow connections. */
    small: '/videos/alphafour-intro-720.mp4',
    /** Phones held upright (and other tall screens): fills the screen with no black bars. */
    portrait: '/videos/alphafour-intro-portrait.mp4?v=4637a921',
  },
  poster: '/videos/alphafour-intro-poster.webp',
  posterPortrait: '/videos/alphafour-intro-poster-portrait.webp?v=4637a921',
  title: 'Alphafour Infrastructure Pvt Ltd introduction',
  /** Pause on the closing logo before fading into the site. */
  holdLastFrameMs: 350,
  /** Enter the site anyway if the film hasn't started by then (very slow network). */
  startTimeoutMs: 8000,
};

/** Tall screens get the portrait film. Same query as the portrait splash rule in index.html. */
export const PORTRAIT_QUERY = '(max-aspect-ratio: 4/5)';

/**
 * Which film to play: the portrait cut on tall screens; otherwise the smaller file for phones on their
 * side and connections reported as 3G or slower, the full one for everything else.
 */
export function pickIntroSource() {
  if (window.matchMedia(PORTRAIT_QUERY).matches) {
    return { src: INTRO.sources.portrait, poster: INTRO.posterPortrait, shape: 'portrait' };
  }
  const smallScreen = window.matchMedia('(max-width: 767px), (max-height: 500px)').matches;
  const slow = ['slow-2g', '2g', '3g'].includes(navigator.connection?.effectiveType);
  return { src: smallScreen || slow ? INTRO.sources.small : INTRO.sources.large, poster: INTRO.poster, shape: 'landscape' };
}
