// Kept as a fallback entry point; vercel.json's /api/(.*) rewrite to
// /api/index is what actually routes nested paths (this catch-all only
// matched single-segment paths in production).
export { default } from './_handler.mjs';
