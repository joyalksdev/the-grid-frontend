// src/components/common/PageTitle.jsx - Lightweight Helmet-style per-route <title> manager synced with live BrandingContext
import { useEffect } from "react";
import { useBranding } from "../../context/BrandingContext";

export default function PageTitle({ title }) {
  const { appName } = useBranding();
  const brand = (appName || "The Grid").trim();
  const fullTitle = title ? `${title} | ${brand}` : `${brand} | Console`;

  useEffect(() => {
    document.title = fullTitle;
  }, [fullTitle]);

  return null;
}
