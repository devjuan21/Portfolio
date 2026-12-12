import { useEffect, useState } from 'react';
import { Award, ExternalLink, FileText, Maximize2, X } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export function Certifications({ certifications }) {
  const { ref, isVisible } = useScrollReveal();
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    if (!selectedCert) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedCert(null);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedCert]);

  return (
    <section id="certifications" className="section" aria-labelledby="certifications-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="certifications-heading" className="section-title">
            {certifications.heading}
          </h2>
          <p className="section-description">{certifications.description}</p>
        </div>

        <div className="certifications-grid">
          {certifications.items.map((item, index) => (
            <article
              key={item.id}
              className="cert-card reveal-stagger"
              style={{ '--stagger-index': index }}
            >
              <div>
                <button
                  type="button"
                  className="cert-preview-btn"
                  onClick={() => setSelectedCert(item)}
                  aria-label={`View larger preview of ${item.title}`}
                >
                  <div className="cert-preview-media">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={`${item.title} certificate`}
                        width="480"
                        height="300"
                        loading="lazy"
                        className="cert-preview-img"
                      />
                    ) : item.pdfUrl ? (
                      <iframe
                        src={`${item.pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                        title={`${item.title} certificate preview`}
                        tabIndex={-1}
                        loading="lazy"
                        className="cert-preview-pdf"
                      />
                    ) : (
                      <div className="cert-placeholder" aria-hidden="true">
                        <span className="cert-placeholder-icon">
                          <Award size={22} />
                        </span>
                        <span className="cert-placeholder-text">Certificate Preview</span>
                      </div>
                    )}
                  </div>
                  <span className="cert-zoom-badge" aria-hidden="true">
                    <Maximize2 size={14} />
                  </span>
                </button>

                <div className="cert-body">
                  <div className="cert-meta">
                    <span className="cert-issuer">{item.issuer}</span>
                    <span className="cert-date">{item.date}</span>
                  </div>

                  <h3 className="cert-title">{item.title}</h3>
                </div>
              </div>

              <div className="cert-footer">
                {item.credentialUrl ? (
                  <a
                    href={item.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                    aria-label={`View ${item.title} certificate on ${item.issuer} in a new tab`}
                  >
                    <span>View Certificate</span>
                    <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setSelectedCert(item)}
                  >
                    <span>View Certificate</span>
                    <Maximize2 size={14} aria-hidden="true" />
                  </button>
                )}

                {item.pdfUrl ? (
                  <button
                    type="button"
                    className="cert-preview-link"
                    onClick={() => setSelectedCert(item)}
                  >
                    <FileText size={14} aria-hidden="true" />
                    <span>Preview PDF</span>
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>

      {selectedCert ? (
        <div
          className="cert-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-modal-title"
          onClick={() => setSelectedCert(null)}
        >
          <div className="cert-modal-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="cert-modal-header">
              <div>
                <h3 id="cert-modal-title" className="cert-modal-title">
                  {selectedCert.title}
                </h3>
                <p className="cert-modal-meta">
                  {selectedCert.issuer} &bull; {selectedCert.date}
                </p>
              </div>
              <button
                type="button"
                className="cert-modal-close"
                onClick={() => setSelectedCert(null)}
                aria-label="Close certificate preview"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="cert-modal-media">
              {selectedCert.image ? (
                <img
                  src={selectedCert.image}
                  alt={`${selectedCert.title} certificate`}
                  className="cert-modal-img"
                />
              ) : selectedCert.pdfUrl ? (
                <iframe
                  src={`${selectedCert.pdfUrl}#view=FitH`}
                  title={`${selectedCert.title} certificate PDF`}
                  className="cert-modal-pdf"
                />
              ) : (
                <div className="cert-modal-empty">
                  <span className="cert-placeholder-icon" aria-hidden="true">
                    <Award size={26} />
                  </span>
                  <p className="cert-modal-empty-title">Certificate image placeholder</p>
                  <p className="cert-modal-empty-hint">
                    Add your certificate image inside <code>public/images/certifications/</code> and
                    update <code>src/data/portfolioData.js</code>.
                  </p>
                </div>
              )}
            </div>

            {selectedCert.pdfUrl || selectedCert.credentialUrl ? (
              <div className="cert-modal-actions">
                {selectedCert.credentialUrl ? (
                  <a
                    href={selectedCert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--primary btn--sm"
                  >
                    <span>Verify Credential</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : null}
                {selectedCert.pdfUrl ? (
                  <a
                    href={selectedCert.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                  >
                    <FileText size={14} aria-hidden="true" />
                    <span>Open PDF</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
