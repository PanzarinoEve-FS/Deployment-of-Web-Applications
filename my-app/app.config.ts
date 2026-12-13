import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * The repo's GitHub Pages path.
 * The deploy workflow sets PAGES_BASE_PATH, so this still works if the repo is renamed.
 */
const pagesPath = process.env.PAGES_BASE_PATH ?? '/Deployment-of-Web-Applications';

/**
 * Adds to app.json.
 * GitHub Pages serves the web app at /Deployment-of-Web-Applications/my-app/,
 * so every file's address starts with that. Only `npx expo export` uses it.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: {
    ...config.experiments,
    baseUrl: `${pagesPath}/my-app`,
  },
});
