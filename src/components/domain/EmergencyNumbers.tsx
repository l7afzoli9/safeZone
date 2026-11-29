import React from 'react';
import { EmergencyCallButton } from './EmergencyButton';
import { cn } from '../../lib/cn';

interface EmergencyNumbersProps {
  compact?: boolean;
  className?: string;
}

/**
 * Reusable 19 (DGSN Police) and 177 (Gendarmerie Royale) quick-call shortcut strip.
 */
export const EmergencyNumbers: React.FC<EmergencyNumbersProps> = ({
  compact = true,
  className,
}) => {
  return (
    <div className={cn('grid grid-cols-1 gap-2 sm:grid-cols-2', className)}>
      <EmergencyCallButton service="police" compact={compact} />
      <EmergencyCallButton service="gendarmerie" compact={compact} />
    </div>
  );
};
