<template>
  <div class="min-h-[80vh] flex items-center justify-center">
    <div class="text-center">
      <div class="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Icon name="lucide:loader-circle" class="w-6 h-6 text-primary-500 animate-spin" />
      </div>
      <p class="text-gray-600">Signing you in...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const user = useSupabaseUser()
const router = useRouter()

// Watch for the user session to be established after OAuth callback
watch(user, (newUser) => {
  if (newUser) {
    router.push('/dashboard')
  }
}, { immediate: true })

// Fallback: if user is already set on mount (email/password sign-in)
onMounted(() => {
  if (user.value) {
    router.push('/dashboard')
  }
})
</script>
