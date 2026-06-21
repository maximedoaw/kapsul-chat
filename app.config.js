// app.config.js
export default {
  expo: {
    name: "kapsul-chat",
    slug: "kapsul-chat",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "kapsulchat",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
    },
    android: {
      package: "com.kapsul.chat",
      adaptiveIcon: {
        backgroundColor: "#F97316",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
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
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#F7F6F2",
          dark: { backgroundColor: "#0D0D0F" },
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL,
      convexSiteUrl: process.env.EXPO_PUBLIC_CONVEX_SITE_URL,
      eas: {
        projectId: "", // ← on remplira ça à l'étape 3
      },
    },
  },
};