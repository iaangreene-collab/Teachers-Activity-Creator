import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// Fix: Import `cwd` explicitly from 'node:process' to ensure correct typing.
import { cwd } from 'node:process';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load environment variables based on the current mode (e.g., development, production)
  // The third parameter '' ensures that all environment variables are loaded, not just those prefixed with VITE_
  // Fix: Use the imported `cwd()` function instead of `process.cwd()`.
  const env = loadEnv(mode, cwd(), '');

  return {
    plugins: [react()],
    define: {
      // Safely define process.env.API_KEY by stringifying its value.
      // This makes it accessible in the client-side bundle as a string literal,
      // resolving the 'Uncaught SyntaxError: Invalid or unexpected token' issue.
      'process.env.API_KEY': JSON.stringify(env.API_KEY || ''),
    },
  };
});