import { Button, Flex, Separator } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useEffect } from 'react';

import { GuestEntryDialog } from '@/features/auth/ui/guest-entry-dialog.component';

const MOBILE_HEADER_OFFSET =
  'calc(2.25rem + 3rem + env(safe-area-inset-top, 0px))';

const MOBILE_NAV_LINK_CLASS =
  'font-road-captain block w-full rounded-lg px-3 py-3 text-center text-lg font-medium tracking-[0.12em] text-foreground/90 uppercase transition-colors hover:bg-white/5 hover:text-highlight';

type MobileNavItem = {
  href: string;
  labelKey:
    | 'landing.nav.features'
    | 'landing.nav.history'
    | 'landing.nav.characters'
    | 'landing.nav.map'
    | 'landing.nav.faq'
    | 'landing.nav.contact';
};

const MOBILE_NAV_SECTIONS: MobileNavItem[][] = [
  [{ href: '/#features', labelKey: 'landing.nav.features' }],
  [
    { href: '/history', labelKey: 'landing.nav.history' },
    { href: '/characters', labelKey: 'landing.nav.characters' },
    { href: '/map', labelKey: 'landing.nav.map' },
  ],
  [
    { href: '/faq', labelKey: 'landing.nav.faq' },
    { href: '/contact', labelKey: 'landing.nav.contact' },
  ],
];

type LandingMobileMenuPanelProps = {
  open: boolean;
  onClose: () => void;
};

export function LandingMobileMenuPanel({
  open,
  onClose,
}: LandingMobileMenuPanelProps) {
  const { t } = useTranslation();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      // `defaultPrevented`: ese Escape ya ha cerrado la ventana de invitado.
      if (event.key === 'Escape' && !event.defaultPrevented) onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <Flex
      id="landing-mobile-menu"
      direction="column"
      px="5"
      pb="8"
      style={{ paddingTop: MOBILE_HEADER_OFFSET }}
      className={`fixed inset-0 z-40 transition-all duration-300 ease-out md:hidden ${
        open
          ? 'visible translate-x-0 opacity-100'
          : 'pointer-events-none invisible translate-x-full opacity-0'
      } from-deep via-page to-raised/90 bg-linear-to-br backdrop-blur-md`}
      aria-hidden={!open}
    >
      <Flex
        direction="column"
        gap="6"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <nav aria-label={t('landing.nav.label')} className="flex flex-col pt-4">
          {MOBILE_NAV_SECTIONS.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              {sectionIndex > 0 ? (
                <Separator size="4" className="my-4 bg-white/10" />
              ) : null}
              <Flex asChild direction="column" gap="1">
                <ul className="m-0 list-none p-0">
                  {section.map(item => (
                    <li key={item.href}>
                      <Button
                        asChild
                        variant="ghost"
                        highContrast
                        className={`h-auto ${MOBILE_NAV_LINK_CLASS}`}
                      >
                        <Link href={item.href} onClick={onClose}>
                          {t(item.labelKey)}
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </Flex>
            </div>
          ))}
        </nav>

        <Flex
          gap="3"
          py="6"
          wrap="wrap"
          className="mt-auto w-full border-t border-white/15"
        >
          <Button color="gray" className="flex-1" asChild>
            <Link href="/login" onClick={onClose}>
              {t('landing.nav.sign_in')}
            </Link>
          </Button>
          <Button color="orange" className="flex-1" asChild>
            <Link href="/register" onClick={onClose}>
              {t('landing.nav.sign_up')}
            </Link>
          </Button>
          <GuestEntryDialog
            trigger={
              <Button variant="outline" color="gray" className="w-full">
                {t('auth.guest.open')}
              </Button>
            }
          />
        </Flex>
      </Flex>
    </Flex>
  );
}

type LandingMenuToggleButtonProps = {
  open: boolean;
  onToggle: () => void;
};

export function LandingMenuToggleButton({
  open,
  onToggle,
}: LandingMenuToggleButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      type="button"
      variant="ghost"
      highContrast
      onClick={onToggle}
      aria-expanded={open}
      aria-controls="landing-mobile-menu"
      aria-label={
        open ? t('landing.nav.close_menu') : t('landing.nav.open_menu')
      }
      className={`relative z-60 -m-0.5 size-10 shrink-0 rounded-full p-0 md:hidden ${
        open
          ? 'border-highlight/50 bg-deep/90 hover:bg-deep border shadow-[0_0_20px_rgba(0,0,0,0.45)]'
          : 'hover:bg-white/10'
      }`}
    >
      <span
        className={`absolute block h-0.5 rounded-full transition-all duration-300 ease-out ${
          open
            ? 'bg-highlight w-4 rotate-45'
            : 'bg-foreground w-6 -translate-y-1 rotate-0'
        }`}
      />
      <span
        className={`absolute block h-0.5 rounded-full transition-all duration-300 ease-out ${
          open
            ? 'bg-highlight w-4 -rotate-45'
            : 'bg-foreground w-6 translate-y-1 rotate-0'
        }`}
      />
    </Button>
  );
}
