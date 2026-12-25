import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export function About({ about, personal }) {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const watermarkX = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const photoY = useTransform(scrollYProgress, [0, 1], ['-3%', '3%']);

  return (
    <section ref={sectionRef} id="about" className="echo-about" aria-labelledby="about-heading">
      <motion.span
        className="echo-about-watermark"
        style={{ x: watermarkX }}
        aria-hidden="true"
      >
        {about.watermark}
      </motion.span>

      <div className="echo-container">
        <motion.p
          className="echo-eyebrow"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: EASE }}
        >
          {about.eyebrow}
        </motion.p>

        <div className="echo-about-grid">
          <motion.figure
            className="echo-about-portrait-col"
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <motion.img
              src={personal.profileImage}
              alt={personal.profileAlt}
              width="1973"
              height="1945"
              style={{ y: photoY }}
              className="echo-about-photo"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
            <figcaption className="echo-about-photo-label">
              {personal.name} — {personal.location}
            </figcaption>
          </motion.figure>

          <div>
            <motion.h2
              id="about-heading"
              className="echo-about-lead"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8, delay: 0.08, ease: EASE }}
            >
              {about.lead}
            </motion.h2>

            <motion.div
              className="echo-about-copy"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.75, delay: 0.16, ease: EASE }}
            >
              {about.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </motion.div>

            <div className="echo-about-details">
              {about.details.map((detail, index) => (
                <motion.div
                  key={detail.label}
                  className="echo-about-detail-row"
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE }}
                >
                  <span className="echo-about-detail-label">{detail.label}</span>
                  <span className="echo-about-detail-value">{detail.value}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
