/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import type { BestandsbuchRevision } from './BestandsbuchRevision';

export type BestandsbuchEntry = {
    id?: string;
    userId?: string;
    inspectionId?: string;
    hiveId?: string;
    year?: number;
    beekeeperName?: string;
    streetHouseNumber?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    apiaryName?: string;
    operationNumber?: string;
    sheetNumber?: number;
    sequenceNo?: number;
    applicationDate?: string;
    hiveLabel?: string;
    medicineName?: string;
    supplierNameAddress?: string;
    administrationType?: string;
    amount?: string;
    withdrawalPeriod?: string;
    treatedBy?: string;
    prescribingVet?: string;
    purchaseReceipt?: string;
    treatmentDuration?: string;
    notes?: string;
    source?: BestandsbuchEntry.source;
    /**
     * Set when the entry was deleted (soft delete); deleted entries keep their running number
     */
    deletedAt?: string | null;
    deletedReason?: BestandsbuchEntry.deletedReason;
    /**
     * Change history of the entry
     */
    revisions?: Array<BestandsbuchRevision>;
    createdAt?: string;
    updatedAt?: string;
};

export namespace BestandsbuchEntry {

    export enum source {
        MANUAL = 'manual',
        INSPECTION_SYNC = 'inspection-sync',
    }

    export enum deletedReason {
        MANUAL = 'manual',
        INSPECTION_DELETED = 'inspection-deleted',
    }


}
