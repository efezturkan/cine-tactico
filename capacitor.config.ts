import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.crosscutgame.app",
  appName: "Crosscut",
  webDir: "out",
  // İlk karede beyaz parlama olmasın: WebView ve pencere koyu zeminle açılır
  backgroundColor: "#08080A",
  ios: { backgroundColor: "#08080A" },
  android: {
    backgroundColor: "#08080A",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
