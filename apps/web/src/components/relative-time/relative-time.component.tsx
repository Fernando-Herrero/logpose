import { useTranslation } from 'next-i18next/pages';

/** «hace 2 horas», con la fecha completa al pasar el ratón. */
export function RelativeTime({ iso }: { iso: string }) {
  const { i18n } = useTranslation();

  return (
    <time
      dateTime={iso}
      title={new Date(iso).toLocaleString(i18n.language)}
      className="text-foreground/55 shrink-0 text-xs"
    >
      {formatRelativeTime(iso, i18n.language)}
    </time>
  );
}

function formatRelativeTime(iso: string, locale: string) {
  const date = new Date(iso);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];

  for (const [unit, unitSeconds] of units) {
    const value = Math.round(diffSeconds / unitSeconds);
    if (Math.abs(value) >= 1 || unit === 'second') {
      return formatter.format(value, unit);
    }
  }

  return formatter.format(0, 'second');
}
