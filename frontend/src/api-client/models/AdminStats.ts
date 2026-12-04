/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type AdminStats = {
    users?: {
        total?: number;
        admin?: number;
        regular?: number;
        verified?: number;
    };
    resources?: {
        apiaries?: number;
        hives?: number;
        queens?: number;
        inspections?: number;
        treatmentAgents?: number;
        total?: number;
    };
};
