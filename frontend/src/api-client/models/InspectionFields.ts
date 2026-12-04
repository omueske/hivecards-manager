/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

/**
 * Fields of a hive log entry; all optional for updates
 */
export type InspectionFields = {
    hiveId?: string;
    date?: string;
    time?: string;
    type?: InspectionFields.type;
    notes?: string;
    weather?: string;
    queenSeen?: boolean;
    broodStatus?: string;
    varroaCount?: number;
    frameCount?: number;
    treatmentAgent?: string;
    treatmentAmount?: string;
    feedingAgent?: string;
    feedingAmount?: string;
    harvestAmount?: string;
    actionsTaken?: string;
};

export namespace InspectionFields {

    export enum type {
        INSPECTION = 'inspection',
        TREATMENT = 'treatment',
        FEEDING = 'feeding',
        HARVEST = 'harvest',
        NOTE = 'note',
    }


}
