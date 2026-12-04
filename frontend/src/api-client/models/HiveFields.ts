/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

/**
 * Fields of a hive; all optional for updates
 */
export type HiveFields = {
    /**
     * On update, null or empty unlinks the hive from its apiary
     */
    apiaryId?: string | null;
    hiveNumber?: string;
    status?: HiveFields.status;
    frameCount?: number;
    installationDate?: string;
    notes?: string;
    hiveBoxType?: string;
    hiveType?: string;
    queenYear?: number;
    queenColor?: string;
    queenOrigin?: string;
    matingType?: string;
    queenMarked?: boolean;
};

export namespace HiveFields {

    export enum status {
        ACTIVE = 'active',
        INACTIVE = 'inactive',
        ARCHIVED = 'archived',
    }


}
