export const APPS: Record<string, { canonical: string; old: string[] }>;
export function isPageLoad(request: Request): boolean;
export function redirectOldHost(request: Request): Response | null;
