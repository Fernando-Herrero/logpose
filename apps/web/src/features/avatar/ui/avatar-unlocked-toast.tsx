import {
  AVATAR_OPTIONS,
  type AvatarProgressUnlockCharacterId,
} from '@logpose/contracts/common/avatar';
import { Link as RadixLink } from '@radix-ui/themes';
import type { TFunction } from 'i18next';
import Link from 'next/link';
import { toast } from 'sonner';

export function toastAvatarUnlocked(
  id: AvatarProgressUnlockCharacterId,
  t: TFunction,
) {
  const avatar = AVATAR_OPTIONS.find(option => option.id === id);

  toast(t('serie.avatar_unlocked', { name: t(`avatar.characters.${id}`) }), {
    // eslint-disable-next-line @next/next/no-img-element
    icon: <img src={avatar?.path} alt="" className="size-full rounded-full" />,
    // `!`: el CSS de sonner va fuera de capas y le gana a las utilidades sin él.
    classNames: { icon: 'size-10!' },
    // Lleva un enlace: no se cierra solo, para dar tiempo con teclado o lector de pantalla.
    id: `avatar-unlocked-${id}`,
    duration: Infinity,
    description: (
      <RadixLink asChild color="orange" highContrast>
        <Link
          href="/dashboard/profile"
          onClick={() => toast.dismiss(`avatar-unlocked-${id}`)}
        >
          {t('serie.avatar_unlocked_link')}
        </Link>
      </RadixLink>
    ),
  });
}
