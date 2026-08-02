import { IDataRepository } from './IDataRepository';
import { ApiRepository } from './ApiRepository';

/**
 * ======================================================================================
 * FRONTEND ARCHITECTURE (SECURE API GATEWAY REPOSITORY)
 * ======================================================================================
 * In compliance with security best practices, the Frontend application does NOT query
 * databases directly. All data calls are routed through the Express Backend API Gateway.
 * 
 * The Express Backend applies the Repository Pattern (`server/db/index.ts`), where
 * Firebase Firestore is configured as the active database driver.
 * 
 * To switch backend database drivers (e.g. to Supabase, PostgreSQL, Cloud SQL):
 * - Change the driver implementation in `server/db/index.ts`.
 * - The frontend code remains 100% clean, secure, and untouched!
 * ======================================================================================
 */

export const dataRepository: IDataRepository = new ApiRepository();

export * from './IDataRepository';
export * from './ApiRepository';
