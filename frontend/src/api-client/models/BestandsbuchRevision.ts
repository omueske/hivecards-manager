/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type BestandsbuchRevision = {
    changedAt?: string;
    source?: BestandsbuchRevision.source;
    /**
     * Changed fields with previous and new value
     */
    changes?: Record<string, {
        from?: any;
        to?: any;
    }>;
};

export namespace BestandsbuchRevision {

    export enum source {
        MANUAL = 'manual',
        INSPECTION_SYNC = 'inspection-sync',
    }


}
