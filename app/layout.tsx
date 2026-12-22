import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: { default: "NeuroBook Sequence", template: "%s · NeuroBook Sequence" },
  description: "Organise your tasks. Simplify your workflow.",
  authors: [{ name: "Axon AI Labs" }],
};

export const viewport: Viewport = { colorScheme: "light dark" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = (await cookies()).get("theme")?.value;

  return (
    <html
      lang="en-GB"
      data-theme={theme === "light" || theme === "dark" ? theme : undefined}
      className={geist.variable}
    >
      <body className="font-sans">{children}</body>
    </html>
  );
}
