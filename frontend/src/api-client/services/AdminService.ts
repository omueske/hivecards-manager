/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdminCreateUserRequest } from '../models/AdminCreateUserRequest';
import type { AdminStats } from '../models/AdminStats';
import type { AdminUpdateUserRequest } from '../models/AdminUpdateUserRequest';
import type { AdminUser } from '../models/AdminUser';
import type { AdminUserResources } from '../models/AdminUserResources';
import type { UpdateRoleRequest } from '../models/UpdateRoleRequest';
import type { UserRole } from '../models/UserRole';

import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class AdminService {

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

    /**
     * List all users
     * @returns AdminUser Users, newest first
     * @throws ApiError
     */
    public static getApiV1AdminUsers(): CancelablePromise<Array<AdminUser>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/admin/users',
            errors: {
                403: `Admin role required`,
            },
        });
    }

    /**
     * Create a user
     * @param requestBody
     * @returns AdminUser Created user
     * @throws ApiError
     */
    public static postApiV1AdminUsers(
        requestBody: AdminCreateUserRequest,
    ): CancelablePromise<AdminUser> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/v1/admin/users',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
            },
        });
    }

    /**
     * Update a user
     * @param id
     * @param requestBody
     * @returns AdminUser Updated user
     * @throws ApiError
     */
    public static putApiV1AdminUsers(
        id: string,
        requestBody: AdminUpdateUserRequest,
    ): CancelablePromise<AdminUser> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/v1/admin/users/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
            },
        });
    }

    /**
     * Delete a user and all of their data
     * @param id
     * @returns any Deleted
     * @throws ApiError
     */
    public static deleteApiV1AdminUsers(
        id: string,
    ): CancelablePromise<{
        ok?: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/v1/admin/users/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid request`,
            },
        });
    }

    /**
     * List all resources of a user
     * @param id
     * @returns AdminUserResources Resources and counts
     * @throws ApiError
     */
    public static getApiV1AdminUsersResources(
        id: string,
    ): CancelablePromise<AdminUserResources> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/admin/users/{id}/resources',
            path: {
                'id': id,
            },
        });
    }

    /**
     * Update a resource of a user (fields of the resource type; id, userId and timestamps are ignored)
     * @param id
     * @param type
     * @param resourceId
     * @param requestBody
     * @returns any Updated resource
     * @throws ApiError
     */
    public static putApiV1AdminUsersResources(
        id: string,
        type: 'apiaries' | 'hives' | 'queens' | 'inspections' | 'treatmentAgents',
        resourceId: string,
        requestBody: any,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/v1/admin/users/{id}/resources/{type}/{resourceId}',
            path: {
                'id': id,
                'type': type,
                'resourceId': resourceId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
            },
        });
    }

    /**
     * User and resource statistics
     * @returns AdminStats Statistics
     * @throws ApiError
     */
    public static getApiV1AdminStats(): CancelablePromise<AdminStats> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/admin/stats',
        });
    }

}
