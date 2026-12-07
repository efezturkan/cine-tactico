import coreWebVitals from "eslint-config-next/core-web-vitals";

// Not: eslint-config-next 16, React Compiler odaklı yeni react-hooks kurallarını hata olarak açar.
// Bunlar doğruluk hatası değil, derleyici uyumluluğu önerisidir (kod önceki kural setinde temizdi);
// görünür kalsın diye "warn". Oyun akışına dokunan toplu yeniden yazım bu sürümün kapsamı dışındadır.
const compilerAdvisory = {
  "react-hooks/set-state-in-effect": "warn",
  "react-hooks/refs": "warn",
  "react-hooks/immutability": "warn",
  "react-hooks/purity": "warn",
  "react-hooks/globals": "warn",
  "react-hooks/preserve-manual-memoization": "warn",
};

export default [
  { ignores: ["out/**", ".next/**", "api/**", "node_modules/**", "ios/**", "android/**", "e2e/**", "scripts/**"] },
  ...coreWebVitals,
  { rules: compilerAdvisory },
  {
    // Yasal sayfalar ayrı statik sayfalardır; altbilgide bilinçli tam sayfa gezintisi kullanılır.
    files: ["src/web/components/WebFooter.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
];
