/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

/**
 * All fields optional. The e-mail address cannot be changed here. Changing the password requires currentPassword and ends all other sessions.
 */
export type UpdateUserRequest = {
    username?: string;
    password?: string;
    currentPassword?: string;
    streetHouseNumber?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    operationNumber?: string;
    /**
     * Sets breederCountry and breederAssociation, e.g. DE-12
     */
    breederAssociationCode?: string;
    breederCountry?: string;
    breederAssociation?: number;
    breederNumber?: number;
    defaultApiaryNumber?: number;
    defaultMatingType?: UpdateUserRequest.defaultMatingType;
    isObmann?: boolean;
    /**
     * Requires isObmann=true
     */
    obmannNumber?: number;
    dateInputMode?: UpdateUserRequest.dateInputMode;
};

export namespace UpdateUserRequest {

    export enum defaultMatingType {
        '_1' = 1,
        '_2' = 2,
        '_3' = 3,
        '_4' = 4,
    }

    export enum dateInputMode {
        FULL = 'full',
        DAY_MONTH = 'dayMonth',
        WEEK = 'week',
    }


}
