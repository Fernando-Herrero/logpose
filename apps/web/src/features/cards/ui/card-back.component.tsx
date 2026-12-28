import { Flex } from '@radix-ui/themes';
import type { PropsWithChildren } from 'react';

/** El reverso de una carta, con su texto en el centro. */
export function CardBack({ children }: PropsWithChildren) {
  return (
    <Flex
      as="span"
      align="center"
      justify="center"
      className="card-back border-raised aspect-5/7 rounded-xl border-6"
    >
      <Flex
        as="span"
        direction="column"
        className="bg-page rounded-lg px-2 py-1 text-center"
      >
        {children}
      </Flex>
    </Flex>
  );
}
