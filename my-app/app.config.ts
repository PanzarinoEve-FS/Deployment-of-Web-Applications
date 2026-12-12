// Adds to app.json. GitHub Pages serves the web version of this app at
// /Deployment-of-Web-Applications/my-app/, so every file's address starts with that.
// The deploy workflow sets PAGES_BASE_PATH to the repo's Pages path, so it
// follows a rename of the repo. It only matters for `npx expo export`.
import type { ConfigContext, ExpoConfig } from 'expo/config';

const pagesPath = process.env.PAGES_BASE_PATH ?? '/Deployment-of-Web-Applications';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: {
    ...config.experiments,
    baseUrl: `${pagesPath}/my-app`,
  },
});
