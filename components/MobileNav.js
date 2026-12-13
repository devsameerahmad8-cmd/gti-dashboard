'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Phone navigation for the GTI dashboard app (2026-12-13 mobile UI pass).
// On a phone the full sidebar used to stack above all content, so staff
// scrolled past ~20 links before seeing anything. Now the sidebar is a
// slide-in drawer (hamburger in the top bar), and the five daily actions
// live in a sticky bottom bar. Desktop is untouched: this only renders
// below 800px (see globals.css .mobile-topbar / .mobile-bottomnav).
const ITEMS = [
  { href: '/', label: 'Home', icon: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5' },
  { href: '/cards', label: 'Cards', icon: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M3 10h18' },
  { href: '/new', label: 'New', icon: 'M12 5v14M5 12h14', big: true },
  { href: '/search', label: 'Search', icon: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-4.3-4.3' },
  { href: '/todos', label: 'Todo', icon: 'M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9' },
];

function isActive(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

export default function MobileNav() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);

  // Close the drawer whenever the route changes, and whenever a sidebar
  // link is tapped (the sidebar itself is server-rendered, so listen
  // for clicks on it instead of rewiring every link).
  useEffect(() => {
    document.body.classList.remove('mobile-nav-open');
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    function onClick(e) {
      if (e.target.closest('.sidebar a, .ceo-sidebar a, .mobile-backdrop')) {
        document.body.classList.remove('mobile-nav-open');
        setOpen(false);
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        document.body.classList.remove('mobile-nav-open');
        setOpen(false);
      }
    }
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  function toggle() {
    setOpen((was) => {
      document.body.classList.toggle('mobile-nav-open', !was);
      return !was;
    });
  }

  return (
    <>
      <header className="mobile-topbar">
        <button type="button" className="mobile-menu-btn" onClick={toggle} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19" /><line x1="19" y1="5" x2="5" y2="19" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></svg>
          )}
        </button>
        <span className="mobile-topbar-brand">
          <img src="/card-logos/gti-shield-white.png" alt="" aria-hidden="true" />
          <span>GTI Dashboard</span>
        </span>
        <span className="mobile-topbar-spacer" aria-hidden="true" />
      </header>
      <div className="mobile-backdrop" aria-hidden="true" />
      <nav className="mobile-bottomnav" aria-label="Quick actions">
        {ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className={'mobile-bottomnav-link' + (item.big ? ' mobile-bottomnav-new' : '') + (isActive(pathname, item.href) ? ' active' : '')}>
            {item.big ? (
              <span className="mobile-bottomnav-plus" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              </span>
            ) : (
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.icon} /></svg>
            )}
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
