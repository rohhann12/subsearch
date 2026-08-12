import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SubSearch",
  description: "Semantic search engine for Reddit",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
