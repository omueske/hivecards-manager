/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BreederAssociation } from '../models/BreederAssociation';
import type { UpdateRoleRequest } from '../models/UpdateRoleRequest';
import type { UpdateUserRequest } from '../models/UpdateUserRequest';
import type { User } from '../models/User';
import type { UserRole } from '../models/UserRole';

import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class UsersService {

    /**
     * Get current user profile
     * @returns User Current user
     * @throws ApiError
     */
    public static getApiV1UsersMe(): CancelablePromise<User> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/users/me',
            errors: {
                401: `Authentication required or token invalid`,
            },
        });
    }

    /**
     * Update current user profile
     * @param requestBody
     * @returns User Updated user
     * @throws ApiError
     */
    public static putApiV1UsersMe(
        requestBody: UpdateUserRequest,
    ): CancelablePromise<User> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/v1/users/me',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Authentication required or token invalid`,
            },
        });
    }

    /**
     * List the known breeder associations (for the breeder profile)
     * @returns BreederAssociation Breeder associations
     * @throws ApiError
     */
    public static getApiV1UsersBreederAssociations(): CancelablePromise<Array<BreederAssociation>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/users/breeder-associations',
            errors: {
                401: `Authentication required or token invalid`,
            },
        });
    }

    /**
     * Change the role of a user (admin only); ends the user's sessions
     * @param id
     * @param requestBody
     * @returns UserRole Updated user
     * @throws ApiError
     */
    public static putApiV1UsersRole(
        id: string,
        requestBody: UpdateRoleRequest,
    ): CancelablePromise<UserRole> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/v1/users/{id}/role',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
                403: `Admin role required`,
            },
        });
    }

}
