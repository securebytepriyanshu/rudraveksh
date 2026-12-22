import { useRef } from 'react';
import { BrainCircuit, Bug, FileCode2, Globe, KeyRound, ShieldAlert } from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ARTWORK_ASSETS, SERVICES_LIST } from '../data/platformData';

const SERVICE_ICONS = [Bug, BrainCircuit, KeyRound, FileCode2, ShieldAlert, Globe];

type Service = (typeof SERVICES_LIST)[number];

function ServiceCard({
  service,
  index,
  progress,
}: {
  service: Service;
  index: number;
  progress: MotionValue<number>;
}) {
  const reduce = useReducedMotion();
  const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];

  // Each card gets its own slice of the scroll; all are open by about 85%
  const start = 0.03 + index * 0.14;
  const range = [start, start + 0.12];
  const opacity = useTransform(progress, range, [0, 1]);
  const y = useTransform(progress, range, [80, 0]);
  const scale = useTransform(progress, range, [0.85, 1]);
  const clipPath = useTransform(progress, range, ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)']);

  return (
    <motion.div
      style={reduce ? undefined : { opacity, y, scale, clipPath }}
      className="relative overflow-hidden rounded-2xl bg-red-950/60 p-px"
    >
      {!reduce && (
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear', delay: index * 0.4 }}
          className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(transparent_0deg,transparent_280deg,#ef4444_345deg,transparent_360deg)]"
        />
      )}
      <div className="relative flex h-full flex-col items-center justify-center rounded-[15px] bg-[#0b0607] px-3 py-3 text-center sm:px-6 sm:py-7">
        <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-red-500/45 bg-red-600/15 text-red-400 shadow-[0_0_24px_rgba(220,38,38,0.35)] sm:mb-4 sm:h-13 sm:w-13">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="font-display text-sm font-bold text-white sm:text-lg">{service.title}</h3>
        <p className="mt-1 text-[11px] leading-snug text-stone-400 sm:mt-1.5 sm:text-sm">{service.description}</p>
      </div>
    </motion.div>
  );
}

export default function ServicesSection() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  // 0 when the section reaches the top, 1 when it is about to leave
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  const bgY = useTransform(progress, [0, 1], reduce ? ['0%', '0%'] : ['-6%', '6%']);
  const marqueeX = useTransform(progress, [0, 1], reduce ? ['0%', '0%'] : ['5%', '-45%']);

  return (
    // No overflow-hidden here, otherwise the sticky screen will not stick
    <section
      ref={ref}
      id="services"
      className={`section-divider relative bg-[#060405] ${reduce ? 'py-20' : 'h-[380vh]'}`}
    >
      <div
        className={
          reduce ? 'relative overflow-hidden' : 'sticky top-0 flex h-svh flex-col justify-center overflow-hidden'
        }
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <motion.img
            src={ARTWORK_ASSETS.cyberWarrior}
            alt=""
            referrerPolicy="no-referrer"
            style={{ y: bgY, scale: 1.15 }}
            className="h-full w-full object-cover object-top opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#060405] via-[#060405]/78 to-[#060405]" />
        </div>

        <motion.div
          aria-hidden="true"
          style={{ x: marqueeX }}
          className="pointer-events-none absolute left-0 top-6 z-0 whitespace-nowrap font-display text-7xl font-bold text-red-500/10 lg:text-9xl"
        >
          DETECT · ANALYZE · INVESTIGATE · DEFEND
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-[1380px] px-4 sm:px-8">
          <span className="text-xs font-semibold tracking-[0.2em] text-red-400">CAPABILITY SUITE</span>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-4xl">
            Our <span className="text-red-500">Services</span>
          </h2>
          <p className="mt-1 text-sm text-stone-300">Comprehensive Android Security Solutions</p>

          {/* Shows how many cards are left */}
          <motion.div
            aria-hidden="true"
            style={{ scaleX: progress }}
            className="mt-3 h-0.5 origin-left bg-gradient-to-r from-red-700 to-red-400 shadow-[0_0_12px_rgba(239,68,68,0.8)]"
          />

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {SERVICES_LIST.map((service, idx) => (
              <ServiceCard key={service.id} service={service} index={idx} progress={progress} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}