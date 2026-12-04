/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type AdminUser = {
    id?: string;
    email?: string;
    username?: string;
    emailVerified?: boolean;
    role?: AdminUser.role;
    createdAt?: string;
    updatedAt?: string;
};

export namespace AdminUser {

    export enum role {
        USER = 'user',
        ADMIN = 'admin',
    }


}
