/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

/**
 * All fields are optional (also used for updates)
 */
export type CreateQueenRequest = {
    name?: string;
    queenNumber?: number;
    queenYear?: number;
    queenColor?: string;
    queenOrigin?: string;
    matingType?: string;
    queenMarked?: boolean;
    status?: CreateQueenRequest.status;
    notes?: string;
};

export namespace CreateQueenRequest {

    export enum status {
        ACTIVE = 'active',
        SPARE = 'spare',
        DEAD = 'dead',
        SOLD = 'sold',
    }


}
