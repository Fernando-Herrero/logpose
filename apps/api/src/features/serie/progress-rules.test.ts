import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  AVATAR_PROGRESS_UNLOCK_RULES,
  type AvatarProgressUnlockCharacterId,
} from '@logpose/contracts/common/avatar';
import {
  experienceForLevel,
  levelFromExperience,
} from '@logpose/contracts/common/level';
import { describe, expect, it } from 'vitest';

const charactersDir = path.join(
  import.meta.dirname,
  '../../../../../data/research/characters',
);

const researchSlugs: Record<AvatarProgressUnlockCharacterId, string> = {
  robin: 'nico-robin',
  chopper: 'tony-tony-chopper',
  brook: 'brook',
  jimbe: 'jinbe',
};

type ResearchCharacter = {
  affiliations: { group: string; from: { episode: number } | null }[];
};

describe('AVATAR_PROGRESS_UNLOCK_RULES', () => {
  it.each(Object.entries(researchSlugs))(
    '%s se desbloquea al unirse a la tripulación en research',
    (id, slug) => {
      const { affiliations } = JSON.parse(
        readFileSync(path.join(charactersDir, `${slug}.json`), 'utf8'),
      ) as ResearchCharacter;
      const crew = affiliations.find(
        affiliation => affiliation.group === 'straw-hat-pirates',
      );

      expect(
        AVATAR_PROGRESS_UNLOCK_RULES[id as AvatarProgressUnlockCharacterId],
      ).toBe(crew?.from?.episode);
    },
  );
});

describe('levelFromExperience', () => {
  it.each([
    [0, 1],
    [29, 1],
    [30, 2],
    [89, 2],
    [90, 3],
    [145_360, 98],
  ])('%i XP es nivel %i', (experience, level) => {
    expect(levelFromExperience(experience)).toBe(level);
  });
});

describe('experienceForLevel', () => {
  it.each([
    [1, 0],
    [2, 30],
    [3, 90],
    [4, 180],
    [10, 1_350],
    [98, 142_590],
  ])('el nivel %i requiere %i XP', (level, experience) => {
    expect(experienceForLevel(level)).toBe(experience);
  });
});
