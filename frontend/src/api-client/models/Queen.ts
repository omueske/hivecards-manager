/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import type { HiveHistoryEntry } from './HiveHistoryEntry';

export type Queen = {
    id?: string;
    name?: string;
    /**
     * Running number of the queen
     */
    queenNumber?: number;
    queenYear?: number;
    queenColor?: string;
    queenOrigin?: string;
    matingType?: string;
    queenMarked?: boolean;
    status?: Queen.status;
    notes?: string;
    hiveHistory?: Array<HiveHistoryEntry>;
    createdAt?: string;
    updatedAt?: string;
};

export namespace Queen {

    export enum status {
        ACTIVE = 'active',
        SPARE = 'spare',
        DEAD = 'dead',
        SOLD = 'sold',
    }


}
