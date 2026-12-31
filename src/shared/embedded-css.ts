/**
 * Styles injected into embedded sites with `webContents.insertCSS`. Injected
 * styles are not subject to the page's Content-Security-Policy, and they are
 * re-applied on every `dom-ready` because navigating clears them.
 */
export const EMBEDDED_CSS = `
.ft-thumb-host,
.ft-video-host {
  position: relative !important;
}

button.ft-download-button {
  all: unset !important;
  box-sizing: border-box !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  flex: 0 0 auto !important;
  cursor: pointer !important;
  direction: ltr !important;
  font-family: 'Roboto', 'Segoe UI', Arial, sans-serif !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  text-decoration: none !important;
  white-space: nowrap !important;
  user-select: none !important;
  -webkit-user-select: none !important;
  color: #ffffff !important;
  background: linear-gradient(135deg, #ff7a3d 0%, #ff4458 100%) !important;
  box-shadow: 0 2px 8px rgba(255, 68, 88, 0.35) !important;
  transition:
    transform 140ms ease,
    filter 140ms ease,
    box-shadow 140ms ease !important;
}

button.ft-download-button:hover {
  filter: brightness(1.08) saturate(1.05) !important;
  transform: translateY(-1px) !important;
}

button.ft-download-button:active {
  transform: translateY(0) scale(0.97) !important;
}

button.ft-download-button:focus-visible {
  outline: 2px solid #ffffff !important;
  outline-offset: 2px !important;
}

button.ft-download-button svg {
  display: block !important;
  flex: 0 0 auto !important;
  width: 18px !important;
  height: 18px !important;
  margin: 0 !important;
  padding: 0 !important;
  color: #ffffff !important;
  pointer-events: none !important;
}

button.ft-download-button__label {
  display: inline-block !important;
  color: #ffffff !important;
  font: inherit !important;
  line-height: 1 !important;
  pointer-events: none !important;
}

/* Overlay button on thumbnails and <video> elements */
button.ft-download-button--overlay {
  position: absolute !important;
  top: 8px !important;
  inset-inline-end: 8px !important;
  z-index: 60 !important;
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  border: 1px solid rgba(255, 255, 255, 0.28) !important;
  border-radius: 10px !important;
  background: rgba(10, 12, 18, 0.82) !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
}

button.ft-download-button--overlay:hover {
  border-color: rgba(255, 255, 255, 0.55) !important;
  background: linear-gradient(135deg, #ff7a3d 0%, #ff4458 100%) !important;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4) !important;
}

button.ft-download-button--overlay .ft-download-button__label {
  display: none !important;
}

/* Pill button inside action rows (YouTube watch, Shorts, YouTube Music bar) */
button.ft-download-button--pill {
  height: 36px !important;
  padding: 0 14px 0 12px !important;
  margin-inline-end: 8px !important;
  border-radius: 999px !important;
  vertical-align: middle !important;
}

button.ft-download-button--pill.ft-download-button--compact {
  width: 36px !important;
  padding: 0 !important;
  margin-inline-end: 4px !important;
  border-radius: 50% !important;
}

button.ft-download-button--compact .ft-download-button__label {
  display: none !important;
}

/* Small inline button next to direct media links */
button.ft-download-button--inline {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  margin-inline-start: 6px !important;
  border-radius: 7px !important;
  vertical-align: middle !important;
  box-shadow: none !important;
}

button.ft-download-button--inline svg {
  width: 15px !important;
  height: 15px !important;
}

button.ft-download-button--inline .ft-download-button__label {
  display: none !important;
}
`
