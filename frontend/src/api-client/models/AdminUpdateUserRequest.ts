/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

/**
 * All fields optional; a role or password change ends the user's sessions
 */
export type AdminUpdateUserRequest = {
    email?: string;
    password?: string;
    username?: string;
    role?: AdminUpdateUserRequest.role;
    emailVerified?: boolean;
};

export namespace AdminUpdateUserRequest {

    export enum role {
        USER = 'user',
        ADMIN = 'admin',
    }


}
