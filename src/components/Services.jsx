import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

export function Services({ services }) {
  const [openId, setOpenId] = useState(services.items[0]?.id || null);

  return (
    <section id="services" className="echo-services" aria-labelledby="services-heading">
      <div className="echo-container">
        <div className="echo-section-head">
          <div>
            <p className="echo-eyebrow">{services.eyebrow}</p>
            <motion.h2
              id="services-heading"
              className="echo-section-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: EASE }}
            >
              {services.heading}
            </motion.h2>
          </div>
        </div>

        <div className="echo-services-list">
          {services.items.map((service) => {
            const isOpen = openId === service.id;
            return (
              <div key={service.id} className="echo-service-item">
                <button
                  type="button"
                  className="echo-service-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`service-panel-${service.id}`}
                  onClick={() => setOpenId((prev) => (prev === service.id ? null : service.id))}
                >
                  <span className="echo-service-num">{service.number}</span>
                  <span className="echo-service-title">{service.title}</span>
                  <span className="echo-service-icon" aria-hidden="true">
                    {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={`service-panel-${service.id}`}
                      className="echo-service-panel"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.36, ease: EASE }}
                    >
                      <div className="echo-service-panel-inner">
                        <p className="echo-service-summary">{service.summary}</p>
                        <div className="echo-service-tags">
                          {service.details.map((tag) => (
                            <span key={tag}>/ {tag}</span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
