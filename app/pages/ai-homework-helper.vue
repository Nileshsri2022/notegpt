<template>
  <div class="max-w-4xl mx-auto px-4 py-8">
    <div class="text-center py-16">
      <div class="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Icon name="heroicons:academic-cap" class="w-8 h-8 text-green-500" />
      </div>
      <h1 class="text-2xl font-bold text-gray-900 mb-2">AI Homework Helper</h1>
      <p class="text-gray-500 max-w-md mx-auto">Get step-by-step solutions to homework problems. Supports math, science, history, and more.</p>
      <div class="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
        <Icon name="heroicons:sparkles" class="w-4 h-4" />
        Coming Soon
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
</script>
