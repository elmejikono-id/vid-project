import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Short Video Automation",
  description: "Manage and publish short videos across your social platforms.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
