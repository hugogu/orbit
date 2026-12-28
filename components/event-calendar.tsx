'use client';

import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { CalendarPlus, Download, Share2 } from 'lucide-react';
import {
  calendarFile,
  googleCalendarUrl,
  type CalendarLabels,
  type CalendarEntry,
} from '../lib/event-calendar';
import { useI18n } from '../lib/i18n/provider';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

function downloadCalendar(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/calendar;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function shareCalendar(entry: CalendarEntry) {
  const text = calendarFile([entry]);
  try {
    const file = new File([text], entry.filename, { type: 'text/calendar' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (error) {
    if ((error as Error).name === 'AbortError') return;
  }
  downloadCalendar(text, entry.filename);
}

export function CalendarMenu({
  entry,
  labels,
  showLabel = false,
}: {
  entry: CalendarEntry | null;
  labels: CalendarLabels;
  showLabel?: boolean;
}) {
  if (!entry) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={
          showLabel
            ? 'seo-secondary-action'
            : 'secondary-action sky-event-calendar'
        }
        aria-label={labels.add}
        title={labels.add}
      >
        <CalendarPlus size={17} aria-hidden="true" />
        {showLabel && labels.add}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-max max-w-[calc(100vw-24px)] [&_[role=menuitem]]:min-h-11"
      >
        <DropdownMenuItem
          onClick={() =>
            window.open(
              googleCalendarUrl(entry),
              '_blank',
              'noopener,noreferrer',
            )
          }
        >
          <CalendarPlus aria-hidden="true" />
          {labels.google}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void shareCalendar(entry)}>
          <Share2 aria-hidden="true" />
          {labels.share}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            downloadCalendar(calendarFile([entry]), entry.filename)
          }
        >
          <Download aria-hidden="true" />
          {labels.download}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const CalendarBatchTarget = createContext<
  HTMLElement | null | undefined
>(undefined);

export function CalendarBatch({
  entries,
  filename,
}: {
  entries: (CalendarEntry | null)[];
  filename: string;
}) {
  const { t } = useI18n();
  const target = useContext(CalendarBatchTarget);
  const valid = entries.filter((entry) => entry !== null);
  if (!valid.length) return null;
  const button = (
    <div className="sky-event-batch">
      <button
        type="button"
        className="secondary-action"
        onClick={() => downloadCalendar(calendarFile(valid), filename)}
      >
        <Download size={16} aria-hidden="true" />
        {t('下载全部（{{count}}）', { count: valid.length })}
      </button>
    </div>
  );
  return target === undefined
    ? button
    : target
      ? createPortal(button, target)
      : null;
}
