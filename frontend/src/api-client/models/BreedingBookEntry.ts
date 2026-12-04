/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import type { BreedingBookEntryFields } from './BreedingBookEntryFields';

export type BreedingBookEntry = (BreedingBookEntryFields & {
    id?: string;
    userId?: string;
    queenNameSnapshot?: string;
    createdAt?: string;
    updatedAt?: string;
});
