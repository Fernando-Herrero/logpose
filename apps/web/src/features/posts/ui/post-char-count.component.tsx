import { Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

export function PostCharCount({ count, max }: { count: number; max: number }) {
  const { t } = useTranslation();
  const isFull = count >= max;

  return (
    <Flex direction="column" gap="1">
      <Text as="p" size="1" color={isFull ? 'amber' : 'gray'}>
        {t('posts.create_char_count', { count, max })}
      </Text>
      {isFull ? (
        <Text as="p" size="1" color="amber">
          {t('posts.create_char_limit_reached', { max })}
        </Text>
      ) : null}
    </Flex>
  );
}
