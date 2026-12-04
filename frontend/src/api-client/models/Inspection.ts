/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type Inspection = {
    id?: string;
    hiveId?: string;
    date?: string;
    time?: string | null;
    type?: Inspection.type;
    notes?: string;
    weather?: string;
    queenSeen?: boolean;
    /**
     * Derived from brood checkboxes, e.g. 'Ei, Larve, Verdeckelt'
     */
    broodStatus?: string;
    /**
     * Natural mite drop per day
     */
    varroaCount?: number;
    frameCount?: number;
    treatmentAgent?: string;
    treatmentAmount?: string;
    feedingAgent?: string;
    feedingAmount?: string;
    harvestAmount?: string;
    actionsTaken?: string;
    createdAt?: string;
    updatedAt?: string;
};

export namespace Inspection {

    export enum type {
        INSPECTION = 'inspection',
        TREATMENT = 'treatment',
        FEEDING = 'feeding',
        HARVEST = 'harvest',
        NOTE = 'note',
    }


}
