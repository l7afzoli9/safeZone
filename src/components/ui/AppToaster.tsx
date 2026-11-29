import React, { useEffect } from 'react';
import { Toaster } from 'sonner';
import { useI18n } from '../../i18n';
import { useTheme } from '../../context/ThemeContext';
import { markToasterMounted } from './Toast';

export const AppToaster: React.FC = () => {
  const { dir } = useI18n();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    markToasterMounted(true);
    return () => markToasterMounted(false);
  }, []);

  return (
    <Toaster
      dir={dir}
      theme={resolvedTheme}
      position="top-center"
      closeButton
      toastOptions={{
        style: {
          background: 'var(--bg-elevated)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '14px',
          fontSize: '0.9375rem',
        },
      }}
    />
  );
};
