import { useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { AlertCircle, ArrowUpRight, Check, Copy, Loader2, MapPin, Send } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { SocialIcon } from './SocialIcon';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLACEHOLDER_VALUES = new Set(['your_service_id', 'your_template_id', 'your_public_key']);

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
  companyWebsite: '',
};

function getEmailJsConfig() {
  const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim();
  const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim();

  const isConfigured =
    Boolean(serviceId && templateId && publicKey) &&
    !PLACEHOLDER_VALUES.has(serviceId) &&
    !PLACEHOLDER_VALUES.has(templateId) &&
    !PLACEHOLDER_VALUES.has(publicKey);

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
  const [status, setStatus] = useState('idle'); // 'idle' | 'sending' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const isSubmittingRef = useRef(false);
  const fieldRefs = {
    name: useRef(null),
    email: useRef(null),
    subject: useRef(null),
    message: useRef(null),
  };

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

    if (status === 'success' || status === 'error') {
      setStatus('idle');
      setErrorMessage('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Prevent duplicate submissions while a request is in flight
    if (isSubmittingRef.current || status === 'sending') {
      return;
    }

    // Silent honeypot spam check
    if (values.companyWebsite.trim() !== '') {
      return;
    }

    const nextErrors = validateForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus('idle');
      setErrorMessage('');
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
      setStatus('error');
      setErrorMessage(
        'Email delivery is not configured yet. Add VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY to your .env file and restart the dev server.'
      );
      return;
    }

    isSubmittingRef.current = true;
    setErrors({});
    setErrorMessage('');
    setStatus('sending');

    const trimmed = {
      name: values.name.trim(),
      email: values.email.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };

    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: trimmed.name,
          from_email: trimmed.email,
          reply_to: trimmed.email,
          subject: trimmed.subject,
          message: trimmed.message,
          to_email: personal.email,
        },
        { publicKey }
      );

      setValues(INITIAL_FORM);
      setStatus('success');
    } catch {
      setStatus('error');
      setErrorMessage(
        `Could not send your message right now. Your details are still here—please try again, or email ${personal.email} directly.`
      );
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

  const isSending = status === 'sending';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <section id="contact" className="section" aria-labelledby="contact-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="contact-heading" className="section-title">
            {contact.heading}
          </h2>
          <p className="section-description">{contact.description}</p>
        </div>

        <div className="contact-grid">
          <div className="contact-channels" aria-label="Direct contact channels">
            {socials.map((social, index) => {
              const isEmail = social.id === 'email';
              return (
                <div
                  key={social.id}
                  className="contact-channel-card reveal-stagger"
                  style={{ '--stagger-index': index }}
                >
                  <div className="contact-channel-main">
                    <div className="contact-channel-icon">
                      <SocialIcon id={social.id} size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p className="contact-channel-label">{social.label}</p>
                      <a
                        href={social.href}
                        target={isEmail ? undefined : '_blank'}
                        rel={isEmail ? undefined : 'noopener noreferrer'}
                        className="contact-channel-value"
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

            <div
              className="contact-channel-card reveal-stagger"
              style={{ '--stagger-index': socials.length }}
            >
              <div className="contact-channel-main">
                <div className="contact-channel-icon">
                  <MapPin size={18} aria-hidden="true" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p className="contact-channel-label">Location</p>
                  <p className="contact-channel-value">{personal.location}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="contact-form-card reveal-stagger" style={{ '--stagger-index': 1 }}>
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

              {isSuccess ? (
                <div
                  className="form-feedback form-feedback--ready form-feedback--animate"
                  role="status"
                  aria-live="polite"
                >
                  <div className="form-feedback-header">
                    <span className="success-badge" aria-hidden="true">
                      <Check size={14} />
                    </span>
                    <p className="form-feedback-title">Message sent successfully</p>
                  </div>
                  <p className="form-feedback-text">
                    Thanks for reaching out. Your message has been delivered to {personal.email},
                    and I will reply directly to your email address.
                  </p>
                </div>
              ) : null}

              {isError ? (
                <div
                  className="form-feedback form-feedback--error form-feedback--animate"
                  role="alert"
                  aria-live="assertive"
                >
                  <div className="form-feedback-header">
                    <span className="error-badge" aria-hidden="true">
                      <AlertCircle size={14} />
                    </span>
                    <p className="form-feedback-title">Unable to send message</p>
                  </div>
                  <p className="form-feedback-text">{errorMessage}</p>
                </div>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
