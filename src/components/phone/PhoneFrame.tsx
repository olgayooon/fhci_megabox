import type { ReactNode } from "react";

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 844;

/**
 * Fixed-size mobile viewport (iPhone 390x844) used to reproduce the
 * Megabox app screens pixel-for-pixel on a desktop browser.
 */
export default function PhoneFrame({
  children,
  footer,
}: {
  children: ReactNode;
  /** Rendered as a fixed overlay pinned to the bottom of the device, outside the scroll area (e.g. tab bar). */
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-zinc-100 py-8">
      <div
        className="relative overflow-hidden rounded-[2.75rem] border-[8px] border-zinc-900 bg-white shadow-2xl"
        style={{ width: PHONE_WIDTH, height: PHONE_HEIGHT }}
      >
        <div className="h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {children}
        </div>
        {footer ? (
          <div className="absolute inset-x-0 bottom-0">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
