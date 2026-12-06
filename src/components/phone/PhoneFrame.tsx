import type { ReactNode } from "react";

/**
 * Page shell for a reproduced screen. Participants open this directly in
 * their own mobile browser — there is no device bezel — so this just pins
 * the design's 390px canvas to the real viewport (scaled to fit it, via the
 * `viewport` export in the root layout) and lets the page scroll naturally.
 */
export default function PhoneFrame({
  children,
  footer,
  overlay,
}: {
  children: ReactNode;
  /** Pinned to the bottom of the real viewport, outside normal flow (e.g. tab bar). */
  footer?: ReactNode;
  /** Covers the full real viewport, above everything else (e.g. a dim + bottom sheet). */
  overlay?: ReactNode;
}) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[390px] overflow-x-hidden bg-white">
      {/* Some Figma screens let a carousel card "peek" a few px past the
          390 edge as a scroll hint. Without clipping that here, the
          overflow inflates the document's scrollWidth past 390, which
          defeats the viewport `width=390` auto-fit-to-screen trick in the
          root layout on phones narrower than the design (see `viewport`
          export in app/layout.tsx). */}
      {children}
      {footer ? (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[390px]">
          {footer}
        </div>
      ) : null}
      {overlay ? (
        <div className="fixed inset-0 z-40 mx-auto w-full max-w-[390px]">{overlay}</div>
      ) : null}
    </div>
  );
}
