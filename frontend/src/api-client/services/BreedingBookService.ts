/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BreedingBookCsvImportResult } from '../models/BreedingBookCsvImportResult';
import type { BreedingBookCsvPreview } from '../models/BreedingBookCsvPreview';
import type { BreedingBookCsvRequest } from '../models/BreedingBookCsvRequest';
import type { BreedingBookEntry } from '../models/BreedingBookEntry';
import type { BreedingBookEntryFields } from '../models/BreedingBookEntryFields';
import type { SuccessResponse } from '../models/SuccessResponse';

import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class BreedingBookService {

    /**
     * List breeding book entries
     * @param queenId
     * @param hiveId
     * @returns BreedingBookEntry Entries
     * @throws ApiError
     */
    public static getApiV1BreedingBook(
        queenId?: string,
        hiveId?: string,
    ): CancelablePromise<Array<BreedingBookEntry>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/breeding-book',
            query: {
                'queenId': queenId,
                'hiveId': hiveId,
            },
        });
    }

    /**
     * Create a breeding book entry
     * @param requestBody
     * @returns BreedingBookEntry Created entry
     * @throws ApiError
     */
    public static postApiV1BreedingBook(
        requestBody: BreedingBookEntryFields,
    ): CancelablePromise<BreedingBookEntry> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/v1/breeding-book',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
            },
        });
    }

    /**
     * Export breeding book entries as CSV
     * @param queenId
     * @param hiveId
     * @returns string CSV file (UTF-8 with BOM)
     * @throws ApiError
     */
    public static getApiV1BreedingBookExportCsv(
        queenId?: string,
        hiveId?: string,
    ): CancelablePromise<string> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/breeding-book/export-csv',
            query: {
                'queenId': queenId,
                'hiveId': hiveId,
            },
        });
    }

    /**
     * Validate a CSV import without saving it
     * @param requestBody
     * @returns BreedingBookCsvPreview Preview of the import
     * @throws ApiError
     */
    public static postApiV1BreedingBookPreviewCsv(
        requestBody: BreedingBookCsvRequest,
    ): CancelablePromise<BreedingBookCsvPreview> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/v1/breeding-book/preview-csv',
            body: requestBody,
            mediaType: 'application/json',
        });
    }

    /**
     * Import breeding book entries from CSV
     * @param requestBody
     * @returns BreedingBookCsvImportResult Import result
     * @throws ApiError
     */
    public static postApiV1BreedingBookImportCsv(
        requestBody: BreedingBookCsvRequest,
    ): CancelablePromise<BreedingBookCsvImportResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/v1/breeding-book/import-csv',
            body: requestBody,
            mediaType: 'application/json',
        });
    }

    /**
     * Get a breeding book entry
     * @param id
     * @returns BreedingBookEntry Entry
     * @throws ApiError
     */
    public static getApiV1BreedingBook1(
        id: string,
    ): CancelablePromise<BreedingBookEntry> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/breeding-book/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Resource not found`,
            },
        });
    }

    /**
     * Update a breeding book entry
     * @param id
     * @param requestBody
     * @returns BreedingBookEntry Updated entry
     * @throws ApiError
     */
    public static putApiV1BreedingBook(
        id: string,
        requestBody: BreedingBookEntryFields,
    ): CancelablePromise<BreedingBookEntry> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/v1/breeding-book/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Resource not found`,
            },
        });
    }

    /**
     * Delete a breeding book entry
     * @param id
     * @returns SuccessResponse Deleted
     * @throws ApiError
     */
    public static deleteApiV1BreedingBook(
        id: string,
    ): CancelablePromise<SuccessResponse> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/v1/breeding-book/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Resource not found`,
            },
        });
    }

}
