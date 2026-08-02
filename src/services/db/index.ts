import { ApiRepository } from './ApiRepository';

/**
 * The browser only talks to Laravel's same-origin API. Supabase credentials and
 * persistence stay on the server behind Laravel services and repositories.
 */
export const dataRepository = new ApiRepository();

export * from './IDataRepository';
export * from './ApiRepository';
