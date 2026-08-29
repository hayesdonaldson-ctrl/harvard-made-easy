import type { Metadata } from "next";
import { Libre_Baskerville } from "next/font/google";
import "./globals.css";

const serif = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Harvard Made Easy — Study Tools from Your Notes",
  description:
    "Turn lecture notes, textbook pages, or a whole syllabus into flashcards, study guides, or graded practice tests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
