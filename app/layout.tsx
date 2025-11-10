import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ZH Helper - Offline Chinese Learning Tool",
  description: "Learn Chinese characters with pinyin, meanings, and animated stroke order",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}

