import * as z from 'zod/v4';

export const SEARCH_MAX_LENGTH = 50;

/** Lo que se escribe en un buscador. */
export const searchTextSchema = z.string().trim().min(1).max(SEARCH_MAX_LENGTH);
