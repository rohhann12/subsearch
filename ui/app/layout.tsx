import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

// Poppins ships as static weights (no variable axis), so each one is listed.
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SubSearch",
  description: "Semantic search for reddit — type a concept, get relevant posts.",
};

// Read NEXT_PUBLIC_API_URL from the container env on every request rather than
// baking it in at build time. See the note in lib/api.ts.
export const dynamic = "force-dynamic";

// Next replaces any literal `process.env.NEXT_PUBLIC_*` expression with its
// build-time value. Looking the key up indirectly defeats that substitution, so
// this reads whatever docker-compose set on the running container.
const API_URL_KEY = "NEXT_PUBLIC_API_URL";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const apiUrl = process.env[API_URL_KEY] ?? "http://localhost:3004";
  const runtimeEnv = JSON.stringify({ apiUrl }).replace(/</g, "\\u003c");

  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__SUBSEARCH_ENV__=${runtimeEnv};`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
