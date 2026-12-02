import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    clearMocks: true,
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'src/lib/*.ts',
        'src/services/*.ts',
        'src/i18n/index.ts',
        'src/pages/*.tsx',
        'src/components/domain/SafetyStatusCard.tsx',
        'src/components/domain/EmergencyContactsManager.tsx',
      ],
    },
  },
});
