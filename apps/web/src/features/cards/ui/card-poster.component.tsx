import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

type Card = z.infer<typeof cardSchema>;

type CardPosterProps = {
  card: Card;
  bounty?: Card['bounties'][number];
};

/** Su `characterSlug` dice un apellido que la serie revela después del primer cartel. */
const POSTER_NAMES: Record<string, string> = {
  'trafalgar-d-water-law': 'trafalgar law',
  'vinsmoke-sanji': 'sanji',
};

/** La voluta de la izquierda; la derecha es la misma en espejo. */
const SCROLL =
  'M46 462 c-14 -2 -14 -20 2 -20 c18 0 22 24 6 40 c-16 16 -22 30 -10 46 c12 16 12 32 -2 46 c-14 14 -14 34 4 34 c14 0 14 -18 0 -20';

/** Ancho máximo de una línea. `textLength` la estrecha hasta que cabe, como la letra del cartel de la serie. */
const fit = (text: string, charWidth: number, maxWidth: number) =>
  text.length * charWidth > maxWidth
    ? { textLength: maxWidth, lengthAdjust: 'spacingAndGlyphs' as const }
    : {};

/** El cartel de «Se busca» de la serie o, si aún no se le conoce recompensa, el mismo papel sin buscarlo. */
export function CardPoster({ card, bounty }: CardPosterProps) {
  const { t } = useTranslation(['common', 'cards']);
  const cardName = t(`${card.slug}.name`, {
    ns: 'cards',
    defaultValue: card.slug,
  });
  const posterName = (POSTER_NAMES[card.characterSlug] ?? card.characterSlug)
    .replace('-d-', '·d·')
    .replaceAll('-', ' ')
    .toUpperCase();
  // Con puntos en todos los idiomas, como en la serie
  const amount = `${bounty?.amount?.toLocaleString('de') ?? '???'}-`;

  const photo = {
    x: 34,
    y: bounty ? 138 : 34,
    width: 432,
    height: bounty ? 290 : 530,
  };

  return (
    <svg
      viewBox="0 0 500 700"
      textAnchor="middle"
      className="card-poster block w-full rounded-sm"
    >
      <image
        href={`/cards/${card.slug}.webp`}
        {...photo}
        preserveAspectRatio="xMidYMin slice"
        className="sepia-30"
      />
      <rect {...photo} fill="none" stroke="currentColor" strokeWidth="4" />
      {bounty ? (
        <>
          <g lang="en">
            <text
              x="250"
              y="120"
              fontSize="152"
              stroke="currentColor"
              strokeWidth="3"
              textLength="460"
              lengthAdjust="spacingAndGlyphs"
            >
              WANTED
            </text>
            <text
              x="250"
              y="474"
              fontSize="42"
              textLength="350"
              lengthAdjust="spacingAndGlyphs"
            >
              DEAD OR ALIVE
            </text>
          </g>
          <text x="250" y="552" fontSize="98" {...fit(posterName, 66, 360)}>
            {posterName}
          </text>
          <text
            x="250"
            y="604"
            fontSize="50"
            letterSpacing="4"
            {...fit(amount, 28, 350)}
          >
            <tspan aria-hidden fontSize="40">
              ฿{' '}
            </tspan>
            {amount}
          </text>
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path d={SCROLL} />
            <path d={SCROLL} transform="matrix(-1 0 0 1 500 0)" />
          </g>
          <g aria-hidden textAnchor="start" fontSize="13">
            <text x="34" y="636" textLength="270">
              KONO SAKUHIN WA FICTION DE ARI JITSUZAI NO
            </text>
            <text x="34" y="652" textLength="270">
              JINBUTSU DANTAI SONOTA NO SOSHIKI TO WA
            </text>
            <text x="34" y="668">
              ISSAI KANKEI ARIMASEN
            </text>
          </g>
          <text
            x="394"
            y="670"
            fontSize="56"
            textLength="150"
            lengthAdjust="spacingAndGlyphs"
          >
            MARINE
          </text>
        </>
      ) : (
        <>
          <text x="250" y="624" fontSize="44" {...fit(cardName, 24, 432)}>
            {cardName}
          </text>
          <text x="250" y="664" fontSize="28">
            {t('dashboard.pages.cards.detail.no_bounty')}
          </text>
        </>
      )}
    </svg>
  );
}
