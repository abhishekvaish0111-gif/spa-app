// Subscription plans. Amounts are in the smallest currency unit (paise for INR).
export const PLANS = {
  professional: {
    id: 'professional',
    name: 'Professional',
    monthly: { amount: 499900, label: '₹4,999 / month' }, // 4999.00 INR
    yearly: { amount: 4999900, label: '₹49,999 / year' }, // ~2 months free
    features: [
      'AI receptionist (Hindi + English)',
      'Unlimited leads & customers',
      'WhatsApp automation',
      'Analytics dashboard',
      'White-label branding',
    ],
  },
};

export const PLAN_LIST = Object.values(PLANS);
