import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.crosscutgame.app",
  appName: "Crosscut",
  webDir: "out",
  // İlk karede beyaz parlama olmasın: WebView ve pencere koyu zeminle açılır
  backgroundColor: "#000000",
  ios: { backgroundColor: "#000000" },
  android: {
    backgroundColor: "#000000",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
