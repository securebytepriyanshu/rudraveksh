import { useRef, type MouseEvent } from 'react';
import { BrainCircuit, Bug, FileCode2, Globe, KeyRound, ShieldAlert } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ARTWORK_ASSETS, SERVICES_LIST } from '../data/platformData';

const SERVICE_ICONS = [Bug, BrainCircuit, KeyRound, FileCode2, ShieldAlert, Globe];

// Entry direction per card: left, top, right, then left, bottom, right
const FROM = [
  { x: -160, y: 40 },
  { x: 0, y: -100 },
  { x: 160, y: 40 },
  { x: -160, y: -40 },
  { x: 0, y: 120 },
  { x: 160, y: -40 },
];

type Service = (typeof SERVICES_LIST)[number];

function ServiceCard({ service, index }: { service: Service; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
  const from = reduce ? { x: 0, y: 0 } : FROM[index % FROM.length];

  // Card position is tied to scroll, so it also reverses when scrolling back
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'start 0.62'] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 22 });
  const x = useTransform(p, [0, 1], [from.x, 0]);
  const y = useTransform(p, [0, 1], [from.y, 0]);
  const rotate = useTransform(p, [0, 1], [from.x / 20, 0]);
  const scale = useTransform(p, [0, 1], [reduce ? 1 : 0.8, 1]);
  const opacity = useTransform(p, [0, 0.8], [0, 1]);

  // Mouse tilt and glow
  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);
  const tiltX = useSpring(0, { stiffness: 200, damping: 18 });
  const tiltY = useSpring(0, { stiffness: 200, damping: 18 });
  const glow = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, rgba(239,68,68,0.28), transparent 70%)`;

  const move = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
    if (!reduce) {
      tiltX.set((0.5 - (e.clientY - r.top) / r.height) * 12);
      tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 12);
    }
  };
  const leave = () => {
    mx.set(-300);
    my.set(-300);
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <div ref={ref}>
      <motion.div style={{ x, y, rotate, scale, opacity }} className="h-full">
        <motion.div
          onMouseMove={move}
          onMouseLeave={leave}
          whileHover="hover"
          whileTap="hover"
          style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}
          className="relative h-full overflow-hidden rounded-2xl bg-red-950/60 p-px"
        >
          {!reduce && (
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear', delay: index * 0.4 }}
              className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(transparent_0deg,transparent_280deg,#ef4444_345deg,transparent_360deg)]"
            />
          )}
          <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[15px] bg-[#0b0607] px-6 py-9 text-center">
            <motion.div aria-hidden="true" style={{ background: glow }} className="pointer-events-none absolute inset-0" />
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
            {/* Floating icon */}
            <motion.div
              animate={reduce ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: index * 0.25 }}
              className="relative mb-4"
            >
              <motion.div
                variants={{ hover: { rotate: 360, scale: 1.18 } }}
                transition={{ duration: 0.6 }}
                className="flex h-13 w-13 items-center justify-center rounded-full border border-red-500/45 bg-red-600/15 text-red-400 shadow-[0_0_24px_rgba(220,38,38,0.35)]"
              >
                <Icon className="h-5 w-5" />
              </motion.div>
            </motion.div>
            <h3 className="relative font-display text-lg font-bold text-white">{service.title}</h3>
            <p className="relative mt-1.5 text-sm text-stone-400">{service.description}</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function ServicesSection() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const bgY = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['-8%', '8%']);
  const headX = useTransform(p, [0, 0.28], [reduce ? 0 : -120, 0]);
  const headOpacity = useTransform(p, [0, 0.22], [0, 1]);
  const marqueeX = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['5%', '-45%']);
  const beam = useTransform(p, [0.15, 0.75], [0, 1]);

  return (
    <section
      ref={ref}
      id="services"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.cyberWarrior}
          alt=""
          referrerPolicy="no-referrer"
          style={{ y: bgY, scale: 1.2 }}
          className="h-full w-full object-cover object-top opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060405] via-[#060405]/78 to-[#060405]" />
      </div>

      {/* Giant text that slides sideways with scroll */}
      <motion.div
        aria-hidden="true"
        style={{ x: marqueeX }}
        className="pointer-events-none absolute left-0 top-6 z-0 whitespace-nowrap font-display text-7xl font-bold text-red-500/10 lg:text-9xl"
      >
        DETECT · ANALYZE · INVESTIGATE · DEFEND
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8">
        <motion.div style={{ x: headX, opacity: headOpacity }} className="max-w-xl">
          <span className="text-xs font-semibold tracking-[0.2em] text-red-400">CAPABILITY SUITE</span>
          <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            Our <span className="text-red-500">Services</span>
          </h2>
          <p className="mt-2 text-sm text-stone-300 sm:text-base">
            Comprehensive Android Security Solutions
          </p>
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ scaleX: beam }}
          className="mt-6 h-0.5 origin-left bg-gradient-to-r from-red-700 via-red-400 to-transparent shadow-[0_0_12px_rgba(239,68,68,0.8)]"
        />

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES_LIST.map((service, idx) => (
            <ServiceCard key={service.id} service={service} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}