// src/context/PricingContext.jsx - Dynamic rate matrix, offer evaluator, and live pricing_updated Socket sync
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { pricingService } from '../services/pricingService';
import { useSocket } from './SocketContext';
import { notify } from '../utils/toastController';
import { isOfferScheduleLive, computeOfferBenefit } from '../utils/offerPricing';

const PricingContext = createContext(null);

const DEFAULT_MATRIX = {
  Single: {
    sessions: { 15: 50, 30: 90, 60: 160 },
    extensions: { 15: 50, 30: 80, 60: 130 },
  },
  Dual: {
    sessions: { 15: 80, 30: 140, 60: 250 },
    extensions: { 15: 80, 30: 120, 60: 190 },
  },
  Triple: {
    sessions: { 15: 100, 30: 180, 60: 310 },
    extensions: { 15: 100, 30: 160, 60: 270 },
  },
  Big: {
    sessions: { 15: 120, 30: 220, 60: 380 },
    extensions: { 15: 120, 30: 200, 60: 340 },
  },
  SimDrive: {
    sessions: { 15: 90, 30: 170, 60: 290 },
    extensions: { 15: 80, 30: 150, 60: 260 },
  },
  'GTA 6': {
    sessions: { 30: 150, 60: 250 },
    extensions: { 30: 130, 60: 230 },
  },
};

function normalizeModeKey(mode) {
  if (!mode) return 'Single';
  if (mode === 'GTA6_Launch' || mode === 'GTA6' || mode === 'GTA 6') return 'GTA 6';
  return mode;
}

function normalizeIncomingMatrix(rawMatrix) {
  if (!rawMatrix) return DEFAULT_MATRIX;
  const copy = { ...DEFAULT_MATRIX, ...rawMatrix };
  if (copy.GTA6_Launch) {
    if (!copy['GTA 6'] || !rawMatrix['GTA 6']) {
      copy['GTA 6'] = copy.GTA6_Launch;
    }
    delete copy.GTA6_Launch;
  }
  if (!copy['GTA 6']) {
    copy['GTA 6'] = DEFAULT_MATRIX['GTA 6'];
  }
  return copy;
}

function roundToNearest5(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.max(5, Math.round(amount / 5) * 5);
}

const MAX_CUSTOM_MINUTES = 720;
const MAX_CUSTOM_BUDGET = 5000;

export const PricingProvider = ({ children }) => {
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  const { socket } = useSocket() || {};

  const fetchPricing = useCallback(async () => {
    try {
      const data = await pricingService.getPricing();
      if (data?.matrix) {
        setMatrix(normalizeIncomingMatrix(data.matrix));
      }
      if (data?.offers) setOffers(data.offers);
    } catch (error) {
      console.error('Failed to load pricing config, using defaults', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await pricingService.getPricing();
        if (cancelled) return;
        if (data?.matrix) {
          setMatrix(normalizeIncomingMatrix(data.matrix));
        }
        if (data?.offers) setOffers(data.offers);
      } catch (error) {
        console.error('Failed to load pricing config, using defaults', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handlePricingUpdated = (data) => {
      if (data?.matrix) setMatrix(normalizeIncomingMatrix(data.matrix));
      if (data?.offers) setOffers(data.offers);
      notify.success('Pricing & offers updated live');
    };

    socket.on('pricing_updated', handlePricingUpdated);
    return () => socket.off('pricing_updated', handlePricingUpdated);
  }, [socket]);

  const isOfferActive = useCallback(
    (offer, mode, billedMinutes = 0, isExtension = false) => {
      if (!isOfferScheduleLive(offer)) return false;
      if (isExtension && !offer.applyToExtensions) return false;

      const normMode = normalizeModeKey(mode);
      if (offer.applicableModes && offer.applicableModes.length > 0) {
        const matches =
          offer.applicableModes.includes(mode) ||
          offer.applicableModes.includes(normMode) ||
          (normMode === 'GTA 6' && offer.applicableModes.includes('GTA6_Launch'));
        if (!matches) return false;
      }

      const minDur = Math.max(0, Number(offer.minDuration) || 0);
      if (minDur > 0 && Number(billedMinutes) < minDur) return false;

      return true;
    },
    []
  );

  const getActiveOffers = useCallback(() => {
    return (offers || []).filter((o) => isOfferScheduleLive(o));
  }, [offers]);

  const getTiers = useCallback(
    (mode, isExtension = false) => {
      const normMode = normalizeModeKey(mode);
      const modeObj = matrix[normMode] || matrix[mode];
      const table = modeObj?.[isExtension ? 'extensions' : 'sessions'] || {};
      return Object.entries(table)
        .map(([minutes, price]) => ({
          minutes: Number(minutes),
          price: Number(price),
        }))
        .filter((t) => t.minutes > 0 && t.price > 0)
        .sort((a, b) => a.minutes - b.minutes);
    },
    [matrix]
  );

  const evaluateOffers = useCallback(
    (mode, billedMinutes, basePrice, isExtension = false, preferredOfferId = null) => {
      const matchingOffers = (offers || [])
        .filter((o) => isOfferActive(o, mode, billedMinutes, isExtension))
        .map((o) => computeOfferBenefit(o, basePrice, billedMinutes))
        .filter((r) => r.discountAmount > 0 || r.bonusMinutes > 0)
        .sort((a, b) => b.score - a.score);

      const selected =
        preferredOfferId === 'none'
          ? null
          : preferredOfferId
          ? matchingOffers.find((m) => String(m.offer._id) === String(preferredOfferId)) ||
            matchingOffers[0] ||
            null
          : matchingOffers[0] || null;

      const discountAmount = selected ? selected.discountAmount : 0;
      const bonusMinutes = selected ? selected.bonusMinutes : 0;
      const finalPrice = selected ? selected.finalPrice : basePrice;

      return {
        basePrice,
        finalPrice,
        discountAmount,
        bonusMinutes,
        totalMinutes: (Number(billedMinutes) || 0) + bonusMinutes,
        activeOffer: selected ? selected.offer : null,
        selectedBenefit: selected,
        matchingOffers,
        hasDiscount: discountAmount > 0,
        hasBonusTime: bonusMinutes > 0,
        hasOffer: Boolean(selected),
      };
    },
    [offers, isOfferActive]
  );

  const calculateSessionPricing = useCallback(
    (mode, duration, isExtension = false, preferredOfferId = null) => {
      const category = isExtension ? 'extensions' : 'sessions';
      const normMode = normalizeModeKey(mode);
      const modePricing = matrix[normMode] || matrix[mode];
      const billedMinutes = Math.max(0, Number(duration) || 0);

      let basePrice = Number(modePricing?.[category]?.[billedMinutes]) || 0;
      if (!basePrice) {
        const tiers = getTiers(mode, isExtension);
        const exact = tiers.find((t) => t.minutes === billedMinutes);
        basePrice = exact ? exact.price : 0;
      }

      if (!basePrice) {
        return evaluateOffers(mode, billedMinutes, 0, isExtension, preferredOfferId);
      }

      return evaluateOffers(mode, billedMinutes, basePrice, isExtension, preferredOfferId);
    },
    [matrix, getTiers, evaluateOffers]
  );

  const calculateSessionCost = useCallback(
    (mode, duration, isExtension = false, preferredOfferId = null) => {
      return calculateSessionPricing(mode, duration, isExtension, preferredOfferId).finalPrice;
    },
    [calculateSessionPricing]
  );

  // Exact custom-time calculator: supports short test drives (e.g. 10 min) and any custom minute count
  const calculateCustomCost = useCallback(
    (mode, requestedMinutes, isExtension = false, preferredOfferId = null) => {
      const tiers = getTiers(mode, isExtension);
      const mins = Math.floor(Number(requestedMinutes) || 0);
      if (!tiers.length || mins <= 0) {
        return {
          minutes: 0,
          bonusMinutes: 0,
          totalMinutes: 0,
          cost: 0,
          baseCost: 0,
          discountAmount: 0,
          breakdown: [],
          requested: mins,
          activeOffer: null,
          matchingOffers: [],
          hasDiscount: false,
          hasBonusTime: false,
          hasOffer: false,
          isProRata: false,
        };
      }

      let rem = mins;
      const breakdown = [];
      let totalBaseCost = 0;
      let isProRata = false;

      const sortedDesc = [...tiers].sort((a, b) => b.minutes - a.minutes);
      for (const tier of sortedDesc) {
        if (rem >= tier.minutes) {
          const count = Math.floor(rem / tier.minutes);
          breakdown.push({ count, minutes: tier.minutes, price: tier.price, isProRata: false });
          totalBaseCost += count * tier.price;
          rem %= tier.minutes;
        }
      }

      if (rem > 0) {
        const smallestTier = tiers[0];
        const perMinRate = smallestTier.price / smallestTier.minutes;
        const partialCost = roundToNearest5(perMinRate * rem);
        breakdown.push({ count: 1, minutes: rem, price: partialCost, isProRata: true });
        totalBaseCost += partialCost;
        isProRata = true;
      }

      const offerEval = evaluateOffers(mode, mins, totalBaseCost, isExtension, preferredOfferId);

      return {
        minutes: mins,
        bonusMinutes: offerEval.bonusMinutes,
        totalMinutes: offerEval.totalMinutes,
        cost: offerEval.finalPrice,
        baseCost: totalBaseCost,
        discountAmount: offerEval.discountAmount,
        breakdown,
        requested: mins,
        activeOffer: offerEval.activeOffer,
        matchingOffers: offerEval.matchingOffers,
        hasDiscount: offerEval.hasDiscount,
        hasBonusTime: offerEval.hasBonusTime,
        hasOffer: offerEval.hasOffer,
        isProRata,
      };
    },
    [getTiers, evaluateOffers]
  );

  const calculateCustomTime = useCallback(
    (mode, budget, isExtension = false) => {
      const tiers = getTiers(mode, isExtension);
      const amt = Math.floor(Number(budget) || 0);
      if (!tiers.length || amt <= 0) {
        return { minutes: 0, cost: 0, leftover: amt, breakdown: [], isProRata: false };
      }

      let remBudget = amt;
      let totalMinutes = 0;
      const breakdown = [];
      let isProRata = false;

      const sortedDesc = [...tiers].sort((a, b) => b.price - a.price);
      for (const tier of sortedDesc) {
        if (remBudget >= tier.price) {
          const count = Math.floor(remBudget / tier.price);
          breakdown.push({ count, minutes: tier.minutes, price: tier.price, isProRata: false });
          totalMinutes += count * tier.minutes;
          remBudget %= tier.price;
        }
      }

      // Allow partial test-drive minutes for smaller budgets (e.g., Rs. 30 on Single)
      if (remBudget > 0) {
        const smallest = tiers[0];
        const perMinRate = smallest.price / smallest.minutes;
        const extraMins = Math.floor(remBudget / perMinRate);
        if (extraMins >= 1) {
          breakdown.push({
            count: 1,
            minutes: extraMins,
            price: remBudget,
            isProRata: true,
          });
          totalMinutes += extraMins;
          remBudget = 0;
          isProRata = true;
        }
      }

      return {
        minutes: totalMinutes,
        cost: amt - remBudget,
        leftover: remBudget,
        breakdown,
        isProRata,
      };
    },
    [getTiers]
  );

  return (
    <PricingContext.Provider
      value={{
        matrix,
        offers,
        loading,
        getActiveOffers,
        evaluateOffers,
        calculateSessionPricing,
        calculateSessionCost,
        calculateCustomCost,
        calculateCustomTime,
        getTiers,
        fetchPricing,
        MAX_CUSTOM_MINUTES,
        MAX_CUSTOM_BUDGET,
      }}
    >
      {children}
    </PricingContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePricing = () => {
  const context = useContext(PricingContext);
  if (!context) {
    throw new Error('usePricing must be used within a PricingProvider');
  }
  return context;
};
