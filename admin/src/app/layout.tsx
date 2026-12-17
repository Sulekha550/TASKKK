import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HomeEase Admin | On-Demand Home Services',
  description: 'Operations & Marketplace Management Console for HomeEase',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
