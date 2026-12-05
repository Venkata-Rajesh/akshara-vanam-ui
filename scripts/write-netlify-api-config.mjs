import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const configuredApiBaseUrl = process.env.API_BASE_URL?.trim();

if (!configuredApiBaseUrl) {
  throw new Error('Set API_BASE_URL to /api/v1 (same-origin) or the deployed API origin ending in /api/v1.');
}

const invalidValueMessage =
  'API_BASE_URL must be a same-origin path (/api/v1) or a valid HTTPS URL ending in /api/v1.';

let apiBaseUrl;
if (configuredApiBaseUrl.startsWith('/') && !configuredApiBaseUrl.startsWith('//')) {
  // Same-origin API, e.g. proxied or served by this Netlify site.
  const apiPath = configuredApiBaseUrl.replace(/\/+$/, '');
  if (apiPath !== '/api/v1') {
    throw new Error(invalidValueMessage);
  }
  apiBaseUrl = apiPath;
} else {
  let apiUrl;
  try {
    apiUrl = new URL(configuredApiBaseUrl);
  } catch {
    throw new Error(invalidValueMessage);
  }

  const apiPath = apiUrl.pathname.replace(/\/+$/, '');
  if (
    apiUrl.protocol !== 'https:' ||
    apiPath !== '/api/v1' ||
    apiUrl.username ||
    apiUrl.password ||
    apiUrl.search ||
    apiUrl.hash
  ) {
    throw new Error(invalidValueMessage);
  }

  apiBaseUrl = `${apiUrl.origin}${apiPath}`;
}
const outputPath = resolve('dist/test-auth/browser/runtime-config.js');
const runtimeConfig = `window.__APP_CONFIG__ = Object.freeze(${JSON.stringify({ apiBaseUrl })});\n`;

await writeFile(outputPath, runtimeConfig, 'utf8');
