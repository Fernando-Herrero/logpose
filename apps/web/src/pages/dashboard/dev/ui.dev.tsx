// Muestra de los bloques de la interfaz. Solo existe en desarrollo (`dev.tsx` en
// next.config.mjs), así que los textos van sin traducir.
import { AVATAR_OPTIONS } from '@logpose/contracts/common/avatar';
import {
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  Flex,
  Heading,
  IconButton,
  Table,
  Text,
} from '@radix-ui/themes';
import type { GetServerSideProps } from 'next';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import type { ComponentProps, ReactNode } from 'react';
import { toast } from 'sonner';

import { Icon } from '@/components/icons/icon';
import { toastAvatarUnlocked } from '@/features/avatar/ui/avatar-unlocked-toast';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getDashboardPageProps } from '@/integrations/auth/server';

const ROLES: { name: string; props: ComponentProps<typeof Button> }[] = [
  { name: 'Principal', props: {} },
  { name: 'Secundaria', props: { variant: 'outline', color: 'gray' } },
  { name: 'Fantasma', props: { variant: 'ghost', color: 'gray' } },
  {
    name: 'Fantasma crema',
    props: { variant: 'ghost', color: 'gray', highContrast: true },
  },
  { name: 'Peligro', props: { color: 'red' } },
];

const STATES: { name: string; props: ComponentProps<typeof Button> }[] = [
  { name: 'Tamaño 1', props: { size: '1' } },
  { name: 'Tamaño 2', props: {} },
  { name: 'Tamaño 3', props: { size: '3' } },
  { name: 'Desactivado', props: { disabled: true } },
  { name: 'Cargando', props: { loading: true } },
];

const BADGE_COLORS = [
  'gray',
  'orange',
  'green',
  'brown',
  'gold',
  'blue',
] as const;

function Block({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card asChild className="card p-6">
      <section aria-labelledby={id}>
        <Heading as="h2" id={id} size="4" mb="4">
          {title}
        </Heading>
        {children}
      </section>
    </Card>
  );
}

function DevUiPage() {
  const { t } = useTranslation();

  return (
    <Flex direction="column" gap="4">
      <Heading as="h1" size="6" className="font-one-piece text-highlight">
        Bloques de la interfaz
      </Heading>

      <Block id="buttons" title="Botones por papel">
        <Table.Root size="1">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>Papel</Table.ColumnHeaderCell>
              {STATES.map(state => (
                <Table.ColumnHeaderCell key={state.name}>
                  {state.name}
                </Table.ColumnHeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {ROLES.map(role => (
              <Table.Row key={role.name} align="center">
                <Table.RowHeaderCell>{role.name}</Table.RowHeaderCell>
                {STATES.map(state => (
                  <Table.Cell key={state.name}>
                    <Button {...role.props} {...state.props}>
                      Guardar
                    </Button>
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>

        <Heading as="h3" size="3" mt="5" mb="3">
          Navegación, superficie clicable y enlace
        </Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <IconButton
            variant="ghost"
            color="gray"
            className="m-0! box-border size-9 p-0"
            aria-label="Inactivo"
          >
            <Icon.Serie />
          </IconButton>
          <IconButton
            variant="soft"
            color="orange"
            highContrast
            className="m-0! box-border size-9 p-0"
            aria-label="Activo"
          >
            <Icon.Serie />
          </IconButton>
          <Button
            variant="ghost"
            color="gray"
            className="h-auto rounded-full p-0 hover:bg-transparent active:bg-transparent"
            aria-label="Cambiar avatar"
          >
            <Avatar
              src={AVATAR_OPTIONS[0]?.path}
              fallback="L"
              size="4"
              radius="full"
            />
          </Button>
          <Button asChild variant="soft" color="gray">
            <Link href="/dashboard">Ir al inicio</Link>
          </Button>
        </Flex>
      </Block>

      <Block id="surfaces" title="Tarjetas y baldosas">
        <Flex direction="column" gap="3">
          <Text as="p" size="2" className="text-foreground/75">
            Este bloque es una tarjeta (<code>card</code>); dentro, baldosas (
            <code>tile</code>).
          </Text>
          <div className="tile">Baldosa</div>
          <Link
            href="/dashboard"
            className="tile hover:border-highlight/25 flex items-center gap-3 transition-colors"
          >
            Baldosa clicable
          </Link>
        </Flex>
      </Block>

      <Block id="titles" title="Títulos e insignias">
        <Heading as="h3" size="6" className="font-one-piece text-highlight">
          Título de página
        </Heading>
        <Heading
          as="h3"
          size="8"
          my="3"
          className="font-one-piece text-highlight title-glow tracking-wide"
        >
          Título con brillo
        </Heading>
        <Flex gap="2" wrap="wrap">
          {BADGE_COLORS.map(color => (
            <Badge key={color} variant="soft" color={color}>
              {color}
            </Badge>
          ))}
        </Flex>
      </Block>

      <Block id="feedback" title="Avisos">
        <Flex gap="3" wrap="wrap" mb="4">
          <Button
            variant="soft"
            color="gray"
            onClick={() => toast(t('serie.level_up', { level: 24 }))}
          >
            Aviso de nivel
          </Button>
          <Button
            variant="soft"
            color="gray"
            onClick={() => toastAvatarUnlocked('chopper', t)}
          >
            Aviso de avatar
          </Button>
        </Flex>
        <Callout.Root
          role="alert"
          color="red"
          variant="soft"
          className="max-w-md"
        >
          <Callout.Text>Algo ha fallado al cargar este bloque.</Callout.Text>
        </Callout.Root>
      </Block>
    </Flex>
  );
}

export const getServerSideProps: GetServerSideProps = getDashboardPageProps;

export default withDashboardLayout(DevUiPage);
