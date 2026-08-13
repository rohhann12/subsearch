import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SubSearch',
  description: 'semantic search engine for reddit',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
