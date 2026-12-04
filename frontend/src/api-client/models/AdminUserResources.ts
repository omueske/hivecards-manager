/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import type { Apiary } from './Apiary';
import type { Hive } from './Hive';
import type { Inspection } from './Inspection';
import type { Queen } from './Queen';
import type { TreatmentAgent } from './TreatmentAgent';

export type AdminUserResources = {
    userId?: string;
    counts?: {
        apiaries?: number;
        hives?: number;
        queens?: number;
        inspections?: number;
        treatmentAgents?: number;
    };
    apiaries?: Array<Apiary>;
    hives?: Array<Hive>;
    queens?: Array<Queen>;
    inspections?: Array<Inspection>;
    treatmentAgents?: Array<TreatmentAgent>;
};
