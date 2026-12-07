import React, { useEffect, useState } from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  snapPoints?: Array<number | string>;
  initialSnapPoint?: number | string;
  children: React.ReactNode;
  className?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onOpenChange,
  title,
  description,
  snapPoints,
  initialSnapPoint,
  children,
  className,
}) => {
  const { t, dir } = useI18n();
  const [snap, setSnap] = useState<number | string | null>(
    () => initialSnapPoint ?? snapPoints?.[0] ?? null
  );

  useEffect(() => {
    if (open && snapPoints && snapPoints.length > 0) {
      setSnap(initialSnapPoint ?? snapPoints[0]);
    }
  }, [open, initialSnapPoint, snapPoints]);

  const snapProps = snapPoints
    ? { snapPoints, activeSnapPoint: snap, setActiveSnapPoint: setSnap }
    : {};

  const snapSizingClass = !snapPoints
    ? 'max-h-[88dvh]'
    : snap === 0.5
      ? 'h-[100dvh] pb-[50dvh]'
      : snap === 0.9
        ? 'h-[100dvh] pb-[10dvh]'
        : 'h-[100dvh] pb-[calc(100dvh-160px)]';

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} {...snapProps}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-[#0B0820]/55 backdrop-blur-[2px]" />
        <Drawer.Content
          dir={dir}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-[430px] flex-col rounded-t-[var(--radius-sheet)] border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)] outline-none',
            snapSizingClass,
            className
          )}
        >
          <div
            className={cn(
              'mx-auto h-1.5 w-11 shrink-0 rounded-full bg-[var(--border-strong)]',
              snapPoints ? 'mt-2' : 'mt-3'
            )}
          />
          <div
            className={cn(
              'flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5',
              snapPoints ? 'pb-2 pt-2' : 'pb-3 pt-4'
            )}
          >
            <div className="min-w-0 flex-1 text-start">
              <Drawer.Title className="font-display text-[1.125rem] font-bold leading-snug text-[var(--text-primary)]">
                {title}
              </Drawer.Title>
              {description ? (
                <Drawer.Description
                  className={cn(
                    'text-[var(--text-secondary)]',
                    snapPoints ? 'mt-0.5 text-[0.8125rem] leading-snug' : 'mt-1 text-[0.9375rem]'
                  )}
                >
                  {description}
                </Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">{title}</Drawer.Description>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={t('common.close')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div
            className={cn(
              'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]',
              snapPoints ? 'py-2.5' : 'py-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]'
            )}
          >
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
