import { useRef, type MouseEvent } from 'react';
import { ArrowRight, Compass, Eye, ShieldCheck } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ABOUT_VALUES, ARTWORK_ASSETS } from '../data/platformData';
import {
  MOTION_EASE,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

const VALUE_ICONS = [Compass, Eye, ShieldCheck];

// Fixed positions so the embers don't jump around on every re-render
const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  size: 2 + (i % 3),
  duration: 7 + (i % 5) * 1.6,
  delay: (i % 7) * 0.9,
}));

const INTRO =
  'RUDRAVEKSH is an advanced Android malware analysis platform inspired by the divine wisdom of Lord Shiva, built to detect, analyze and investigate malicious applications with unmatched precision.';

function Word({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

// Words light up one by one as the user scrolls
function ScrollText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.9', 'start 0.45'] });
  const words = text.split(' ');

  return (
    <p ref={ref} className="mt-5 text-sm leading-relaxed text-stone-300 sm:text-[15px]">
      {reduce
        ? text
        : words.map((word, i) => (
            <Word
              key={i}
              word={word}
              progress={scrollYProgress}
              range={[i / words.length, (i + 1) / words.length]}
            />
          ))}
    </p>
  );
}

// Grid cards enter from left, bottom and right
const FROM = [
  { x: -180, y: 40 },
  { x: 0, y: 130 },
  { x: 180, y: 40 },
];

function ValueCard({
  title,
  subtitle,
  Icon,
  index,
}: {
  index: number;
  title: string;
  subtitle: string;
  Icon: typeof Compass;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const from = reduce ? { x: 0, y: 0 } : FROM[index % FROM.length];

  // Position is tied to scroll, so it reverses when scrolling back up
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'start 0.7'] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 22 });
  const inX = useTransform(p, [0, 1], [from.x, 0]);
  const inY = useTransform(p, [0, 1], [from.y, 0]);
  const inRotate = useTransform(p, [0, 1], [from.x / 20, 0]);
  const inScale = useTransform(p, [0, 1], [reduce ? 1 : 0.8, 1]);
  const inOpacity = useTransform(p, [0, 0.8], [0, 1]);

  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const tiltX = useSpring(0, { stiffness: 200, damping: 18 });
  const tiltY = useSpring(0, { stiffness: 200, damping: 18 });
  const glow = useMotionTemplate`radial-gradient(240px circle at ${x}px ${y}px, rgba(239,68,68,0.3), transparent 70%)`;

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    x.set(px);
    y.set(py);
    if (!reduce) {
      tiltX.set((0.5 - py / r.height) * 14);
      tiltY.set((px / r.width - 0.5) * 14);
    }
  };

  const handleLeave = () => {
    x.set(-300);
    y.set(-300);
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <div ref={ref}>
      <motion.div
        style={{ x: inX, y: inY, rotate: inRotate, scale: inScale, opacity: inOpacity }}
        className="h-full"
      >
      <motion.div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        whileHover="hover"
        whileTap="hover"
        style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}
        className="relative h-full overflow-hidden rounded-2xl bg-red-950/60 p-px"
      >
        {/* Rotating border light */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(transparent_0deg,transparent_270deg,#ef4444_340deg,transparent_360deg)]"
          />
        )}
        <div className="relative flex h-full flex-col items-center overflow-hidden rounded-[15px] bg-[#0b0607] px-6 py-9 text-center">
          <motion.div
            aria-hidden="true"
            style={{ background: glow }}
            className="pointer-events-none absolute inset-0"
          />
          {/* Scan line on hover */}
          <motion.div
            aria-hidden="true"
            variants={{
              hover: {
                top: ['0%', '100%'],
                opacity: [0, 1, 0],
                transition: { duration: 1.3, repeat: Infinity, ease: 'linear' },
              },
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-red-400 opacity-0 shadow-[0_0_14px_3px_rgba(239,68,68,0.7)]"
          />
          <motion.div
            variants={{ hover: { rotate: 360, scale: 1.2 } }}
            transition={{ duration: 0.6, ease: MOTION_EASE }}
            className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/45 bg-red-600/15 text-red-400 shadow-[0_0_22px_rgba(220,38,38,0.35)]"
          >
            {!reduce && (
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-red-500"
              />
            )}
            <Icon className="h-5 w-5" />
          </motion.div>
          <h3 className="relative font-display text-base font-bold text-white">{title}</h3>
          <p className="relative mt-1 text-xs text-stone-400">{subtitle}</p>
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            variants={{ hover: { scaleX: 1 } }}
            className="absolute inset-x-8 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent"
          />
        </div>
      </motion.div>
      </motion.div>
    </div>
  );
}

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  // Parallax: artwork moves slower than the content and zooms slightly
  const bgY = useTransform(smooth, [0, 1], reduce ? ['0%', '0%'] : ['-8%', '8%']);
  const bgScale = useTransform(smooth, [0, 0.5, 1], reduce ? [1, 1, 1] : [1.22, 1.16, 1.2]);
  const lineScale = useTransform(smooth, [0.1, 0.7], [0, 1]);
  const ringRotate = useTransform(smooth, [0, 1], reduce ? [0, 0] : [0, 180]);

  const textX = useTransform(smooth, [0, 0.3], [reduce ? 0 : -140, 0]);
  const textOpacity = useTransform(smooth, [0, 0.22], [0, 1]);
  const marqueeX = useTransform(smooth, [0, 1], reduce ? ['0%', '0%'] : ['-45%', '5%']);

  const scrollToServices = () => {
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="about"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      {/* Parallax Shiva artwork */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.heroShiva}
          alt=""
          referrerPolicy="no-referrer"
          style={{ y: bgY, scale: bgScale }}
          className="h-full w-full object-cover object-right opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/84 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/55" />
      </div>

      {/* Giant text that slides sideways with scroll */}
      <motion.div
        aria-hidden="true"
        style={{ x: marqueeX }}
        className="pointer-events-none absolute left-0 top-4 z-0 whitespace-nowrap font-display text-7xl font-bold text-red-500/10 lg:text-9xl"
      >
        RUDRAVEKSH · SHIELD · PROTECT · SECURE
      </motion.div>

      {/* Scroll-rotating energy rings */}
      <motion.div
        aria-hidden="true"
        style={{ rotate: ringRotate }}
        className="pointer-events-none absolute -right-40 top-10 z-0 hidden h-[520px] w-[520px] rounded-full border border-dashed border-red-500/30 lg:block"
      >
        <div className="absolute inset-12 rounded-full border border-red-500/20 border-t-red-500/70" />
        <div className="absolute inset-28 rounded-full border border-dotted border-red-400/40" />
      </motion.div>

      {/* Rising embers */}
      {!reduce &&
        EMBERS.map((e, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 z-0 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]"
            style={{ left: e.left, width: e.size, height: e.size }}
            animate={{ y: [0, -420], x: [0, i % 2 ? 24 : -24], opacity: [0, 0.8, 0] }}
            transition={{ duration: e.duration, delay: e.delay, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8">
        <motion.div
          style={{ x: textX, opacity: textOpacity }}
          className="relative max-w-xl pl-5"
        >
          {/* Scroll progress line */}
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-red-950/60">
            <motion.div
              style={{ scaleY: lineScale }}
              className="h-full w-full origin-top bg-gradient-to-b from-red-400 to-red-700 shadow-[0_0_10px_rgba(239,68,68,0.8)]"
            />
          </div>

          <div className="mb-3 flex items-center gap-3">
            <span className="text-xs font-semibold tracking-[0.2em] text-red-400">
              DIVINE CYBER DEFENSE
            </span>
            <motion.span
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.7, delay: 0.15, ease: MOTION_EASE }}
              className="h-px w-20 origin-left bg-gradient-to-r from-red-500/75 to-transparent"
            />
          </div>

          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            About{' '}
            <motion.span
              className="inline-block text-red-500"
              animate={
                reduce
                  ? undefined
                  : {
                      textShadow: [
                        '0 0 0px rgba(239,68,68,0)',
                        '0 0 22px rgba(239,68,68,0.85)',
                        '0 0 0px rgba(239,68,68,0)',
                      ],
                    }
              }
              transition={{ duration: 3, repeat: Infinity }}
            >
              RUDRAVEKSH
            </motion.span>
          </h2>
          <p className="mt-2.5 text-base font-medium text-stone-200 sm:text-lg">
            More Than a Scanner — A Shield for Your Digital World
          </p>

          <ScrollText text={INTRO} />
          <ScrollText text="Our mission is to provide a powerful, intelligent and user-friendly security solution for individuals, developers and organizations." />

          <div className="mt-7">
            <motion.button
              type="button"
              initial="rest"
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              variants={{ rest: { y: 0, scale: 1 }, hover: { y: -2, scale: 1.03 } }}
              onClick={scrollToServices}
              className="relative inline-flex shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-r from-red-700 to-red-500 px-6 py-3 text-xs font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)]"
            >
              {/* Light sweep on hover */}
              <motion.span
                aria-hidden="true"
                variants={{ rest: { x: '-150%' }, hover: { x: '250%' } }}
                transition={{ duration: 0.7 }}
                className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-white/25 blur-sm"
              />
              <span className="relative">Know More</span>
              <motion.span
                variants={{ rest: { x: 0 }, hover: { x: 5 } }}
                className="relative flex"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.span>
            </motion.button>
          </div>
        </motion.div>

        {/* Mission / Vision / Values */}
        <div
          className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          {ABOUT_VALUES.map((item, idx) => (
            <ValueCard
              key={item.id}
              index={idx}
              title={item.title}
              subtitle={item.subtitle}
              Icon={VALUE_ICONS[idx]}
            />
          ))}
        </div>
      </div>
    </section>
  );
}