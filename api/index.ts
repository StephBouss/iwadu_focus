import { createRequestHandler } from '../src/server/index.js';

// Seul fichier propre à Vercel : chaque méthode passe la requête à l'application Hono.
const handle = createRequestHandler(process.env);

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
