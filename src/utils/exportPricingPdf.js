// src/utils/exportPricingPdf.js - Generates a clean, customer-ready A4 PDF Rate Card (with mobile share sheet + direct download)
import { formatMinutes } from "../components/ui/PriceCalculator";

const MODE_LABELS = {
  Single: { title: "Single Player", subtitle: "1 Player Setup", players: 1 },
  Dual: { title: "Dual Mode", subtitle: "2 Players · Co-op / VS", players: 2 },
  Triple: { title: "Triple Mode", subtitle: "3 Players · Squad", players: 3 },
  Big: { title: "Squad / Big Mode", subtitle: "Up to 4 Players", players: 4 },
  SimDrive: {
    title: "SimDrive Rig",
    subtitle: "Logitech G923 Racing Wheel",
    players: 1,
    note: "Solo sessions are private. Shared turns add Rs. 20 / extra player.",
  },
  "GTA 6": {
    title: "GTA 6",
    subtitle: "1 Player · Dedicated PS5 (18+)",
    players: 1,
    isGta6: true,
    note: "18+ ONLY: Strictly for players aged 18+. Age verification at counter.",
  },
};

function fmtRs(val) {
  const n = Math.round(Number(val) || 0);
  return `Rs. ${n.toLocaleString("en-IN")}`;
}

async function loadLogoAsDataUrl(url) {
  try {
    if (!url || /\.svg(\?|$)/i.test(url) || url.startsWith("data:image/svg")) {
      return null;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 128;
    canvas.height = img.naturalHeight || 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function exportRatesAsPdf({
  modeKeys = [],
  getTiers,
  activeOffers = [],
  calculateSessionPricing = null,
  appName = "THE GRID",
  logoUrl = "/logo.png",
  action = "download", // "download" | "share"
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;

  // Deep obsidian editorial background
  doc.setFillColor(5, 7, 14);
  doc.rect(0, 0, pageW, pageH, "F");

  // Top cyan accent bar
  doc.setFillColor(0, 246, 255);
  doc.rect(0, 0, pageW, 1.4, "F");

  // Header
  const logoData = await loadLogoAsDataUrl(logoUrl);
  let titleX = margin;
  if (logoData) {
    try {
      doc.addImage(logoData, "PNG", margin, 11, 11, 11);
      titleX = margin + 15;
    } catch {
      titleX = margin;
    }
  }

  doc.setTextColor(248, 250, 252);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(`${appName.toUpperCase()} | RATE CARD`, titleX, 16.5);

  doc.setTextColor(142, 155, 174);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Console Gaming & SimDrive Pricing", titleX, 22);

  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  doc.setFontSize(8.5);
  doc.text(`Updated ${dateStr}`, pageW - margin, 16.5, { align: "right" });

  // Divider line
  doc.setDrawColor(28, 36, 54);
  doc.setLineWidth(0.35);
  doc.line(margin, 27, pageW - margin, 27);

  // 2-Column Mode Cards Layout
  const colGap = 6;
  const cardW = (contentW - colGap) / 2;
  let yCursor = 33;

  // Optional Active Offers Banner Strip
  if (activeOffers && activeOffers.length > 0) {
    const offerSummary = activeOffers
      .map((o) => {
        const perks = [];
        if (o.discountType === "flat" && o.discountValue > 0)
          perks.push(`Rs.${o.discountValue} OFF`);
        if (o.discountType === "percentage" && o.discountValue > 0)
          perks.push(`${o.discountValue}% OFF`);
        if (Number(o.bonusMinutes) > 0) perks.push(`+${o.bonusMinutes}m FREE`);
        return `${o.title} (${perks.join(" + ")})`;
      })
      .join("  |  ");

    doc.setFillColor(10, 26, 22);
    doc.setDrawColor(0, 200, 115);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, yCursor, contentW, 10, 2.2, 2.2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(0, 255, 135);
    doc.text("OFFERS:", margin + 3.5, yCursor + 6.3);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(235, 245, 240);
    const trimmed = doc.splitTextToSize(offerSummary, contentW - 24)[0] || offerSummary;
    doc.text(trimmed, margin + 20, yCursor + 6.3);

    yCursor += 14.5;
  }

  const pairs = [];
  for (let i = 0; i < modeKeys.length; i += 2) {
    pairs.push(modeKeys.slice(i, i + 2));
  }

  for (const row of pairs) {
    // Compute row height based on tallest card in pair
    const heights = row.map((modeKey) => {
      const sessions = getTiers(modeKey, false);
      const extensions = getTiers(modeKey, true);
      const meta = MODE_LABELS[modeKey] || {};
      let h = 18; // header
      if (sessions.length) h += 7 + sessions.length * 6.2;
      if (extensions.length) h += 8 + extensions.length * 6.2;
      if (meta.note) h += 12;
      return Math.max(46, h + 5);
    });
    const rowH = Math.max(...heights);

    // Page break guard if needed
    if (yCursor + rowH > pageH - 22) {
      doc.addPage();
      doc.setFillColor(5, 7, 14);
      doc.rect(0, 0, pageW, pageH, "F");
      yCursor = 16;
    }

    row.forEach((modeKey, colIdx) => {
      const x = margin + colIdx * (cardW + colGap);
      const meta = MODE_LABELS[modeKey] || {
        title: modeKey,
        subtitle: "Custom Setup",
        players: 1,
      };
      const isGta6 = Boolean(meta.isGta6);

      // Card surface
      doc.setFillColor(11, 14, 23);
      if (isGta6) {
        doc.setDrawColor(192, 132, 252);
      } else {
        doc.setDrawColor(32, 41, 61);
      }
      doc.setLineWidth(0.35);
      doc.roundedRect(x, yCursor, cardW, rowH, 3.2, 3.2, "FD");

      // Card Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11.5);
      doc.setTextColor(248, 250, 252);
      doc.text(meta.title, x + 5, yCursor + 7.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(142, 155, 174);
      doc.text(meta.subtitle, x + 5, yCursor + 12);

      // Right pill (18+ or Players)
      const pillText = isGta6 ? "18+ ONLY" : `${meta.players}P`;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      if (isGta6) {
        doc.setTextColor(255, 80, 120);
      } else {
        doc.setTextColor(0, 246, 255);
      }
      doc.text(pillText, x + cardW - 5, yCursor + 7.5, { align: "right" });

      // Header hairline
      doc.setDrawColor(28, 36, 54);
      doc.line(x + 5, yCursor + 14.5, x + cardW - 5, yCursor + 14.5);

      let innerY = yCursor + 20;

      const drawGroup = (label, tiers, isExtension) => {
        if (!tiers.length) return;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(142, 155, 174);
        doc.text(label.toUpperCase(), x + 5, innerY);
        innerY += 5;

        tiers.forEach((t, idx) => {
          const evalRes = calculateSessionPricing
            ? calculateSessionPricing(modeKey, t.minutes, isExtension)
            : null;
          const displayPrice = evalRes?.hasDiscount ? evalRes.finalPrice : t.price;
          const bonusTag = evalRes?.hasBonusTime ? ` (+${evalRes.bonusMinutes}m free)` : "";

          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(235, 240, 248);
          doc.text(`${formatMinutes(t.minutes)}${bonusTag}`, x + 5, innerY);

          doc.setFont("helvetica", "bold");
          if (isGta6) {
            doc.setTextColor(232, 121, 249);
          } else {
            doc.setTextColor(0, 255, 135);
          }
          const priceStr = evalRes?.hasDiscount
            ? `${fmtRs(t.price)} -> ${fmtRs(displayPrice)}`
            : fmtRs(displayPrice);
          const perPlayerSuffix =
            meta.players > 1
              ? ` (${fmtRs(Math.round(displayPrice / meta.players))}/p)`
              : "";
          doc.text(`${priceStr}${perPlayerSuffix}`, x + cardW - 5, innerY, {
            align: "right",
          });

          if (idx < tiers.length - 1) {
            doc.setDrawColor(22, 28, 44);
            doc.line(x + 5, innerY + 1.8, x + cardW - 5, innerY + 1.8);
          }
          innerY += 6.2;
        });

        innerY += 2.5;
      };

      drawGroup("Standard Sessions", getTiers(modeKey, false), false);
      drawGroup("Extensions", getTiers(modeKey, true), true);

      if (meta.note) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.2);
        if (isGta6) {
          doc.setTextColor(255, 110, 140);
        } else {
          doc.setTextColor(251, 191, 36);
        }
        const wrapped = doc.splitTextToSize(meta.note, cardW - 10);
        doc.text(wrapped, x + 5, yCursor + rowH - 7.5);
      }
    });

    yCursor += rowH + 5;
  }

  // Footer
  doc.setDrawColor(28, 36, 54);
  doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(142, 155, 174);
  doc.text(
    `${appName} · Rates subject to availability · Walk-ins & Pre-bookings welcome`,
    pageW / 2,
    pageH - 8.5,
    { align: "center" }
  );

  const fileName = `${appName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-rates.pdf`;

  if (action === "share") {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        const blob = doc.output("blob");
        const file = new File([blob], fileName, { type: "application/pdf" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${appName} | Rate Card`,
            text: `Check out our latest gaming rates at ${appName}`,
            files: [file],
          });
          return "shared";
        }
      } catch (err) {
        if (err?.name === "AbortError") return "cancelled";
        // Fallback to download below if share failed
      }
    }
    doc.save(fileName);
    return "shared_fallback_downloaded";
  }

  doc.save(fileName);
  return "downloaded";
}
