import Link from 'next/link';
import { headers, cookies } from 'next/headers';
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
  {
    label: 'CEO',
    links: [
      { href: '/ceo', label: 'CEO Dashboard' },
    ],
  },
];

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
      { href: '/cards', label: 'Cards' },
      { href: '/inspections', label: 'Inspections' },
    ],
  },
  {
    label: 'CERTIFICATES',
    links: [
      { href: '/certificates', label: 'Certificates & cards' },
      { href: '/welder-cards', label: 'Welder cards' },
      { href: '/expired', label: 'Expired inspections' },
      { href: '/import', label: 'Import Cards data' },
    ],
  },
  {
    label: 'CLIENTS',
    links: [
      { href: '/companies', label: 'Companies' },
      { href: '/inspectors', label: 'Inspectors' },
    ],
  },
  {
    label: 'TEAM',
    links: [
      { href: '/ceo#team', label: 'Team & accounts' },
      { href: '/todos', label: 'Todo List' },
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

export const metadata = { title: 'GTI Dashboard — Gulf Technical Inspection', description: 'Enter data once, get a Card and a Certificate.' };

export default function RootLayout({ children }) {
  const pathname = headers().get('x-pathname') || '';
  const isCeo = pathname.startsWith('/ceo');
  const bare = pathname === '/login' || pathname.startsWith('/verify');
  const signedIn = Boolean(cookies().get('gti_session')?.value);
  if (bare) {
    return (
      <html lang="en">
        <body>{children}</body>
      </html>
    );
  }
  if (isCeo) {
    return (
      <html lang="en">
        <body>
          <div className="ceo-scope">
            <div className="ceo-shell">
              <aside className="ceo-sidebar">
                <div className="ceo-brand">
                  <img src="/card-logos/gti-shield-white.png" alt="GTI shield" />
                </div>
                <nav>
                  {CEO_GROUPS.map((g, i) => (
                    <div key={i} className="ceo-nav-group">
                      {g.label && <div className="ceo-nav-group-label">{g.label}</div>}
                      {g.links.map((n) => (
                        <Link key={n.href} href={n.href} className={'ceo-nav-link' + (n.href === '/ceo' ? ' active' : '')}>{n.label}</Link>
                      ))}
                    </div>
                  ))}
                </nav>
                <div className="ceo-sidebar-foot">
                  <div>+966 50 962 4697</div>
                  <div>info@gulftechnicalinspection.com</div>
                  <div>Dammam · Riyadh · Jeddah · Jubail</div>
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
        <div className="shell">
          <aside className="sidebar">
            <div className="brand">
              <img src="/card-logos/gti-shield-white.png" alt="GTI shield" className="brand-logo brand-logo-shield" />
            </div>
            <nav>
              {GROUPS.map((g, i) => (
                <div key={i} className="nav-group">
                  {g.label && <div className="nav-group-label">{g.label}</div>}
                  {g.links.map((n) => (
                    <Link key={n.href} href={n.href} className={'nav-link' + (n.href === '/todos' ? ' nav-todo' : '')}>
                      {n.href === '/todos' && <span className="nav-todo-check">✓</span>}
                      {n.label}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div className="sidebar-foot">
              <div>+966 50 962 4697</div>
              <div>info@gulftechnicalinspection.com</div>
              <div>Dammam · Riyadh · Jeddah · Jubail</div>
              {signedIn && <div style={{ marginTop: 10 }}><a href="/api/logout" style={{ color: '#d9c48f', fontWeight: 700 }}>Sign out</a></div>}
            </div>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
