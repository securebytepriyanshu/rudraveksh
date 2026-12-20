import { ArrowRight, CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';
import {
  CARD_RISE_VARIANTS,
  MOTION_EASE,
  ROW_SLIDE_VARIANTS,
  SECTION_HEADER_VARIANTS,
  STAGGER_CONTAINER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

export default function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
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
    <section
      id="contact"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      {/* Background Crimson Temple Horizon Artwork (Watermark-Cleaned) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.05, opacity: 0.7 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1.1, ease: MOTION_EASE }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <img
          src={ARTWORK_ASSETS.crimsonTemple}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/88 to-[#060405]/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/55" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Column: Contact Info Cards */}
          <div className="lg:col-span-5">
            <motion.div
              variants={SECTION_HEADER_VARIANTS}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="text-xs font-semibold tracking-[0.2em] text-red-400">
                  COMMAND SUPPORT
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
                Get in <span className="text-red-500">Touch</span>
              </h2>
              <p className="mt-2.5 text-sm text-stone-300 sm:text-base">
                Have a question or need support? We&apos;re here to help.
              </p>
            </motion.div>

            <motion.div
              variants={STAGGER_CONTAINER_VARIANTS}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="mt-8 space-y-4"
            >
              <motion.div
                variants={ROW_SLIDE_VARIANTS}
                whileHover={{ x: 6 }}
                className="rudra-card flex items-center gap-4 rounded-xl px-5 py-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/45 bg-red-600/15 text-red-400 shrink-0">
                  <Mail className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Email Support</p>
                  <p className="mt-0.5 text-xs text-red-400">support@rudraveksh.in</p>
                </div>
              </motion.div>

              <motion.div
                variants={ROW_SLIDE_VARIANTS}
                whileHover={{ x: 6 }}
                className="rudra-card flex items-center gap-4 rounded-xl px-5 py-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/45 bg-red-600/15 text-red-400 shrink-0">
                  <Send className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Telegram</p>
                  <p className="mt-0.5 text-xs text-stone-300">@RudraVeksh</p>
                </div>
              </motion.div>

              <motion.div
                variants={ROW_SLIDE_VARIANTS}
                whileHover={{ x: 6 }}
                className="rudra-card flex items-center gap-4 rounded-xl px-5 py-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/45 bg-red-600/15 text-red-400 shrink-0">
                  <MapPin className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Our Location</p>
                  <p className="mt-0.5 text-xs text-stone-300">India</p>
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Right Column: Direct Contact Form */}
          <motion.div
            variants={CARD_RISE_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="lg:col-span-7"
          >
            <div className="rudra-card rounded-2xl p-6 sm:p-8">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-10 text-center"
                >
                  <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
                  <h3 className="mt-3 font-display text-xl font-bold text-white">
                    Message Sent
                  </h3>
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
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="contact-name" className="sr-only">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-lg border border-red-900/40 bg-[#13080b] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 transition-colors focus:border-red-500/80 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="sr-only">
                      Your Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your Email"
                      className="w-full rounded-lg border border-red-900/40 bg-[#13080b] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 transition-colors focus:border-red-500/80 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="sr-only">
                      Your Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Your Message"
                      className="w-full rounded-lg border border-red-900/40 bg-[#13080b] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 transition-colors focus:border-red-500/80 focus:outline-none"
                    />
                  </div>
                  {error && <p className="text-xs text-red-400">{error}</p>}
                  <div className="flex justify-center pt-1">
                    <motion.button
                      type="submit"
                      whileHover={{ y: -2, scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-red-700 to-red-500 px-8 py-3 text-xs font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.4)]"
                    >
                      <span>Send Message</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
