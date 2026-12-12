import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export default function SettingRow({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="setting-row">
      <Icon className="setting-icon" aria-hidden="true" />
      {children}
    </div>
  );
}
