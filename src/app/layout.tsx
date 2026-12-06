import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { CREATOR_NAME, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://noteved.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE} | AKTU MCA Notes & Exam Preparation`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "NoteVed by Nitin Pal — Access AKTU MCA Semester 1 notes (BMC101, BMC102, BMC103, BMC104, BMC105, BMC106), teacher notes, solved previous year question papers, important questions, and revision notes.",
  keywords: [
    "NoteVed",
    "Nitin Pal",
    "AKTU MCA Notes",
    "AKTU MCA Previous Year Papers",
    "MCA Semester 1 Notes",
    "BMC101 Notes",
    "BMC102 Notes",
    "BMC103 Notes",
    "BMC104 Notes",
    "BMC105 Notes",
    "BMC106 Notes",
    "AKTU Solved Question Papers",
    "AKTU Study Materials",
  ],
  authors: [{ name: CREATOR_NAME }],
  creator: CREATOR_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "Access teacher notes, complete study materials, solved previous year papers, important questions and revision notes — Created by Nitin Pal.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "AKTU MCA Notes, Solved Previous Year Papers, Important Questions & Revision Notes — Created by Nitin Pal.",
  },
  robots: {
    index: true,
    follow: true,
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
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
