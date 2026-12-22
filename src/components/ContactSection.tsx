import { ArrowRight, CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, useState, type FormEvent } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';

const INFO = [
  { Icon: Mail, title: 'Email Support', value: 'support@rudraveksh.in', color: 'text-red-400' },
  { Icon: Send, title: 'Telegram', value: '@RudraVeksh', color: 'text-stone-300' },
  { Icon: MapPin, title: 'Our Location', value: 'India', color: 'text-stone-300' },
];

const INPUT =
  'w-full rounded-lg border border-red-900/40 bg-[#13080b] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 transition-shadow focus:border-red-500/80 focus:shadow-[0_0_22px_rgba(220,38,38,0.45)] focus:outline-none';

const FIELD = {
  hidden: { opacity: 0, x: 60 },
  visible: { opacity: 1, x: 0 },
};

export default function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.2'] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 22 });
  const bgY = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['-8%', '4%']);
  const leftX = useTransform(p, [0, 0.85], [reduce ? 0 : -180, 0]);
  const rightX = useTransform(p, [0, 0.85], [reduce ? 0 : 180, 0]);
  const rotateL = useTransform(p, [0, 0.85], [reduce ? 0 : 30, 0]);
  const rotateR = useTransform(p, [0, 0.85], [reduce ? 0 : -30, 0]);
  const opacity = useTransform(p, [0, 0.6], [0, 1]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!name.trim() || !validEmail || !message.trim()) {
      setError('Please enter your name, a valid email address, and your message.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <section ref={ref} id="contact" className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.crimsonTemple}
          alt=""
          referrerPolicy="no-referrer"
          style={{ y: bgY, scale: 1.18 }}
          className="h-full w-full object-cover object-right opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/88 to-[#060405]/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/55" />
      </div>

      {/* Signal waves */}
      {!reduce &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            animate={{ scale: [0.3, 2.4], opacity: [0.6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, delay: i * 1.5, ease: 'easeOut' }}
            className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full border border-red-500/60"
          />
        ))}

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <motion.div style={{ x: leftX, rotateY: rotateL, opacity, transformPerspective: 1000 }} className="lg:col-span-5">
            <span className="text-xs font-semibold tracking-[0.2em] text-red-400">COMMAND SUPPORT</span>
            <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              Get in <span className="text-red-500">Touch</span>
            </h2>
            <p className="mt-2.5 text-sm text-stone-300 sm:text-base">Have a question or need support? We&apos;re here to help.</p>

            <div className="mt-8 space-y-4">
              {INFO.map(({ Icon, title, value, color }, i) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 50, scale: 0.85 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ type: 'spring', stiffness: 120, damping: 13, delay: i * 0.15 }}
                  whileHover="hover"
                  whileTap="hover"
                  variants={{ hover: { x: 10, scale: 1.02 } }}
                  className="rudra-card relative flex items-center gap-4 overflow-hidden rounded-xl px-5 py-4"
                >
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: '-150%' }}
                    variants={{ hover: { x: '350%' } }}
                    transition={{ duration: 0.8 }}
                    className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-red-500/25 blur-sm"
                  />
                  <motion.div
                    variants={{ hover: { rotate: 360 } }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-500/45 bg-red-600/15 text-red-400"
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </motion.div>
                  <div className="relative">
                    <p className="text-xs font-semibold text-white">{title}</p>
                    <p className={`mt-0.5 text-xs ${color}`}>{value}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div style={{ x: rightX, rotateY: rotateR, opacity, transformPerspective: 1000 }} className="lg:col-span-7">
            {/* Form card with rotating border light */}
            <div className="relative overflow-hidden rounded-2xl bg-red-950/60 p-px">
              {!reduce && (
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(transparent_0deg,transparent_280deg,#ef4444_345deg,transparent_360deg)]"
                />
              )}
              <div className="relative rounded-[15px] bg-[#0b0607] p-6 sm:p-8">
                {submitted ? (
                  <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                    <motion.div initial={{ rotate: -180, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring' }}>
                      <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
                    </motion.div>
                    <h3 className="mt-3 font-display text-xl font-bold text-white">Message Sent</h3>
                    <p className="mt-1.5 text-sm text-stone-300">
                      Thank you, {name}. Our security team will reply to {email} shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                      className="mt-5 rounded-full border border-red-500/45 px-5 py-2 text-xs font-semibold text-stone-200 hover:bg-red-600 hover:text-white"
                    >
                      Send Another Message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    onSubmit={handleSubmit}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    transition={{ staggerChildren: 0.15 }}
                    variants={{ hidden: {}, visible: {} }}
                    className="space-y-4"
                  >
                    <motion.div variants={FIELD}>
                      <label htmlFor="contact-name" className="sr-only">Your Name</label>
                      <input id="contact-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className={INPUT} />
                    </motion.div>
                    <motion.div variants={FIELD}>
                      <label htmlFor="contact-email" className="sr-only">Your Email</label>
                      <input id="contact-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your Email" className={INPUT} />
                    </motion.div>
                    <motion.div variants={FIELD}>
                      <label htmlFor="contact-message" className="sr-only">Your Message</label>
                      <textarea id="contact-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Your Message" className={INPUT} />
                    </motion.div>
                    {/* Error shakes */}
                    {error && (
                      <motion.p role="alert" animate={reduce ? undefined : { x: [0, -10, 10, -6, 6, 0] }} className="text-xs text-red-400">
                        {error}
                      </motion.p>
                    )}
                    <motion.div variants={FIELD} className="flex justify-center pt-1">
                      <motion.button
                        type="submit"
                        whileHover={{ y: -3, scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-red-700 to-red-500 px-8 py-3 text-xs font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.4)]"
                      >
                        <span>Send Message</span>
                        <motion.span animate={reduce ? undefined : { x: [0, 5, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </motion.span>
                      </motion.button>
                    </motion.div>
                  </motion.form>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}