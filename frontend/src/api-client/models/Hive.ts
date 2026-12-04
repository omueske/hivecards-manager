/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type Hive = {
    id?: string;
    apiaryId?: string;
    hiveNumber?: string;
    status?: Hive.status;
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
    createdAt?: string;
    updatedAt?: string;
};

export namespace Hive {

    export enum status {
        ACTIVE = 'active',
        INACTIVE = 'inactive',
        ARCHIVED = 'archived',
    }


}
