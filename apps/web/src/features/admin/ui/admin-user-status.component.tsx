import { Badge, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

type AdminUserStatusProps = {
  /** `warningsCount`, los avisos sin retirar: solo lo trae la lista. */
  user: { isActive: boolean; createdAt?: string; warningsCount?: number };
};

export function AdminUserStatus({ user }: AdminUserStatusProps) {
  const { t, i18n } = useTranslation();

  return (
    <>
      <Flex align="center" gap="2">
        {user.warningsCount ? (
          <Badge color="orange">
            {t('admin.warnings.count', { count: user.warningsCount })}
          </Badge>
        ) : null}
        <Badge color={user.isActive ? 'green' : 'red'}>
          {t(user.isActive ? 'admin.users.active' : 'admin.users.suspended')}
        </Badge>
      </Flex>
      {user.createdAt ? (
        <Text as="span" size="1" color="gray">
          {t('admin.users.joined', {
            date: new Date(user.createdAt).toLocaleDateString(i18n.language),
          })}
        </Text>
      ) : null}
    </>
  );
}
