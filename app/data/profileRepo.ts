import type { Tables } from '~/types/database.types'

export const useProfileRepo = () => {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()

  const fetchProfile = async (userId: string): Promise<Tables<'profiles'> | null> => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    return data ?? null
  }

  // Log usage and increment the counter, exactly as the original composable did.
  const consumeQuota = async (userId: string, tool: string, isPremium: boolean): Promise<void> => {
    await supabase.from('usage_logs').insert({
      user_id: userId,
      tool,
      is_premium: isPremium,
    })

    const profile = await fetchProfile(userId)
    if (!profile) return

    const update = isPremium
      ? { premium_credits_used: profile.premium_credits_used + 1 }
      : { basic_quotas_used: profile.basic_quotas_used + 1 }
    await supabase.from('profiles').update(update).eq('id', userId)
  }

  return { fetchProfile, consumeQuota }
}
