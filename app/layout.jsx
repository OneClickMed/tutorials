import './globals.css';
import RootAppShell from '../components/root-app-shell.jsx';

export const metadata = {
  title: 'ONECLICKMED Tutorial',
  description: 'Learning platform for ONECLICKMED tutorials',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      'max-video-preview': -1,
      'max-image-preview': 'none',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <RootAppShell>{children}</RootAppShell>
      </body>
    </html>
  );
}
