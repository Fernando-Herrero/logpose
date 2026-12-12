import { Badge } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

type SuspendedBadgeProps = {
  isActive: boolean;
};

/** Marca de cuenta suspendida; solo la ve el admin, el único que recibe suspendidas. */
export function SuspendedBadge({ isActive }: SuspendedBadgeProps) {
  const { t } = useTranslation();

  return isActive ? null : (
    <Badge color="red" className="shrink-0">
      {t('admin.users.suspended')}
    </Badge>
  );
}
