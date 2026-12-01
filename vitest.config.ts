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
        'src/lib/emergency.ts',
        'src/services/geo.ts',
        'src/pages/SafetyModePage.tsx',
        'src/components/domain/SafetyStatusCard.tsx',
        'src/components/domain/EmergencyContactsManager.tsx',
      ],
    },
  },
});
