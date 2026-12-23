// src/utils/offerPricing.js - Pure offer schedule & reward evaluation helpers shared by PricingContext and OfferFormSheet

export function isOfferScheduleLive(offer) {
  if (!offer || !offer.isActive) return false;
  const now = new Date();
  if (offer.startDate && new Date(offer.startDate) > now) return false;
  if (offer.endDate && new Date(offer.endDate) < now) return false;

  if (offer.daysOfWeek && offer.daysOfWeek.length > 0) {
    if (!offer.daysOfWeek.includes(now.getDay())) return false;
  }

  if (offer.startTime && offer.endTime) {
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (currentTimeStr < offer.startTime || currentTimeStr > offer.endTime) {
      return false;
    }
  }
  return true;
}

export function computeOfferBenefit(offer, basePrice, billedMinutes) {
  const minDur = Math.max(0, Number(offer.minDuration) || 0);
  const multiplier =
    offer.repeatPerBlock && minDur > 0
      ? Math.max(1, Math.floor(Number(billedMinutes) / minDur))
      : 1;

  let discountAmount = 0;
  const val = Math.max(0, Number(offer.discountValue) || 0);
  if (offer.discountType === 'percentage' && val > 0) {
    discountAmount = Math.round((basePrice * Math.min(100, val)) / 100);
  } else if (offer.discountType === 'flat' && val > 0) {
    discountAmount = Math.round(val * multiplier);
  }
  discountAmount = Math.min(basePrice, Math.max(0, discountAmount));

  const bonusMinutes = Math.max(0, Math.round((Number(offer.bonusMinutes) || 0) * multiplier));
  const finalPrice = Math.max(0, basePrice - discountAmount);

  const perMinValue = billedMinutes > 0 && basePrice > 0 ? basePrice / billedMinutes : 3;
  const specificityBoost = offer.applicableModes && offer.applicableModes.length > 0 ? 5 : 0;
  const score = discountAmount + bonusMinutes * perMinValue + specificityBoost;

  return {
    offer,
    multiplier,
    discountAmount,
    bonusMinutes,
    finalPrice,
    totalMinutes: (Number(billedMinutes) || 0) + bonusMinutes,
    score,
  };
}
