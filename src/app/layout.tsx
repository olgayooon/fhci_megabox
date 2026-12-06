import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Megabox A/B 실험",
  description: "메가박스 모바일 앱 UI 재현 — A/B 실험용 프로토타입",
};

// Locking the layout viewport to the Figma design width (390) instead of
// "device-width" means every phone (360px, 412px, 428px, ...) auto-scales
// this pixel-perfect design to fit its own screen, rather than us having to
// make the design itself responsive. `initialScale` must be explicitly
// cleared to `undefined` — Next.js defaults it to 1 even when the field is
// simply omitted — because pinning the zoom at 1:1 defeats the auto-fit-to-
// width the browser otherwise does when `width` differs from device width.
export const viewport: Viewport = {
  width: 390,
  initialScale: undefined,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-[family-name:var(--font-noto-sans-kr)]">
        {children}
      </body>
    </html>
  );
}
