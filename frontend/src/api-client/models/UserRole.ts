/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type UserRole = {
    id?: string;
    email?: string;
    username?: string;
    role?: UserRole.role;
};

export namespace UserRole {

    export enum role {
        USER = 'user',
        ADMIN = 'admin',
    }


}
