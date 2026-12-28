import type { ReactNode } from 'react';
import { ChevronDown, Eye } from 'lucide-react';
import type { PlannerTab } from '../lib/planet-events';
import SkyEventIcon from './sky-event-icon';
export { eventIcons } from './sky-event-icon';

/** Keep the date and the jump action visible while circumstances stay folded. */
export default function SkyEventRow({
  kind,
  variant,
  title,
  peak,
  timeLabel,
  viewLabel,
  visibleLabel,
  context,
  onView,
  actions,
  children,
}: {
  kind: PlannerTab;
  variant?: string;
  title: string;
  peak: number;
  timeLabel: string;
  viewLabel: string;
  visibleLabel?: string;
  context?: string;
  onView: () => void;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className={`sky-event${actions ? ' sky-event-has-actions' : ''}`}>
      <details>
        <summary className="sky-event-summary">
          <span className={`sky-event-icon sky-event-icon-${kind}`}>
            <SkyEventIcon kind={kind} variant={variant} />
          </span>
          <span className="sky-event-label">
            <span className="sky-event-heading">
              <span className="sky-event-name">{title}</span>
              {context && <span>{context}</span>}
              {visibleLabel && (
                <span className="sky-event-tag">{visibleLabel}</span>
              )}
            </span>
            <time dateTime={new Date(peak).toISOString()}>{timeLabel}</time>
          </span>
          <ChevronDown
            className="sky-event-chevron"
            size={14}
            aria-hidden="true"
          />
        </summary>
        <div className="sky-event-details">{children}</div>
      </details>
      <div className="sky-event-actions">
        {actions}
        <button
          className="secondary-action sky-event-view"
          aria-label={viewLabel}
          title={viewLabel}
          onClick={onView}
        >
          <Eye size={17} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
