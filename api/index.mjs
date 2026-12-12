// Single API function. vercel.json rewrites /api/(.*) to /api/index?__path=$1
// and api/_handler.mjs reconstructs the original /api/* URL for Express.
// Bare /api also lands here directly (no __path).
export { default } from './_handler.mjs';
