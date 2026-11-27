import "./globals.css";

export const metadata = {
  title: "FILLGUARD — Hyperliquid Stop-Loss Guard",
  description: "Catches Hyperliquid positions silently left without stop-loss protection",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
