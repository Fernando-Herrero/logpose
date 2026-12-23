import { expect, it } from 'vitest';

import {
  getDashboardActiveTab,
  getDashboardSectionLabelKey,
} from '@/features/dashboard/dashboard-navigation';

it('la página de una publicación es de Comunidad', () => {
  expect(getDashboardActiveTab('/dashboard/posts/[id]')).toBe('community');
  expect(getDashboardSectionLabelKey('/dashboard/posts/[id]')).toBe(
    'dashboard.nav.community',
  );
});
