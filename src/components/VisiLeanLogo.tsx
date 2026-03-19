/**
 * VisiLean brand logo components.
 * Uses SVG files from /brand/ traced from the official brand assets.
 */

/** Geometric icon mark — shown when sidebar is collapsed */
export function VisiLeanMark({ size = 32 }: { size?: number }) {
  return (
    <img
      src="/brand/visilean-mark.svg"
      alt="VisiLean"
      width={size}
      height={size}
      style={{ objectFit: "contain", display: "block" }}
    />
  );
}

/** Full color logo with wordmark — shown when sidebar is expanded */
export function VisiLeanLogo({ height = 30 }: { height?: number }) {
  return (
    <img
      src="/brand/visilean-logo.svg"
      alt="VisiLean — Construction, simplified"
      height={height}
      style={{ objectFit: "contain", display: "block" }}
    />
  );
}
