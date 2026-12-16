import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import emailjs from '@emailjs/browser';
import { ArrowUpRight, Check, Copy, Loader2, MapPin, Send } from 'lucide-react';
import { SocialIcon } from './SocialIcon';
import { Toast } from './Toast';

const EASE = [0.22, 1, 0.36, 1];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLACEHOLDER_VALUES = new Set([
  'your_service_id',
  'your_template_id',
  'your_public_key',
]);

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
  companyWebsite: '',
};

function isValidEnvValue(value) {
  return Boolean(value) && !PLACEHOLDER_VALUES.has(value.toLowerCase());
}

function getEmailJsConfig() {
  const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim();
  const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim();

  const isConfigured =
    isValidEnvValue(serviceId) &&
    isValidEnvValue(templateId) &&
    isValidEnvValue(publicKey);

  return { serviceId, templateId, publicKey, isConfigured };
}

function validateForm(values) {
  const errors = {};
  if (values.name.trim().length < 2) {
    errors.name = 'Enter your full name (at least 2 characters).';
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address (for example, name@domain.com).';
  }
  if (values.subject.trim().length < 3) {
    errors.subject = 'Add a short subject (at least 3 characters).';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Write a message of at least 10 characters.';
  }
  return errors;
}

export function Contact({ contact, personal, socials }) {
  const [values, setValues] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [buttonState, setButtonState] = useState('idle');
  const [toast, setToast] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const isSubmittingRef = useRef(false);
  const resetTimerRef = useRef(null);
  const fieldRefs = {
    name: useRef(null),
    email: useRef(null),
    subject: useRef(null),
    message: useRef(null),
  };

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);
  const showToast = useCallback((type, message) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (buttonState === 'success') {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setButtonState('idle');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmittingRef.current || buttonState === 'sending') return;
    if (values.companyWebsite.trim() !== '') return;

    const nextErrors = validateForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstError = ['name', 'email', 'subject', 'message'].find((k) => nextErrors[k]);
      fieldRefs[firstError]?.current?.focus?.();
      return;
    }

    const { serviceId, templateId, publicKey, isConfigured } = getEmailJsConfig();
    if (!isConfigured) {
      showToast('error', "Couldn't send your message. Please try again.");
      return;
    }

    isSubmittingRef.current = true;
    setErrors({});
    setButtonState('sending');

    const templateParams = {
      from_name: values.name.trim(),
      from_email: values.email.trim(),
      reply_to: values.email.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };

    try {
      const response = await emailjs.send(serviceId, templateId, templateParams, { publicKey });
      if (!response || response.status !== 200) {
        throw new Error('Unexpected EmailJS response');
      }

      setValues(INITIAL_FORM);
      setButtonState('success');
      showToast('success', 'Message sent successfully.');

      resetTimerRef.current = window.setTimeout(() => {
        setButtonState('idle');
        resetTimerRef.current = null;
      }, 2600);
    } catch {
      setButtonState('idle');
      showToast('error', "Couldn't send your message. Please try again.");
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personal.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const isSending = buttonState === 'sending';
  const isSuccess = buttonState === 'success';

  return (
    <section id="contact" className="echo-contact" aria-labelledby="contact-heading">
      <div className="echo-container">
        <div className="echo-contact-hero">
          <p className="echo-eyebrow">{contact.eyebrow}</p>
          <motion.h2
            id="contact-heading"
            className="echo-contact-display"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.85, ease: EASE }}
          >
            {contact.heading}
          </motion.h2>
          <p className="echo-contact-sub">{contact.description}</p>

          <div className="echo-contact-socials">
            {socials.map((social) => {
              const isEmail = social.id === 'email';
              return (
                <a
                  key={social.id}
                  href={social.href}
                  target={isEmail ? undefined : '_blank'}
                  rel={isEmail ? undefined : 'noopener noreferrer'}
                  className="echo-btn echo-btn--sm"
                >
                  <SocialIcon id={social.id} size={14} />
                  <span>{social.label}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              );
            })}

            <button
              type="button"
              className="echo-btn echo-btn--sm"
              onClick={handleCopyEmail}
              aria-label={copiedEmail ? 'Email address copied' : 'Copy email address'}
            >
              {copiedEmail ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>Copied Email</span>
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </div>

        <motion.div
          className="echo-contact-form-wrap"
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: EASE }}
        >
          <form className="echo-form" onSubmit={handleSubmit} noValidate>
            <div className="echo-hp-field" aria-hidden="true">
              <label htmlFor="contact-company-website">Company Website</label>
              <input
                id="contact-company-website"
                name="companyWebsite"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={values.companyWebsite}
                onChange={handleChange}
              />
            </div>

            <div className="echo-form-row">
              <div className="echo-field">
                <label htmlFor="contact-name" className="echo-label">
                  Full Name
                </label>
                <input
                  ref={fieldRefs.name}
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={values.name}
                  onChange={handleChange}
                  disabled={isSending}
                  aria-invalid={Boolean(errors.name)}
                  className={errors.name ? 'echo-input echo-input--error' : 'echo-input'}
                />
                {errors.name ? (
                  <span className="echo-field-error" role="alert">
                    {errors.name}
                  </span>
                ) : null}
              </div>

              <div className="echo-field">
                <label htmlFor="contact-email" className="echo-label">
                  Email Address
                </label>
                <input
                  ref={fieldRefs.email}
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="alex@example.com"
                  value={values.email}
                  onChange={handleChange}
                  disabled={isSending}
                  aria-invalid={Boolean(errors.email)}
                  className={errors.email ? 'echo-input echo-input--error' : 'echo-input'}
                />
                {errors.email ? (
                  <span className="echo-field-error" role="alert">
                    {errors.email}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="echo-field">
              <label htmlFor="contact-subject" className="echo-label">
                Subject
              </label>
              <input
                ref={fieldRefs.subject}
                id="contact-subject"
                name="subject"
                type="text"
                required
                placeholder="Project inquiry or internship opportunity"
                value={values.subject}
                onChange={handleChange}
                disabled={isSending}
                aria-invalid={Boolean(errors.subject)}
                className={errors.subject ? 'echo-input echo-input--error' : 'echo-input'}
              />
              {errors.subject ? (
                <span className="echo-field-error" role="alert">
                  {errors.subject}
                </span>
              ) : null}
            </div>

            <div className="echo-field">
              <label htmlFor="contact-message" className="echo-label">
                Message
              </label>
              <textarea
                ref={fieldRefs.message}
                id="contact-message"
                name="message"
                rows={4}
                required
                placeholder="Share a few details about your project or message…"
                value={values.message}
                onChange={handleChange}
                disabled={isSending}
                aria-invalid={Boolean(errors.message)}
                className={errors.message ? 'echo-textarea echo-textarea--error' : 'echo-textarea'}
              />
              {errors.message ? (
                <span className="echo-field-error" role="alert">
                  {errors.message}
                </span>
              ) : null}
            </div>

            <div className="echo-form-submit-row">
              <span className="echo-location-note">
                <MapPin size={14} aria-hidden="true" />
                <span>{personal.location}</span>
              </span>

              <button
                type="submit"
                className="echo-btn echo-btn--solid"
                disabled={isSending}
                aria-busy={isSending}
              >
                {isSending ? (
                  <>
                    <Loader2 size={14} className="icon-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : isSuccess ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    <span>Message Sent</span>
                  </>
                ) : (
                  <>
                    <Send size={14} aria-hidden="true" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </section>
  );
}
