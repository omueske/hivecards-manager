/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import type { MiteSample } from './MiteSample';

export type BreedingBookEntryFields = {
    queenId?: string;
    hiveId?: string;
    /**
     * Queen code, e.g. DE-12-345-67-2025
     */
    code1a?: string;
    /**
     * Country
     */
    l1a?: string;
    /**
     * Association number
     */
    lv1a?: number;
    /**
     * Breeder number
     */
    z1a?: number;
    /**
     * Queen number
     */
    nr1a?: number;
    /**
     * Year
     */
    j1a?: number;
    /**
     * Apiary number
     */
    nst?: number;
    /**
     * Mating type
     */
    anpaarTyp?: number;
    paarTyp?: number;
    line?: string;
    entryDate?: string;
    notes?: string;
    dateInputMode?: BreedingBookEntryFields.dateInputMode;
    bimiSeries?: Array<MiteSample>;
    bomiSeries?: Array<MiteSample>;
    /**
     * Additional fields of an imported CSV row
     */
    importFields?: any;
};

export namespace BreedingBookEntryFields {

    export enum dateInputMode {
        FULL = 'full',
        DAY_MONTH = 'dayMonth',
        WEEK = 'week',
    }


}
