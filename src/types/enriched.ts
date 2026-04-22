import type { CdKatalog, Titelliste } from './app';

export type EnrichedCdKatalog = CdKatalog & {
  kuenstler_refName: string;
};

export type EnrichedTitelliste = Titelliste & {
  cd_refName: string;
};
