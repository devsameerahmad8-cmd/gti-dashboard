import Link from 'next/link';
import { headers, cookies } from 'next/headers';
import { verifyAdminCookie, verifySessionCookie } from '../lib/auth';
import SwRegister from './sw-register';
import MobileNav from '../components/MobileNav';
import './globals.css';

const GROUPS = [
  {
    label: null,
    links: [
      { href: '/', label: 'Dashboard' },
    ],
  },
  {
    label: 'MANAGE',
    links: [
      { href: '/cards', label: 'Cards' },
      { href: '/inspectors', label: 'Inspectors' },
      { href: '/companies', label: 'Company' },
      { href: '/certificates', label: 'Certificates' },
      { href: '/todos', label: 'Todo List' },
      { href: '/inspections', label: 'Inspections' },
      { href: '/welder-cards', label: 'WelderCard' },
    ],
  },
  {
    label: 'CITIES',
    links: [
      { href: '/cities/jeddah', label: 'Jeddah' },
      { href: '/cities/riyadh', label: 'Riyadh' },
      { href: '/cities/neom', label: 'Neom' },
      { href: '/cities/jizan', label: 'Jizan' },
      { href: '/cities/dammam', label: 'Dammam' },
      { href: '/cities/redsea', label: 'RedSea' },
    ],
  },
  {
    label: null,
    links: [
      { href: '/expired', label: 'Expired Inspections' },
      { href: '/search', label: 'Search' },
      { href: '/new', label: 'New Entry' },
      { href: '/welder/new', label: 'New Welder Entry' },
    ],
  },
];

// CEO sidebar — the full manager structure, page by page, in GTI's own
// words. Every entry is a real GTI page with real GTI data (or a real
// empty state where GTI keeps no such data, e.g. Quotes / Invoices /
// Payments). Nothing here links to Inspectify, and nothing in the
// employee sidebar links here.
const CEO_GROUPS = [
  {
    label: 'FAVOURITES',
    links: [
      { href: '/new', label: 'Generate certificate' },
      { href: '/ceo', label: 'CEO Dashboard' },
      { href: '/search', label: 'Ask the portal' },
    ],
  },
  {
    label: 'ORDERS & JOBS',
    links: [
      { href: '/ceo/orders', label: 'Orders & Jobs' },
      { href: '/inspections', label: 'Inspections' },
      { href: '/cards', label: 'Cards' },
    ],
  },
  {
    label: 'CERTIFICATES',
    links: [
      { href: '/ceo/certificates', label: 'Certificates' },
      { href: '/cards', label: 'Issue cards' },
      { href: '/certificates', label: 'Certificate review' },
      { href: '/ceo/stickers', label: 'Sticker stock' },
      { href: '/welder-cards', label: 'Welder cards' },
      { href: '/expired', label: 'Expired inspections' },
      { href: '/import', label: 'Import Cards data' },
    ],
  },
  {
    label: 'CLIENTS',
    links: [
      { href: '/ceo/clients', label: 'Clients' },
      { href: '/companies', label: 'Companies' },
      { href: '/inspectors', label: 'Inspectors' },
    ],
  },
  {
    label: 'QUOTES',
    links: [
      { href: '/ceo/quotes', label: 'Quotes' },
    ],
  },
  {
    label: 'INVOICES',
    links: [
      { href: '/ceo/invoices', label: 'Invoices' },
    ],
  },
  {
    label: 'PAYMENTS',
    links: [
      { href: '/ceo/payments', label: 'Payments' },
    ],
  },
  {
    label: 'TEAM',
    links: [
      { href: '/ceo/team', label: 'Team & accounts' },
      { href: '/todos', label: 'Todo List' },
    ],
  },
  {
    label: 'REGISTERS',
    links: [
      { href: '/ceo/registers', label: 'Registers' },
    ],
  },
  {
    label: 'REPORTS',
    links: [
      { href: '/ceo/reports', label: 'Reports' },
      { href: '/ceo#by-employee', label: 'By employee' },
    ],
  },
  {
    label: 'TOOLS',
    links: [
      { href: '/ceo/tools', label: 'Tools' },
    ],
  },
  {
    label: 'SETTINGS',
    links: [
      { href: '/ceo/settings', label: 'Settings' },
    ],
  },
  {
    label: 'CITIES',
    links: [
      { href: '/cities/jeddah', label: 'Jeddah' },
      { href: '/cities/riyadh', label: 'Riyadh' },
      { href: '/cities/neom', label: 'Neom' },
      { href: '/cities/jizan', label: 'Jizan' },
      { href: '/cities/dammam', label: 'Dammam' },
      { href: '/cities/redsea', label: 'RedSea' },
    ],
  },
  {
    label: null,
    links: [
      { href: '/', label: 'Employee view' },
    ],
  },
];

export const metadata = {
  title: 'GTI Dashboard — Gulf Technical Inspection',
  description: 'Enter data once, get a Card and a Certificate.',
  // Installable on a phone home screen (PWA): manifest + navy theme + icons.
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'GTI Dashboard', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#08274c' };

export default function RootLayout({ children }) {
  const pathname = headers().get('x-pathname') || '';
  const isCeo = pathname.startsWith('/ceo');
  const bare = pathname === '/login' || pathname.startsWith('/verify');
  const signedIn = Boolean(cookies().get('gti_session')?.value);
  const isAdmin = verifyAdminCookie(cookies().get('gti_session')?.value);
  // Name of the signed-in account, from the session cookie itself —
  // the name entered when the login was created. CEO logins have no
  // stored name, so their email shows instead. Shown in the sidebar
  // foot on every dashboard page.
  const _session = verifySessionCookie(cookies().get('gti_session')?.value);
  const accountName = _session
    ? (_session.role === 'employee' ? (_session.name || _session.email) : _session.email)
    : '';
  if (bare) {
    return (
      <html lang="en">
        <body><SwRegister />{children}</body>
      </html>
    );
  }
  if (isCeo) {
    return (
      <html lang="en">
        <body>
          <SwRegister />
          <div className="ceo-scope">
            <div className="ceo-shell">
              <MobileNav />
              <aside className="ceo-sidebar">
                <div className="ceo-brand">
                  <img src="/card-logos/gti-shield-white.png" alt="GTI shield" />
                </div>
                <nav>
                  {CEO_GROUPS.map((g, i) => (
                    <div key={i} className="ceo-nav-group">
                      {g.label && <div className="ceo-nav-group-label">{g.label}</div>}
                      {g.links.map((n) => {
                        const active = n.href === '/ceo'
                          ? pathname === '/ceo'
                          : pathname === n.href || pathname.startsWith(n.href + '/');
                        return (
                          <Link key={n.href + n.label} href={n.href} className={'ceo-nav-link' + (active ? ' active' : '')}>{n.label}</Link>
                        );
                      })}
                    </div>
                  ))}
                </nav>
                <div className="ceo-sidebar-foot">
                  <div>+966 50 962 4697</div>
                  <div>info@gulftechnicalinspection.com</div>
                  <div>Dammam · Riyadh · Jeddah · Jubail</div>
                  {accountName && <div style={{ marginTop: 10 }}>Signed in as {accountName}</div>}
                  {signedIn && <div style={{ marginTop: 10 }}><a href="/api/logout" style={{ color: '#7fd6bd', fontWeight: 700 }}>Sign out</a></div>}
                </div>
              </aside>
              <main className="ceo-main">{children}</main>
            </div>
          </div>
        </body>
      </html>
    );
  }
  return (
    <html lang="en">
      <body>
        <SwRegister />
        <div className="shell">
          <MobileNav />
          <aside className="sidebar">
            <div className="brand">
              <img src="/card-logos/gti-shield-white.png" alt="GTI shield" className="brand-logo brand-logo-shield" />
            </div>
            <nav>
              {GROUPS.map((g, i) => (
                <div key={i} className="nav-group">
                  {g.label && <div className="nav-group-label">{g.label}</div>}
                  {g.links.map((n) => {
                    const active = n.href === '/'
                      ? pathname === '/'
                      : pathname === n.href || pathname.startsWith(n.href + '/');
                    return (
                      <Link key={n.href} href={n.href} className={'nav-link' + (active ? ' active' : '') + (n.href === '/todos' ? ' nav-todo' : '')}>
                        {n.href === '/todos' && <span className="nav-todo-check">✓</span>}
                        {n.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
              {isAdmin && (
                <div className="nav-group">
                  <div className="nav-group-label">TEAM</div>
                  <Link href="/team" className={'nav-link' + (pathname === '/team' || pathname.startsWith('/team/') ? ' active' : '')}>Team &amp; accounts</Link>
                </div>
              )}
            </nav>
            <div className="sidebar-foot">
              <div>+966 50 962 4697</div>
              <div>info@gulftechnicalinspection.com</div>
              <div>Dammam · Riyadh · Jeddah · Jubail</div>
              {accountName && <div style={{ marginTop: 10 }}>Signed in as {accountName}</div>}
              {signedIn && <div style={{ marginTop: 10 }}><a href="/api/logout" style={{ color: '#d9c48f', fontWeight: 700 }}>Sign out</a></div>}
            </div>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
