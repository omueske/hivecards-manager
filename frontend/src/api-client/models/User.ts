/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type User = {
    id?: string;
    email?: string;
    username?: string;
    emailVerified?: boolean;
    role?: User.role;
    streetHouseNumber?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    operationNumber?: string;
    /**
     * ISO country code, e.g. DE
     */
    breederCountry?: string;
    breederAssociation?: number;
    /**
     * e.g. DE-12
     */
    breederAssociationCode?: string;
    breederNumber?: number;
    defaultApiaryNumber?: number;
    defaultMatingType?: User.defaultMatingType;
    isObmann?: boolean;
    obmannNumber?: number;
    dateInputMode?: User.dateInputMode;
};

export namespace User {

    export enum role {
        USER = 'user',
        ADMIN = 'admin',
    }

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
