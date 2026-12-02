import Link from 'next/link';
import './globals.css';

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/cards', label: 'Cards' },
  { href: '/certificates', label: 'Certificates' },
  { href: '/new', label: 'New Entry' },
];

export const metadata = { title: 'GTI Dashboard — Gulf Technical Inspection', description: 'Enter data once, get a Card and a Certificate.' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <div className="brand">
              <div className="brand-mark">GTI</div>
              <div>
                <div className="brand-name">Gulf Technical</div>
                <div className="brand-sub">Inspection</div>
              </div>
            </div>
            <nav>
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="nav-link">{n.label}</Link>
              ))}
            </nav>
            <div className="sidebar-foot">
              <div>+966 50 962 4697</div>
              <div>info@gulftechnicalinspection.com</div>
              <div>Dammam · Riyadh · Jeddah · Jubail</div>
            </div>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
