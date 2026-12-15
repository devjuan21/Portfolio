import { useCallback, useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { ArrowUpRight, Check, Copy, Loader2, MapPin, Send } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { SocialIcon } from './SocialIcon';
import { Toast } from './Toast';
import { SplitHeading } from './reactbits/SplitHeading';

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
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.name = 'Enter your full name (at least 2 characters).';
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address (for example, name@domain.com).';
  }
  if (subject.length < 3) {
    errors.subject = 'Add a short subject (at least 3 characters).';
  }
  if (message.length < 10) {
    errors.message = 'Write a message of at least 10 characters so I know how to help.';
  }

  return errors;
}

export function Contact({ contact, personal, socials }) {
  const { ref, isVisible } = useScrollReveal();
  const [values, setValues] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [buttonState, setButtonState] = useState('idle'); // 'idle' | 'sending' | 'success'
  const [toast, setToast] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const isSubmittingRef = useRef(false);
  const buttonResetTimerRef = useRef(null);
  const fieldRefs = {
    name: useRef(null),
    email: useRef(null),
    subject: useRef(null),
    message: useRef(null),
  };

  useEffect(() => {
    return () => {
      if (buttonResetTimerRef.current) {
        window.clearTimeout(buttonResetTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback((type, message) => {
    setToast({
      id: Date.now(),
      type,
      message,
    });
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
      if (buttonResetTimerRef.current) {
        window.clearTimeout(buttonResetTimerRef.current);
        buttonResetTimerRef.current = null;
      }
      setButtonState('idle');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Prevent duplicate submissions while a request is in flight
    if (isSubmittingRef.current || buttonState === 'sending') {
      return;
    }

    // Silent honeypot spam check
    if (values.companyWebsite.trim() !== '') {
      return;
    }

    const nextErrors = validateForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstErrorField = ['name', 'email', 'subject', 'message'].find(
        (key) => nextErrors[key]
      );
      if (firstErrorField && fieldRefs[firstErrorField].current) {
        fieldRefs[firstErrorField].current.focus();
      }
      return;
    }

    const { serviceId, templateId, publicKey, isConfigured } = getEmailJsConfig();
    if (!isConfigured) {
      showToast('error', "Couldn't send your message. Please try again.");
      return;
    }

    if (buttonResetTimerRef.current) {
      window.clearTimeout(buttonResetTimerRef.current);
      buttonResetTimerRef.current = null;
    }

    isSubmittingRef.current = true;
    setErrors({});
    setButtonState('sending');

    const trimmed = {
      name: values.name.trim(),
      email: values.email.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };

    const templateParams = {
      from_name: trimmed.name,
      from_email: trimmed.email,
      reply_to: trimmed.email,
      subject: trimmed.subject,
      message: trimmed.message,
    };

    try {
      const response = await emailjs.send(
        serviceId,
        templateId,
        templateParams,
        { publicKey }
      );

      if (!response || response.status !== 200) {
        throw new Error('Unexpected EmailJS response');
      }

      setValues(INITIAL_FORM);
      setButtonState('success');
      showToast('success', 'Message sent successfully.');

      buttonResetTimerRef.current = window.setTimeout(() => {
        setButtonState('idle');
        buttonResetTimerRef.current = null;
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
    <section id="contact" className="section" aria-labelledby="contact-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="contact-editorial-grid">
          <div className="contact-info-col">
            <SplitHeading id="contact-heading" text={contact.heading} />
            <p className="section-description contact-lead-desc reveal-stagger" style={{ '--stagger-index': 0 }}>
              {contact.description}
            </p>

            <div className="contact-list" aria-label="Direct contact channels">
              {socials.map((social) => {
                const isEmail = social.id === 'email';
                return (
                  <div key={social.id} className="contact-list-row">
                    <div className="contact-list-meta">
                      <span className="contact-list-icon">
                        <SocialIcon id={social.id} size={17} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <p className="contact-channel-label">{social.label}</p>
                        <a
                          href={social.href}
                          target={isEmail ? undefined : '_blank'}
                          rel={isEmail ? undefined : 'noopener noreferrer'}
                          className="contact-channel-value editorial-inline-link"
                        >
                          {social.handle}
                        </a>
                      </div>
                    </div>

                    {isEmail ? (
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={handleCopyEmail}
                        aria-label={copiedEmail ? 'Email address copied' : 'Copy email address'}
                      >
                        {copiedEmail ? (
                          <>
                            <Check size={14} aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="copy-btn"
                        aria-label={`Open ${social.label}`}
                      >
                        <span>Open</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}

              <div className="contact-list-row">
                <div className="contact-list-meta">
                  <span className="contact-list-icon">
                    <MapPin size={17} aria-hidden="true" />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p className="contact-channel-label">Location</p>
                    <p className="contact-channel-value">{personal.location}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="contact-form-col reveal-stagger" style={{ '--stagger-index': 1 }}>
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              {/* Hidden honeypot field for spam protection */}
              <div className="hp-field" aria-hidden="true">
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

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="contact-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    ref={fieldRefs.name}
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Alex Rivera…"
                    value={values.name}
                    onChange={handleChange}
                    disabled={isSending}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className={errors.name ? 'form-input form-input--error' : 'form-input'}
                  />
                  {errors.name ? (
                    <span id="contact-name-error" className="field-error" role="alert">
                      {errors.name}
                    </span>
                  ) : null}
                </div>

                <div className="form-field">
                  <label htmlFor="contact-email" className="form-label">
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
                    placeholder="alex@example.com…"
                    value={values.email}
                    onChange={handleChange}
                    disabled={isSending}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className={errors.email ? 'form-input form-input--error' : 'form-input'}
                  />
                  {errors.email ? (
                    <span id="contact-email-error" className="field-error" role="alert">
                      {errors.email}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="contact-subject" className="form-label">
                  Subject
                </label>
                <input
                  ref={fieldRefs.subject}
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Internship inquiry or project collaboration…"
                  value={values.subject}
                  onChange={handleChange}
                  disabled={isSending}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                  className={errors.subject ? 'form-input form-input--error' : 'form-input'}
                />
                {errors.subject ? (
                  <span id="contact-subject-error" className="field-error" role="alert">
                    {errors.subject}
                  </span>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="contact-message" className="form-label">
                  Message
                </label>
                <textarea
                  ref={fieldRefs.message}
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  placeholder="Share a few details about your project, role, or timeline…"
                  value={values.message}
                  onChange={handleChange}
                  disabled={isSending}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  className={errors.message ? 'form-textarea form-textarea--error' : 'form-textarea'}
                />
                {errors.message ? (
                  <span id="contact-message-error" className="field-error" role="alert">
                    {errors.message}
                  </span>
                ) : null}
              </div>

              <div className="project-actions">
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={isSending}
                  aria-busy={isSending}
                >
                  {isSending ? (
                    <>
                      <Loader2 size={15} className="icon-spin" aria-hidden="true" />
                      <span>Sending…</span>
                    </>
                  ) : isSuccess ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      <span>Message Sent!</span>
                    </>
                  ) : (
                    <>
                      <Send size={15} className="icon-shift-right" aria-hidden="true" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </section>
  );
}
