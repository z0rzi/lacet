import "dotenv/config";
// Expo's loader reads this file alone as TypeScript; tsx reads the modules it imports.
import "tsx/cjs";
import type { ExpoConfig } from "expo/config";
import { LACE } from "./src/lace/geometry";
import { laceLooks } from "./src/lace/looks";
import { withLace } from "./tools/lace/withLace";

const { light, dark } = laceLooks(LACE.colors);

const config: ExpoConfig = {
  name: "Lacet",
  slug: "lacet",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "lacet",
  userInterfaceStyle: "automatic",
  ios: {
    icon: "./assets/images/icon.png",
  },
  android: {
    package: "com.zorzi.onfootrn",
    // expo-task-manager restores registered background tasks after a reboot or an app update through
    // a BOOT_COMPLETED receiver. POST_NOTIFICATIONS lets Android 13+ show the recording's
    // foreground-service notification.
    permissions: ["android.permission.RECEIVE_BOOT_COMPLETED", "android.permission.POST_NOTIFICATIONS"],
    adaptiveIcon: {
      backgroundColor: light.background,
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    intentFilters: [
      {
        action: "VIEW",
        category: ["DEFAULT", "BROWSABLE"],
        data: [
          { scheme: "content", mimeType: "application/gpx+xml" },
          { scheme: "content", mimeType: "application/octet-stream" },
          { scheme: "file", mimeType: "*/*", pathPattern: ".*\\.gpx" },
          { scheme: "content", mimeType: "*/*", pathPattern: ".*\\.gpx" },
        ],
      },
      {
        action: "SEND",
        category: ["DEFAULT"],
        data: [
          { mimeType: "application/gpx+xml" },
          { mimeType: "application/octet-stream" },
          { mimeType: "application/xml" },
          { mimeType: "text/xml" },
          { mimeType: "text/plain" },
        ],
      },
    ],
  },
  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: light.background,
        image: "./assets/images/splash-icon.png",
        dark: { backgroundColor: dark.background, image: "./assets/images/splash-icon-dark.png" },
        // The image is the whole canvas of a splash icon, not the lace cropped.
        imageWidth: 288,
      },
    ],
    [
      "@rnmapbox/maps",
      { RNMapboxMapsDownloadToken: process.env.MAPBOX_DOWNLOAD_TOKEN },
    ],
    [
      "expo-location",
      {
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        locationAlwaysAndWhenInUsePermission:
          "Allow Lacet to record your activity while the app is in the background.",
      },
    ],
  ],
  // The build's identity, computed by the toolkit's build command (tools/device-check/build.ts) and
  // read in the app through expo-constants; the native fingerprint leaves `extra` out of its hash
  // (fingerprint.config.js), so the identity does not change it. Values stay strings: the config
  // loader turns a null into an empty object.
  extra: process.env.ON_FOOT_BUILD_COMMIT
    ? {
        build: {
          commit: process.env.ON_FOOT_BUILD_COMMIT,
          uncommitted: process.env.ON_FOOT_BUILD_UNCOMMITTED ?? '',
          fingerprint: process.env.ON_FOOT_BUILD_FINGERPRINT,
        },
      }
    : {},
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default withLace(config, {
  notificationIcon: "./assets/images/notification-icon.xml",
  splash: { light: "./assets/images/splash-lace.xml", dark: "./assets/images/splash-lace-dark.xml" },
});
