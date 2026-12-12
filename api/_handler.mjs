/**
 * Vercel serverless entry for the Express API.
 *
 * vercel.json's buildCommand runs `npm run build`, which compiles the server
 * TypeScript to server/dist/ (and the client to client/dist/) before Vercel
 * bundles this function, so importing the built output is reliable.
 *
 * Routes: vercel.json rewrites every /api/* request to the single
 * api/index.mjs function as /api/index?__path=<rest> (the api/[...path].mjs
 * catch-all only matched single-segment paths in production, so nested
 * routes like /api/admin/login 404'd at the CDN). reconstructApiUrl() turns
 * __path back into the original URL before Express sees it. Bare /api hits
 * api/index.mjs directly with no __path and is left unchanged.
 * The Mongoose connection is cached across warm invocations (server/src/db.ts).
 */
import { createApp } from '../server/dist/app.js';
import { connectToDatabase } from '../server/dist/db.js';
import { reconstructApiUrl } from './_url.mjs';

let app;

function configProblems() {
  const problems = [];
  if (!process.env.MONGODB_URI) problems.push('MONGODB_URI is not set');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    problems.push('JWT_SECRET is not set to a long random value (min 16 characters)');
  }
  return problems;
}

export default async function handler(req, res) {
  req.url = reconstructApiUrl(req.url);
  req.originalUrl = req.url;

  const problems = configProblems();
  if (problems.length > 0) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Server misconfigured: ${problems.join('; ')}. Add the missing environment variables in Vercel → Settings → Environment Variables, then redeploy.`,
      }),
    );
    return;
  }

  try {
    await connectToDatabase();
  } catch (err) {
    console.error('MongoDB connection failed:', err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error:
          'Database connection failed. Check MONGODB_URI and that MongoDB Atlas Network Access allows connections (0.0.0.0/0).',
      }),
    );
    return;
  }

  app ??= createApp();
  return app(req, res);
}
