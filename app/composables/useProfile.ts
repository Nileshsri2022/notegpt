import type { Tables } from '~/types/database.types'
import { canUseQuota } from '~/domain/quota'
import { useProfileRepo } from '~/data/profileRepo'

export const useProfile = () => {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()
  const { fetchProfile: repoFetch, consumeQuota: repoConsume } = useProfileRepo()
  const profile = useState<Tables<'profiles'> | null>('profile', () => null)

  const fetchProfile = async () => {
    if (!user.value) {
      profile.value = null
      return
    }
    profile.value = await repoFetch(user.value.id)
  }

  const hasQuota = computed(() =>
    profile.value ? canUseQuota(profile.value.plan, profile.value.basic_quotas_used, profile.value.basic_quotas_limit) : false
  )

  const hasPremiumQuota = computed(() =>
    profile.value ? canUseQuota(profile.value.plan, profile.value.premium_credits_used, profile.value.premium_credits_limit) : false
  )

  const remainingQuota = computed(() => {
    if (!profile.value) return 0
    if (profile.value.plan === 'unlimited') return Infinity
    return profile.value.basic_quotas_limit - profile.value.basic_quotas_used
  })

  const remainingPremiumQuota = computed(() => {
    if (!profile.value) return 0
    if (profile.value.plan === 'unlimited') return Infinity
    return profile.value.premium_credits_limit - profile.value.premium_credits_used
  })

  /**
   * Consume quota for a tool usage.
   * Returns true if quota was available and consumed, false otherwise.
   */
  const consumeQuota = async (tool: string, isPremium = false): Promise<boolean> => {
    if (!user.value || !profile.value) return false

    if (!hasQuota.value && !isPremium) return false
    if (!hasPremiumQuota.value && isPremium) return false

    await repoConsume(user.value.id, tool, isPremium)
    await fetchProfile()
    return true
  }

  // Legacy alias
  const useQuota = consumeQuota

  // Auto-fetch on user change
  watch(user, () => fetchProfile(), { immediate: true })

  return {
    profile,
    hasQuota,
    hasPremiumQuota,
    remainingQuota,
    remainingPremiumQuota,
    fetchProfile,
    consumeQuota,
    useQuota,
  }
}
