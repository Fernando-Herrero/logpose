import { Button, DropdownMenu, Flex, Separator } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

import { GuestEntryDialog } from '@/features/auth/ui/guest-entry-dialog.component';
import { LandingLocaleToggleComponent } from '@/features/landing/ui/landing-locale-toggle.component';

// Links, menu triggers and the language select share one hover: highlight text and underline.
const NAV_LINK_CLASS =
  '-m-0.5 relative inline-flex shrink-0 items-center gap-1 px-1 py-1.5 font-road-captain font-bold text-sm uppercase tracking-[0.12em] text-foreground/85 transition-colors hover:text-highlight data-[state=open]:text-highlight after:absolute after:inset-x-1 after:bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-highlight/70 after:transition-transform after:duration-300 hover:after:scale-x-100 data-[state=open]:after:scale-x-100';

export function LandingDesktopNav() {
  const { t } = useTranslation();

  return (
    <Flex
      align="center"
      gap="4"
      display={{ initial: 'none', md: 'flex' }}
      className="shrink-0"
    >
      <Flex asChild align="center" gap="4">
        <nav aria-label={t('landing.nav.label')}>
          <Link href="/#features" className={NAV_LINK_CLASS}>
            {t('landing.nav.features')}
          </Link>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <button type="button" className={NAV_LINK_CLASS}>
                {t('landing.nav.onepiece')}
                <DropdownMenu.TriggerIcon />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content highContrast>
              <DropdownMenu.Item asChild>
                <Link href="/history">{t('landing.nav.history')}</Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <Link href="/characters">{t('landing.nav.characters')}</Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <Link href="/map">{t('landing.nav.map')}</Link>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <button type="button" className={NAV_LINK_CLASS}>
                {t('landing.nav.help')}
                <DropdownMenu.TriggerIcon />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content highContrast>
              <DropdownMenu.Item asChild>
                <Link href="/faq">{t('landing.nav.faq')}</Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <Link href="/contact">{t('landing.nav.contact')}</Link>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </nav>
      </Flex>

      <LandingLocaleToggleComponent
        compactLabel
        variant="ghost"
        className={`${NAV_LINK_CLASS} hover:bg-transparent data-[state=open]:bg-transparent`}
      />

      <Separator orientation="vertical" className="bg-foreground/40" />

      <Button
        variant="outline"
        size="2"
        radius="full"
        className="text-highlight shrink-0 shadow-[inset_0_0_0_1px_--alpha(var(--color-highlight)/70%)]"
        asChild
      >
        <Link href="/login">{t('landing.nav.sign_in')}</Link>
      </Button>
      <Button
        variant="outline"
        size="2"
        radius="full"
        className="shrink-0"
        asChild
      >
        <Link href="/register">{t('landing.nav.sign_up')}</Link>
      </Button>
      <GuestEntryDialog
        trigger={
          <Button
            variant="outline"
            color="gray"
            size="2"
            radius="full"
            className="shrink-0"
          >
            {t('auth.guest.open')}
          </Button>
        }
      />
    </Flex>
  );
}
