

import { useEffect } from 'react';
import { appConfig } from '@/config';

export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} — ${appConfig.name}` : appConfig.name;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
