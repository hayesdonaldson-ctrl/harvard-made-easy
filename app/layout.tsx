import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Harvard Made Easy — Study Tools from Your Notes",
  description:
    "Turn lecture notes, textbook pages, or a whole syllabus into flashcards, study guides, or graded practice tests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
