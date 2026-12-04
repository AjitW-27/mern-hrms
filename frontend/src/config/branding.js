import originalArtwork from "../assets/ajit-mark.svg?raw";
import { paletteTokens } from "../theme/designTokens";

const artwork = originalArtwork.replaceAll("__AJIT_PRIMARY__", paletteTokens.brandPrimary).replaceAll("__AJIT_SURFACE__", paletteTokens.cardBg);
export const branding = {
  appName: "Ajit HRMS",
  tagline: "Smart People. Smarter Workplaces.",
  logoUrl: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(artwork),
  footer: "Ajit HRMS",
};

export function applyBranding(document) {
  document.title = branding.appName;
  let icon = document.querySelector('link[rel="icon"]');
  if (!icon) { icon = document.createElement("link"); icon.rel = "icon"; document.head.appendChild(icon); }
  icon.href = branding.logoUrl;
}
