import { IconButton } from '@radix-ui/themes';
import classNames from 'classnames';
import { useTranslation } from 'next-i18next/pages';

import { Icon } from '@/components/icons/icon';

type CardArrowProps = {
  direction: 'previous' | 'next';
  disabled: boolean;
  onClick: () => void;
};

/** Montada sobre el borde de la carta. Con `aria-disabled`: `disabled` soltaría el foco fuera del modal al llegar al final. */
export function CardArrow({ direction, disabled, onClick }: CardArrowProps) {
  const { t } = useTranslation();
  const Caret = direction === 'previous' ? Icon.CaretLeft : Icon.CaretRight;

  return (
    <IconButton
      variant="outline"
      size="3"
      radius="full"
      aria-label={t(`dashboard.pages.cards.detail.${direction}`)}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={classNames(
        'border-highlight/50 bg-deep/85 text-highlight absolute top-1/2 z-2 -translate-y-1/2 border shadow-none transition',
        direction === 'previous' ? '-left-5' : '-right-5',
        disabled
          ? 'cursor-default opacity-40'
          : // `active:` es el mismo efecto en el móvil, donde no hay hover
            'hover:border-orange-9 active:border-orange-9 hover:scale-105 hover:bg-[color-mix(in_oklab,var(--orange-9)_40%,var(--color-deep))] active:scale-105 active:bg-[color-mix(in_oklab,var(--orange-9)_40%,var(--color-deep))]',
      )}
    >
      <Caret size={18} />
    </IconButton>
  );
}
