import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

export function Hero({ personal, ready }) {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const titleShiftLeft = useTransform(scrollYProgress, [0, 1], ['0%', '-5%']);
  const titleShiftRight = useTransform(scrollYProgress, [0, 1], ['0%', '6%']);
  const portraitY = useTransform(scrollYProgress, [0, 1], ['0%', '10%']);

  return (
    <section
      ref={heroRef}
      id="home"
      data-surface="paper"
      className="echo-hero"
      aria-label="Introduction"
    >
      <div className="echo-container" style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
        <motion.div
          className="echo-hero-top-meta"
          initial={{ opacity: 0, y: 12 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        >
          <div className="echo-hero-meta-block">
            <span>Brand</span>
            <strong>
              {personal.brandMark} / {personal.handle}
            </strong>
          </div>
          <div className="echo-hero-meta-block">
            <span>Role</span>
            <strong>{personal.role}</strong>
          </div>
          <div className="echo-hero-meta-block">
            <span>Based In</span>
            <strong>{personal.location}</strong>
          </div>
        </motion.div>

        <div className="echo-hero-stage">
          <div className="echo-hero-title-wrap">
            <motion.p
              className="echo-hero-kicker"
              initial={{ opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.75, delay: 0.15, ease: EASE }}
            >
              Web Developer &amp; Builder
            </motion.p>

            <h1 className="echo-hero-title">
              <span className="echo-hero-title-line">
                <motion.span
                  style={{ display: 'inline-block', x: titleShiftLeft }}
                  initial={{ y: '105%' }}
                  animate={ready ? { y: '0%' } : { y: '105%' }}
                  transition={{ duration: 0.85, delay: 0.2, ease: EASE }}
                >
                  {personal.firstName}
                </motion.span>
              </span>
              <span className="echo-hero-title-line echo-hero-title-line--offset">
                <motion.span
                  style={{ display: 'inline-block', x: titleShiftRight }}
                  initial={{ y: '105%' }}
                  animate={ready ? { y: '0%' } : { y: '105%' }}
                  transition={{ duration: 0.85, delay: 0.32, ease: EASE }}
                >
                  {personal.lastName}
                </motion.span>
              </span>
            </h1>
          </div>

          <motion.div
            className="echo-hero-portrait-col"
            style={{ y: portraitY }}
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={
              ready
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 22, scale: 0.97 }
            }
            transition={{ duration: 0.85, delay: 0.28, ease: EASE }}
          >
            <div className="echo-hero-portrait-frame">
              <img
                src={personal.profileImage}
                alt={personal.profileAlt}
                width="1973"
                height="1945"
                fetchPriority="high"
                decoding="async"
                draggable={false}
                className="echo-hero-portrait-img"
              />
            </div>
            <div className="echo-hero-portrait-caption">
              <span>{personal.handle}</span>
              <span>PH / 2026</span>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="echo-hero-bottom"
          initial={{ opacity: 0, y: 12 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.7, delay: 0.45, ease: EASE }}
        >
          <div className="echo-hero-actions">
            <a href="#projects" className="echo-btn echo-btn--paper">
              <span>View Work</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a
              href={personal.resumeUrl}
              download={personal.resumeFilename}
              className="echo-btn echo-btn--paper"
              style={{ opacity: 0.72 }}
            >
              <span>Download CV</span>
            </a>
          </div>

          <a href="#about" className="echo-scroll-cue">
            <span>Scroll to explore</span>
            <ArrowDown size={13} aria-hidden="true" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
