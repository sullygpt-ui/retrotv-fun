import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The iOS shell around mobile/dist.
 *
 * `npm run app:build` regenerates the data, builds the bundle and copies it in,
 * so webDir points at the Vite output rather than the site's Next build — the
 * app ships only the game, not the 366 SEO pages behind it.
 */
const config: CapacitorConfig = {
  appId: "fun.retrotv.app",
  appName: "RetroTV",
  webDir: "mobile/dist",
  ios: {
    // The cabinet and the CRT overlay are dark; a white flash on launch or
    // while rubber-banding reads as a broken page.
    backgroundColor: "#0f0f1aff",
    contentInset: "never",
  },
  server: {
    // Frames outside the bundled window stream from the live site. Links out
    // of the app go to SFSafariViewController (@capacitor/browser), so this is
    // only a backstop for anything that does navigate the web view itself.
    allowNavigation: ["retrotv.fun"],
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#0f0f1aff",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#ffb347",
    },
  },
};

export default config;
