// Pure quota rules — no Vue, no Supabase. Testable in isolation.
export const isUnlimited = (plan: string) => plan === 'unlimited'

export const canUseQuota = (plan: string, used: number, limit: number) =>
  isUnlimited(plan) || used < limit
