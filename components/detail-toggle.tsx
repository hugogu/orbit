'use client';

import ConceptHint from './concept-hint';

export function DetailToggle({ label, hint }: { label: string; hint: string }) {
  return (
    <summary
      className="detail-toggle"
      onClick={(event) => {
        if ((event.target as Element).closest('.concept-hint'))
          event.preventDefault();
      }}
    >
      <span className="concept-heading">
        {label}
        <ConceptHint label={hint} />
      </span>
    </summary>
  );
}
