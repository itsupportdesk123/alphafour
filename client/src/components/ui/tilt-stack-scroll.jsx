import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsap';

/**
 * Tilt Stack Scroll (21st.dev), ported to JSX and restyled in the house navy + gold.
 * A sticky stage: as you scroll, each card slides up tilted, lands flat, then tips back and
 * shrinks as the next lands on it. Reduced motion: cards simply fade in place.
 *
 * cards: [{ title, kicker, description, image, alt, tags[], href, cta }]
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const pad2 = (n) => (n < 10 ? '0' : '') + n;

function pose(p, i, reduced) {
  const enter = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
  const depth = clamp(p - i, 0, 3);
  if (reduced) return { y: 0, scale: 1, rx: 0, rz: 0, shade: Math.min(depth, 1) * 0.5, opacity: enter >= 1 ? 1 : enter };
  const e = easeOut(enter);
  return {
    y: (1 - e) * 130 - depth * 3.2,
    scale: (1 - depth * 0.07) * (0.9 + 0.1 * e),
    rx: (1 - e) * 22 - depth * 9,
    rz: (1 - e) * (i % 2 ? 4 : -4),
    shade: Math.min(depth, 2) * 0.34,
    opacity: depth > 2.6 ? clamp((3 - depth) / 0.4, 0, 1) : 1,
  };
}

const toTransform = (q) =>
  `translate3d(0,${q.y.toFixed(3)}%,0) perspective(1400px) rotateX(${q.rx.toFixed(3)}deg) rotateZ(${q.rz.toFixed(3)}deg) scale(${q.scale.toFixed(4)})`;

const SERIF = '"Cormorant Garamond",Georgia,serif';
const SANS = '"Manrope Variable",Manrope,system-ui,sans-serif';
const GOLD = '#C9A24B';
const FOIL = 'linear-gradient(135deg,#B8892F 0%,#F3DFA2 50%,#B8892F 100%)';

const CSS = `
.tss-track{position:relative;width:100%;background:#060C1C}
.tss-stage{position:sticky;top:0;display:flex;flex-direction:column;overflow:hidden;color:#F7F2E8;box-sizing:border-box;padding:calc(var(--header-h,80px) + 24px) 20px clamp(24px,4vh,44px);
  background:radial-gradient(60% 50% at 85% 10%,rgb(201 162 75/.12),transparent 70%),radial-gradient(50% 60% at 0% 100%,rgb(22 41 90/.55),transparent 70%),#060C1C}
.tss-head{position:relative;z-index:5;width:100%;max-width:1120px;margin:0 auto;display:flex;align-items:flex-end;justify-content:space-between;gap:20px}
.tss-eyebrow{display:flex;align-items:center;gap:14px;font:600 11px/1 ${SANS};letter-spacing:.32em;text-transform:uppercase;color:${GOLD};margin:0 0 16px}
.tss-eyebrow::before{content:'';width:44px;height:1px;background:${FOIL}}
.tss-h{font:300 clamp(34px,4.8vw,64px)/1 ${SERIF};letter-spacing:-.01em;margin:0;max-width:18ch}
.tss-h em{font-style:italic;background:${FOIL};-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.1em}
.tss-count{flex:none;font:500 12px/1 ${SANS};letter-spacing:.12em;color:rgb(247 242 232/.5);display:flex;align-items:center;gap:12px;font-variant-numeric:lining-nums tabular-nums}
.tss-count b{font:400 26px/1 ${SERIF};color:${GOLD};letter-spacing:0;font-variant-numeric:lining-nums}
.tss-rail{width:96px;height:1px;background:rgb(255 255 255/.15);overflow:hidden}
.tss-rail i{display:block;height:100%;width:100%;background:${FOIL};transform-origin:0 50%;transform:scaleX(0)}
.tss-deck{position:relative;flex:1;width:100%;max-width:1120px;margin:clamp(20px,4vh,44px) auto 0;min-height:0}
.tss-card{position:absolute;inset:0;border-radius:4px;overflow:hidden;transform-origin:50% 0;will-change:transform;backface-visibility:hidden;background:#0B1630;color:#F7F2E8;
  box-shadow:0 0 0 1px rgb(201 162 75/.45),0 60px 110px -40px rgba(0,0,0,.9),0 18px 40px -20px rgba(0,0,0,.6)}
.tss-card>img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;transform:scale(1.06)}
.tss-card::before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgb(6 12 28/.92) 0%,rgb(6 12 28/.7) 40%,rgb(6 12 28/.15) 75%),linear-gradient(0deg,rgb(6 12 28/.75),rgb(6 12 28/0) 50%)}
.tss-corner{position:absolute;z-index:3;width:20px;height:20px;border-color:rgb(201 162 75/.6);border-style:solid;border-width:0}
.tss-shade{position:absolute;inset:0;z-index:4;background:#03060f;opacity:0;pointer-events:none}
.tss-body{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(26px,3.6vw,52px)}
.tss-top{display:flex;justify-content:flex-start;align-items:flex-start;gap:16px}
.tss-num{font:300 clamp(64px,9vw,128px)/.8 ${SERIF};color:transparent;-webkit-text-stroke:1px rgb(201 162 75/.7);font-variant-numeric:lining-nums}
.tss-kick{font:600 10.5px/1 ${SANS};letter-spacing:.26em;text-transform:uppercase;color:${GOLD};padding:10px 14px;border-radius:999px;background:rgb(6 12 28/.45);border:1px solid rgb(201 162 75/.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);white-space:nowrap}
.tss-copy{max-width:540px}
.tss-title{font:300 clamp(32px,4.2vw,58px)/1.02 ${SERIF};margin:0}
.tss-rule{display:block;width:72px;height:1px;background:${FOIL};margin:22px 0}
.tss-desc{font:300 clamp(14px,1.2vw,16.5px)/1.8 ${SANS};color:rgb(247 242 232/.78);margin:0 0 22px}
.tss-tags{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.tss-tags li{display:flex;align-items:center;gap:8px;font:500 12px/1 ${SANS};letter-spacing:.04em;padding:9px 13px;border-radius:999px;background:rgb(6 12 28/.4);border:1px solid rgb(255 255 255/.14)}
.tss-tags li::before{content:'';width:5px;height:5px;transform:rotate(45deg);background:${GOLD}}
@media (max-width:640px){
  .tss-head{flex-direction:column;align-items:flex-start;gap:14px}
  .tss-card::before{background:linear-gradient(0deg,rgb(6 12 28/.95) 0%,rgb(6 12 28/.75) 55%,rgb(6 12 28/.2) 100%)}
  .tss-desc{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
  .tss-kick{white-space:normal;text-align:right}
}`;

const CORNERS = [
  { top: 14, left: 14, borderTopWidth: 1, borderLeftWidth: 1 },
  { top: 14, right: 14, borderTopWidth: 1, borderRightWidth: 1 },
  { bottom: 14, left: 14, borderBottomWidth: 1, borderLeftWidth: 1 },
  { bottom: 14, right: 14, borderBottomWidth: 1, borderRightWidth: 1 },
];

export default function TiltStackScroll({ cards, eyebrow, heading, headingEm, ariaLabel = 'Professional experience', height = '100svh', className = '' }) {
  const track = useRef(null);
  const els = useRef([]);
  const shades = useRef([]);
  const count = useRef(null);
  const rail = useRef(null);
  const n = cards.length;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let last = -1;
    let p = 0;

    const paint = () => {
      for (let i = 0; i < n; i++) {
        const el = els.current[i];
        if (!el) continue;
        const q = pose(p, i, reduced);
        el.style.transform = toTransform(q);
        el.style.opacity = String(q.opacity);
        const sh = shades.current[i];
        if (sh) sh.style.opacity = String(q.shade);
      }
      const idx = Math.round(p);
      if (idx !== last && count.current) {
        last = idx;
        count.current.textContent = pad2(idx + 1);
      }
      if (rail.current) rail.current.style.transform = `scaleX(${(n > 1 ? p / (n - 1) : 1).toFixed(4)})`;
    };

    const trigger = ScrollTrigger.create({
      trigger: track.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        p = self.progress * Math.max(n - 1, 0);
        paint();
      },
    });
    paint();

    const onChange = () => {
      reduced = mq.matches;
      paint();
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      trigger.kill();
    };
  }, [n]);

  return (
    <div ref={track} data-tone="dark" className={`tss-track ${className}`} style={{ height: `calc(${height} * ${Math.max(n, 1)})` }}>
      <style>{CSS}</style>
      <section className="tss-stage" style={{ height }} aria-roledescription="carousel" aria-label={heading ? `${heading} ${headingEm ?? ''}` : ariaLabel}>
        {(heading || eyebrow) && (
        <header className="tss-head">
          <div>
            {eyebrow && <p className="tss-eyebrow">{eyebrow}</p>}
            <h2 className="tss-h">
              {heading} {headingEm && <em>{headingEm}</em>}
            </h2>
          </div>
          <div className="tss-count" aria-hidden="true">
            <b ref={count}>01</b> / {pad2(n)}
            <span className="tss-rail">
              <i ref={rail} />
            </span>
          </div>
        </header>
        )}
        <div className="tss-deck">
          {cards.map((c, i) => (
            <article
              key={c.title + i}
              className="tss-card"
              ref={(el) => {
                els.current[i] = el;
              }}
              style={{ zIndex: i + 1 }}
              aria-roledescription="slide"
              aria-label={`${pad2(i + 1)} of ${pad2(n)}: ${c.title}`}
            >
              <img src={c.image} alt={c.alt ?? ''} draggable={false} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
              {CORNERS.map((s, k) => (
                <span key={k} aria-hidden className="tss-corner" style={s} />
              ))}
              <div className="tss-body">
                <div className="tss-top">
                  {c.kicker && <span className="tss-kick">{c.kicker}</span>}
                </div>
                <div className="tss-copy">
                  <h3 className="tss-title">{c.title}</h3>
                  <span aria-hidden className="tss-rule" />
                  <p className="tss-desc">{c.description}</p>
                  {c.tags?.length > 0 && (
                    <ul className="tss-tags">
                      {c.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div
                className="tss-shade"
                ref={(el) => {
                  shades.current[i] = el;
                }}
              />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
