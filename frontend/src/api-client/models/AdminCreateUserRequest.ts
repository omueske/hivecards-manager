/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type AdminCreateUserRequest = {
    email: string;
    password: string;
    username?: string;
    role?: AdminCreateUserRequest.role;
    emailVerified?: boolean;
};

export namespace AdminCreateUserRequest {

    export enum role {
        USER = 'user',
        ADMIN = 'admin',
    }


}
