<template>
  <div class="max-w-4xl mx-auto px-4 py-8">
    <div class="text-center py-16">
      <div class="w-16 h-16 bg-teal-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Icon name="heroicons:newspaper" class="w-8 h-8 text-teal-500" />
      </div>
      <h1 class="text-2xl font-bold text-gray-900 mb-2">Article Summarizer</h1>
      <p class="text-gray-500 max-w-md mx-auto">Paste any article URL or text and get a concise AI-powered summary in seconds.</p>
      <div class="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-teal-50 text-teal-700 rounded-lg text-sm font-medium">
        <Icon name="heroicons:sparkles" class="w-4 h-4" />
        Coming Soon
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
</script>
