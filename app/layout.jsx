import './globals.css';
import RootAppShell from '../components/root-app-shell.jsx';

export const metadata = {
  title: 'ONECLICKMED Tutorial',
  description: 'Learning platform for ONECLICKMED tutorials',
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
