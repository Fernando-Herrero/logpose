import { describe, expect, it } from 'vitest';

import {
  getArcArrivalDate,
  getChapterRanges,
  getNextAvatar,
  getNextStop,
  getPendingEpisodes,
  getProgressCelebration,
  getUnlockedAvatars,
  getWatchedHours,
} from '@/features/serie/serie.selectors';
import type {
  SerieArc,
  SerieProgressState,
} from '@/features/serie/serie.types';

// Las fechas se construyen con hora local: sin fijar la zona, el caso del
// cambio de hora solo tendría sentido en máquinas configuradas en Europa.
process.env.TZ = 'Europe/Madrid';

const today = new Date(2026, 10, 19);

describe('getArcArrivalDate', () => {
  // Tras el 40: hasta Loguetown (45) faltan 4; hasta Wano (890), 849.
  it.each([
    ['Loguetown (episodio 45)', 4, new Date(2026, 10, 20)],
    ['Wano acto 1 (episodio 890)', 849, new Date(2027, 7, 29)],
  ])('llega a %s con el ritmo de 3 al día', (_, episodesLeft, expected) => {
    expect(
      getArcArrivalDate({ episodesLeft, episodesPerDay: 3, today }),
    ).toEqual(expected);
  });

  it('llega hoy si no falta ningún episodio antes del arco', () => {
    expect(
      getArcArrivalDate({
        episodesLeft: 0,
        episodesPerDay: 3,
        today,
      }),
    ).toEqual(new Date(2026, 10, 19));
  });

  it.each([
    ['0', 0],
    ['NaN (campo vacío)', NaN],
  ])('no da fecha si el ritmo es %s', (_, episodesPerDay) => {
    expect(
      getArcArrivalDate({
        episodesLeft: 4,
        episodesPerDay,
        today,
      }),
    ).toBeUndefined();
  });

  it.each([
    [
      'de verano a invierno (31 oct 2027) a las 23:30',
      new Date(2027, 9, 30, 23, 30),
      new Date(2027, 10, 2),
    ],
    [
      'de invierno a verano (28 mar 2027) a las 23:30',
      new Date(2027, 2, 27, 23, 30),
      new Date(2027, 2, 30),
    ],
    [
      'de verano a invierno (31 oct 2027) desde medianoche',
      new Date(2027, 9, 30),
      new Date(2027, 10, 2),
    ],
    [
      'de invierno a verano (28 mar 2027) desde medianoche',
      new Date(2027, 2, 27),
      new Date(2027, 2, 30),
    ],
  ])(
    'suma 3 días de calendario al cruzar el cambio de hora %s',
    (_, today, expected) => {
      expect(
        getArcArrivalDate({ episodesLeft: 3, episodesPerDay: 1, today }),
      ).toEqual(expected);
    },
  );
});

// Arcos reales de arcs.json en el orden del fichero: loguetown (45) va
// después de buggy-side-story (46), así que no vienen ordenados por episodio.
const arcs: SerieArc[] = [
  {
    slug: 'baratie',
    sagaSlug: 'east-blue',
    type: 'canon',
    totalEpisodes: 12,
    firstEpisode: 19,
    skippableEpisodes: [],
  },
  {
    slug: 'arlong-park',
    sagaSlug: 'east-blue',
    type: 'canon',
    totalEpisodes: 14,
    firstEpisode: 31,
    skippableEpisodes: [],
  },
  {
    slug: 'buggy-side-story',
    sagaSlug: 'east-blue',
    type: 'mixed',
    totalEpisodes: 2,
    firstEpisode: 46,
    skippableEpisodes: [],
  },
  {
    slug: 'loguetown',
    sagaSlug: 'east-blue',
    type: 'mixed',
    totalEpisodes: 7,
    firstEpisode: 45,
    skippableEpisodes: [50],
  },
  {
    slug: 'warship-island',
    sagaSlug: 'east-blue',
    type: 'filler',
    totalEpisodes: 8,
    firstEpisode: 54,
    skippableEpisodes: [54, 55, 56, 57, 58, 59, 60],
  },
  {
    slug: 'reverse-mountain',
    sagaSlug: 'arabasta',
    type: 'canon',
    totalEpisodes: 2,
    firstEpisode: 62,
    skippableEpisodes: [],
  },
  {
    slug: 'whisky-peak',
    sagaSlug: 'arabasta',
    type: 'canon',
    totalEpisodes: 4,
    firstEpisode: 64,
    skippableEpisodes: [],
  },
  {
    slug: 'koby-and-helmeppo',
    sagaSlug: 'arabasta',
    type: 'mixed',
    totalEpisodes: 2,
    firstEpisode: 68,
    skippableEpisodes: [],
  },
  {
    slug: 'little-garden',
    sagaSlug: 'arabasta',
    type: 'canon',
    totalEpisodes: 8,
    firstEpisode: 70,
    skippableEpisodes: [],
  },
  {
    slug: 'drum-island',
    sagaSlug: 'arabasta',
    type: 'canon',
    totalEpisodes: 14,
    firstEpisode: 78,
    skippableEpisodes: [],
  },
];

describe('getNextStop', () => {
  it.each([
    // [descripción, último visto, skipFiller, episodio, arco de la brújula, faltan]
    ['apagado, tras el 39', 39, false, 40, 'loguetown', 5],
    // El 54 y el 61 son de Warship Island; con el interruptor encendido el
    // siguiente episodio es el 61 (mixto, no saltable) y no el 54.
    ['encendido, tras el 53', 53, true, 61, 'reverse-mountain', 1],
    ['apagado, tras el 53', 53, false, 54, 'reverse-mountain', 8],
    // Warship Island (54) es relleno: apagado recibe la brújula, encendido no.
    [
      'apagado, un arco de relleno recibe la brújula',
      50,
      false,
      51,
      'warship-island',
      3,
    ],
    [
      'encendido, un arco de relleno no recibe la brújula',
      50,
      true,
      51,
      'reverse-mountain',
      4,
    ],
    // De 46 a 61 hay 16 episodios; el 50 y el 54-60 se saltan y no cuentan.
    [
      'encendido, los saltables del recorrido no cuentan',
      45,
      true,
      46,
      'reverse-mountain',
      8,
    ],
  ])('%s', (_, lastWatchedEpisode, skipFiller, episode, arcSlug, remaining) => {
    expect(
      getNextStop({ arcs, lastWatchedEpisode, totalEpisodes: 91, skipFiller }),
    ).toEqual({ episode, compass: { arcSlug, remaining } });
  });

  it('no da siguiente parada si ya has visto todos los episodios', () => {
    expect(
      getNextStop({
        arcs,
        lastWatchedEpisode: 91,
        totalEpisodes: 91,
        skipFiller: false,
      }),
    ).toBeUndefined();
  });

  it('no da siguiente parada si todo lo que queda es saltable', () => {
    expect(
      getNextStop({
        arcs,
        lastWatchedEpisode: 53,
        totalEpisodes: 60,
        skipFiller: true,
      }),
    ).toBeUndefined();
  });

  it('da el episodio sin brújula si no queda ningún arco después', () => {
    expect(
      getNextStop({
        arcs,
        lastWatchedEpisode: 80,
        totalEpisodes: 91,
        skipFiller: false,
      }),
    ).toEqual({ episode: 81, compass: undefined });
  });
});

describe('getPendingEpisodes', () => {
  it('apagado, tras el 53, devuelve del 54 al 62', () => {
    expect(
      getPendingEpisodes({
        arcs,
        lastWatchedEpisode: 53,
        totalEpisodes: 62,
        skipFiller: false,
      }),
    ).toEqual([54, 55, 56, 57, 58, 59, 60, 61, 62]);
  });

  it('encendido, tras el 53, solo quedan el 61 y el 62', () => {
    expect(
      getPendingEpisodes({
        arcs,
        lastWatchedEpisode: 53,
        totalEpisodes: 62,
        skipFiller: true,
      }),
    ).toEqual([61, 62]);
  });

  it('encendido, tras el 45, se salta el 50 y del 54 al 60', () => {
    expect(
      getPendingEpisodes({
        arcs,
        lastWatchedEpisode: 45,
        totalEpisodes: 62,
        skipFiller: true,
      }),
    ).toEqual([46, 47, 48, 49, 51, 52, 53, 61, 62]);
  });

  it.each([
    ['encendido', true, 1],
    ['apagado', false, 8],
  ])(
    '%s, tras el 53, quedan %i episodios antes de Reverse Mountain (62)',
    (_, skipFiller, expected) => {
      expect(
        getPendingEpisodes({
          arcs,
          lastWatchedEpisode: 53,
          totalEpisodes: 62,
          skipFiller,
        }).filter(n => n < 62).length,
      ).toBe(expected);
    },
  );

  it.each([
    ['has visto todo', 62],
    ['lo visto supera el total', 70],
  ])('devuelve [] si %s', (_, lastWatchedEpisode) => {
    expect(
      getPendingEpisodes({
        arcs,
        lastWatchedEpisode,
        totalEpisodes: 62,
        skipFiller: false,
      }),
    ).toEqual([]);
  });
});

describe('getNextAvatar', () => {
  it.each([
    // [descripción, último visto, skipFiller, total, avatar, faltan]
    // Chopper (91): del 54 al 91 son 38.
    ['apagado, tras el 53', 53, false, 91, 'chopper', 38],
    // Del 54 al 91 son 38; el 54-60 (7) se salta: 38 - 7 = 31.
    ['encendido, tras el 53', 53, true, 91, 'chopper', 31],
    // Del 46 al 91 son 46.
    ['apagado, tras el 45', 45, false, 91, 'chopper', 46],
    // Del 46 al 91 son 46; el 50 y el 54-60 (8) se saltan: 46 - 8 = 38.
    ['encendido, tras el 45', 45, true, 91, 'chopper', 38],
    // Solo queda el 91.
    ['apagado, a un episodio de Chopper', 90, false, 91, 'chopper', 1],
    ['encendido, a un episodio de Chopper', 90, true, 91, 'chopper', 1],
    // Chopper ya está (91 >= 91); Robin (130): del 92 al 130 son 39.
    ['justo al desbloquear a Chopper', 91, false, 1155, 'robin', 39],
    // Robin ya está; Brook (381): del 131 al 381 son 251. En estos arcos nada
    // es saltable.
    ['apagado, tras el 130', 130, false, 1155, 'brook', 251],
    ['encendido, tras el 130', 130, true, 1155, 'brook', 251],
    // Brook ya está; Jimbe (980): del 382 al 980 son 599.
    ['justo al desbloquear a Brook', 381, false, 1155, 'jimbe', 599],
    // Usuario nuevo: del 1 al 91 son 91.
    ['apagado, sin nada visto', 0, false, 91, 'chopper', 91],
    // Del 1 al 91 son 91; el 50 y el 54-60 (8) se saltan: 91 - 8 = 83.
    ['encendido, sin nada visto', 0, true, 91, 'chopper', 83],
  ])(
    '%s',
    (_, lastWatchedEpisode, skipFiller, totalEpisodes, id, remaining) => {
      expect(
        getNextAvatar({ arcs, lastWatchedEpisode, totalEpisodes, skipFiller }),
      ).toEqual({ id, remaining });
    },
  );

  it.each([
    ['justo al desbloquear a Jimbe', 980],
    ['pasado Jimbe', 1000],
  ])('no da avatar %s', (_, lastWatchedEpisode) => {
    expect(
      getNextAvatar({
        arcs,
        lastWatchedEpisode,
        totalEpisodes: 1155,
        skipFiller: false,
      }),
    ).toBeUndefined();
  });
});

describe('getChapterRanges', () => {
  it('junta los capítulos seguidos en tramos', () => {
    expect(getChapterRanges([700])).toEqual(['700']);
    expect(getChapterRanges([700, 701, 702])).toEqual(['700–702']);
    expect(getChapterRanges([890, 891, 894])).toEqual(['890–891', '894']);
  });
});

describe('getWatchedHours', () => {
  // 24 minutos por episodio, redondeado a horas enteras.
  it.each([
    // 53 × 24 = 1272 min = 21,2 h.
    [53, 21],
    // 500 × 24 = 12000 min = 200 h.
    [500, 200],
  ])('con el %i visto lleva %i horas', (lastWatchedEpisode, expected) => {
    expect(getWatchedHours(lastWatchedEpisode)).toBe(expected);
  });
});

describe('getProgressCelebration', () => {
  const state = (level: number) => ({
    lastWatchedEpisode: 0,
    experience: 0,
    level,
    avatars: [],
  });

  it.each([
    ['sube del 23 al 24: celebra el nivel sin rango', 23, 24, null],
    ['sube del 24 al 25: celebra el nivel y el rango pirate', 24, 25, 'pirate'],
    [
      'salta del 1 al 65: un solo resultado con el rango supernova',
      1,
      65,
      'supernova',
    ],
  ])('%s', (_, before, after, rank) => {
    expect(getProgressCelebration(state(before), state(after))).toEqual({
      level: after,
      rank,
    });
  });

  it.each([
    ['baja del 24 al 23 al desmarcar', 24, 23],
    ['se queda en el mismo nivel', 24, 24],
  ])('no celebra nada si %s', (_, before, after) => {
    expect(getProgressCelebration(state(before), state(after))).toBeNull();
  });
});

describe('getUnlockedAvatars', () => {
  const state = (
    lastWatchedEpisode: number,
    avatars: SerieProgressState['avatars'],
  ) => ({
    lastWatchedEpisode,
    experience: 0,
    level: 1,
    avatars,
  });

  it.each([
    [
      'al unirse Robin solo desbloquea a Robin',
      state(129, ['chopper']),
      state(130, ['chopper', 'robin']),
      ['robin'],
    ],
    [
      'del 0 al 1000 desbloquea los cuatro, por orden de unión',
      state(0, []),
      state(1000, ['chopper', 'robin', 'brook', 'jimbe']),
      ['chopper', 'robin', 'brook', 'jimbe'],
    ],
    [
      'al desmarcar no desbloquea ninguno',
      state(130, ['chopper', 'robin']),
      state(129, ['chopper']),
      [],
    ],
    [
      'sin cambio en los avatares no desbloquea ninguno',
      state(129, ['chopper']),
      state(129, ['chopper']),
      [],
    ],
  ])('%s', (_, before, after, expected) => {
    expect(getUnlockedAvatars(before, after)).toEqual(expected);
  });
});
