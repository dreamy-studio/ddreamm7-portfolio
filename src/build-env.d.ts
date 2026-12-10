/**
 * Injected at build time by `vite.config.ts` (`define`). Both the prerendered
 * HTML and the client bundle carry the same literal, so the footer cannot
 * disagree with itself after hydration — `new Date().getFullYear()` at runtime
 * would.
 */
declare const __BUILD_YEAR__: string
