export function CertificateFolder({
  isOpen,
  isPreviewOpen = false,
  items = [],
  onToggle,
  onSelectCert,
  onRegisterSheetRef,
}) {
  const count = items.length;
  const countLabel = `${count} ${count === 1 ? 'Certificate' : 'Certificates'}`;
  const previewItems = items.slice(0, 3);

  const unitClasses = ['cert-folder-unit'];
  if (isOpen) unitClasses.push('cert-folder-unit--open');
  if (isPreviewOpen) unitClasses.push('cert-folder-unit--dimmed');

  return (
    <div className={unitClasses.join(' ')}>
      <div className="cert-folder-graphic">
        {/* Back folder layer with iconic sloped upper-left tab */}
        <svg
          className="cert-folder-back-svg"
          viewBox="0 0 440 340"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M36 16 H158 C170 16 179 22 187 32 L212 62 C218 69 226 73 235 73 H404 C420 73 432 85 432 101 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 V44 C8 28 20 16 36 16 Z"
            className="cert-svg-back"
          />
          <path
            d="M36 16 H158 C170 16 179 22 187 32 L212 62 C218 69 226 73 235 73 H404 C420 73 432 85 432 101 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 V44 C8 28 20 16 36 16 Z"
            className="cert-svg-stroke"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </svg>

        {/* Real certificate sheets layered inside — pop out & fan above the folder when open */}
        <div className="cert-folder-docs">
          {previewItems.length > 0 ? (
            previewItems.map((cert, index) => (
              <button
                key={cert.id}
                ref={(el) => onRegisterSheetRef?.(cert.id, el)}
                type="button"
                className={`cert-folder-sheet cert-folder-sheet--slot-${index}`}
                style={{
                  '--sheet-index': index,
                  '--sheet-reverse-index': previewItems.length - 1 - index,
                }}
                tabIndex={isOpen && !isPreviewOpen ? 0 : -1}
                aria-hidden={!isOpen}
                aria-label={`Open preview of ${cert.title}`}
                onClick={(event) => {
                  if (isOpen) {
                    onSelectCert?.(cert, event.currentTarget);
                  } else {
                    onToggle();
                  }
                }}
              >
                {cert.image ? (
                  <img
                    src={cert.image}
                    alt={isOpen ? `${cert.title} certificate` : ''}
                    width="320"
                    height="200"
                    loading="lazy"
                    draggable={false}
                    className="cert-folder-sheet-img"
                  />
                ) : (
                  <span className="cert-folder-sheet-fallback">
                    <span className="cert-folder-sheet-title">{cert.title}</span>
                    <span className="cert-folder-sheet-issuer">{cert.issuer}</span>
                  </span>
                )}
              </button>
            ))
          ) : (
            <span className="cert-folder-sheet cert-folder-sheet--slot-0" aria-hidden="true" />
          )}
        </div>

        {/* Clickable front cover matching reference asymmetric notched silhouette */}
        <button
          type="button"
          className="cert-folder-front-btn"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls="certificates-folder-panel"
          aria-label={
            isOpen ? 'Close My Certificates folder' : `Open My Certificates folder (${countLabel})`
          }
        >
          <svg
            className="cert-folder-front-svg"
            viewBox="0 0 440 340"
            fill="none"
            aria-hidden="true"
          >
            {/* Solid emerald front cover */}
            <path
              d="M8 164 C8 148 20 136 36 136 H210 C220 136 229 131 236 123 L254 103 C261 95 270 90 280 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 Z"
              className="cert-svg-front"
            />
            {/* Solid subtle right-edge dimensional bevel (no gradient) */}
            <path
              d="M402 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H398 C410 328 418 316 418 300 V118 C418 102 412 90 402 90 Z"
              className="cert-svg-bevel"
            />
            {/* Crisp outer contour stroke */}
            <path
              d="M8 164 C8 148 20 136 36 136 H210 C220 136 229 131 236 123 L254 103 C261 95 270 90 280 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 Z"
              className="cert-svg-stroke"
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </svg>

          <span className="cert-folder-cover-label" aria-hidden="true">
            My Certificates
          </span>

          <span className="cert-folder-badge" translate="no" aria-hidden="true">
            {count}
          </span>
        </button>
      </div>

      <button
        type="button"
        className="cert-folder-meta"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="certificates-folder-panel"
        aria-label={
          isOpen ? 'Close My Certificates folder' : `Open My Certificates folder (${countLabel})`
        }
      >
        <span className="cert-folder-action">{isOpen ? 'Close folder' : 'Open folder'}</span>
      </button>
    </div>
  );
}
