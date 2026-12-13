'use client';

import { useRef, type PropsWithChildren } from 'react';
import { compactQuery, useCompactLayout } from '@/hooks/use-compact-layout';
import { DialogTitle } from './ui/dialog';
import { SheetTitle } from './ui/sheet';

// Programmatically opened popups can lose the original touch interaction.
// Focus the surface first so opening a form doesn't raise the keyboard.
export function usePanelFocus() {
  const ref = useRef<HTMLDivElement>(null);
  const compact = useCompactLayout();
  return { ref, initialFocus: compact ? ref : undefined };
}

export function dismissDistance(height: number) {
  return Math.min(96, height / 4);
}

// Only the header captures gestures. Lists, sliders and text selection below it
// keep their native scrolling and pointer behavior.
export default function PanelTitle({
  children,
  sheet = false,
  onDismiss,
}: PropsWithChildren<{
  sheet?: boolean;
  onDismiss: () => void;
}>) {
  const Title = sheet ? SheetTitle : DialogTitle;
  const drag = useRef<{ id: number; start: number; panel: HTMLElement } | null>(
    null,
  );

  function finish(id: number, end?: number) {
    const current = drag.current;
    if (!current || current.id !== id) return;
    drag.current = null;
    const { panel, start } = current;
    panel.removeAttribute('data-dragging');
    panel.style.removeProperty('--panel-offset');
    if (
      end !== undefined &&
      end - start >= dismissDistance(panel.offsetHeight)
    ) {
      onDismiss();
    }
  }

  return (
    <Title
      onPointerDown={(event) => {
        const panel = event.currentTarget.parentElement;
        if (
          !panel ||
          !event.isPrimary ||
          event.button !== 0 ||
          !window.matchMedia(compactQuery).matches
        )
          return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, start: event.clientY, panel };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (current?.id !== event.pointerId) return;
        current.panel.setAttribute('data-dragging', '');
        current.panel.style.setProperty(
          '--panel-offset',
          `${Math.max(0, event.clientY - current.start)}px`,
        );
      }}
      onPointerUp={(event) => finish(event.pointerId, event.clientY)}
      onLostPointerCapture={(event) => finish(event.pointerId)}
    >
      {children}
    </Title>
  );
}
