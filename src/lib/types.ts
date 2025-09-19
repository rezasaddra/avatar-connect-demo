import { ReactNode } from 'react';

export interface NavItem {
  label: string;
  icon: ReactNode;
  ariaLabel: string;
  content: ReactNode;
  showAvatarPanel?: boolean;
  path?: string;
}
