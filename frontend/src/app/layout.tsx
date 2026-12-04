import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingNav } from '@/components/FloatingNav';

export const metadata: Metadata = {
  title: 'PawPal AI — Smart Pet Care and Management System',
  description:
    'AI-powered pet care platform featuring computer vision animal detection & breed identification, profile-aware AI pet care assistant, Mapbox clinic discovery, and vaccination calendar.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&family=Reddit+Sans:wght@400;500;600;700&family=Source+Code+Pro:wght@600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-ink antialiased min-h-screen flex flex-col font-body selection:bg-brand-orange selection:text-white">
        <AuthProvider>
          <Navbar />
          <main className="flex-1 pb-16">{children}</main>
          <Footer />
          <FloatingNav />
        </AuthProvider>
      </body>
    </html>
  );
}
