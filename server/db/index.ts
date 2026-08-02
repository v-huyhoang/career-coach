import { IServerDataRepository } from './IDataRepository';
import { ServerFirestoreRepository } from './FirestoreRepository';

/**
 * ======================================================================================
 * SERVER REPOSITORY PATTERN ARCHITECTURE (BACKEND DATABASE DRIVER SWITCHER)
 * ======================================================================================
 * All Express backend routes communicate strictly through `serverDataRepository` (IServerDataRepository).
 * This keeps database queries isolated behind a clean backend abstraction layer.
 * 
 * To switch backend database providers:
 * 1. Firebase Firestore (Active):
 *    export const serverDataRepository: IServerDataRepository = new ServerFirestoreRepository();
 * 
 * 2. Supabase PostgreSQL (Future):
 *    export const serverDataRepository: IServerDataRepository = new SupabaseRepository();
 * 
 * 3. Cloud SQL / Drizzle ORM (Future):
 *    export const serverDataRepository: IServerDataRepository = new CloudSqlRepository();
 * ======================================================================================
 */

export const serverDataRepository: IServerDataRepository = new ServerFirestoreRepository();

export * from './IDataRepository';
export * from './FirestoreRepository';
