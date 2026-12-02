export const VIEWPORTS = [
  { name: "phone-se", width: 320, height: 568 },
  { name: "phone-small", width: 360, height: 640 },
  { name: "phone", width: 390, height: 844 },
  { name: "phone-max", width: 430, height: 932 },
  { name: "phone-landscape", width: 844, height: 390 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "laptop-hd", width: 1366, height: 768 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "monitor", width: 1920, height: 1080 },
  { name: "monitor-2k", width: 2560, height: 1440 },
  { name: "ultrawide", width: 3440, height: 1440 },
] as const;
export const PAGES = ["/", "/boards", "/daily", "/archive", "/stats", "/profile", "/privacy", "/support"];
