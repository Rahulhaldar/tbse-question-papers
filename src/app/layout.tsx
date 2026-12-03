import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-code",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f6fb",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "TBSE Question Papers — Free Class 10 & 12 Digital Library",
  description:
    "Fast, mobile-first online library for Tripura Board of Secondary Education (TBSE) Class 10 and Class 12 previous-year examination question papers. Preview inline, filter Odd/Even sessions, and download original PDFs.",
  keywords: [
    "TBSE question papers",
    "TBSE Class 10 previous year papers",
    "TBSE Class 12 previous year papers",
    "Tripura Board question papers",
    "Madhyamik question paper PDF",
  ],
  openGraph: {
    title: "TBSE Question Papers — Free Online Library",
    description:
      "Browse, search, preview inline, and download TBSE Class 10 and Class 12 previous-year question papers.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col antialiased selection:bg-[#7C4DFF]/15 selection:text-[#4C1D95]">
        {children}
      </body>
    </html>
  );
}
