import { Button } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

type AdminLoadMoreProps = { isPending: boolean; onClick: () => void };

export function AdminLoadMore({ isPending, onClick }: AdminLoadMoreProps) {
  const { t } = useTranslation();

  return (
    <Button
      type="button"
      variant="outline"
      color="gray"
      className="self-center"
      disabled={isPending}
      onClick={onClick}
    >
      {t(isPending ? 'admin.load_more_pending' : 'admin.load_more')}
    </Button>
  );
}
