import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { NAV_LINKS, PUNCH_LINE } from '../constants';

// Footer of the public pages: the logo and line, section links, account links and the legal pages.
export function MarketingFooter({ showSectionLinks = true }) {
  const productLinks = showSectionLinks
    ? NAV_LINKS
    : NAV_LINKS.map((link) => ({ ...link, href: `${routes.landing()}${link.href}` }));
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo alwaysShowName />
          <p className="max-w-xs text-sm text-muted-foreground">
            {PUNCH_LINE.lead} {PUNCH_LINE.follow}
          </p>
        </div>
        <FooterColumn title="Product">
          {productLinks.map((link) => (
            <a key={link.href} href={link.href} className={LINK_CLASSES}>
              {link.label}
            </a>
          ))}
        </FooterColumn>
        <FooterColumn title="Account">
          <Link to={routes.signup()} className={LINK_CLASSES}>
            Start free
          </Link>
          <Link to={routes.login()} className={LINK_CLASSES}>
            Sign in
          </Link>
        </FooterColumn>
        <FooterColumn title="Legal">
          <Link to={routes.terms()} className={LINK_CLASSES}>
            Terms of Service
          </Link>
          <Link to={routes.privacy()} className={LINK_CLASSES}>
            Privacy Policy
          </Link>
        </FooterColumn>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} {APP_NAME}. Free while in early access.
        </p>
      </div>
    </footer>
  );
}

const LINK_CLASSES = 'text-sm text-muted-foreground transition-colors hover:text-foreground';

function FooterColumn({ title, children }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <nav aria-label={title} className="flex flex-col items-start gap-2">
        {children}
      </nav>
    </div>
  );
}
