'use client';

import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  locale: 'en' | 'ar';
}

export default function DisclaimerBanner({ locale: _locale }: Props) {
  const t = useTranslations('disclaimer');

  return (
    <div className="disclaimer-banner flex items-start gap-3" role="alert">
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
      <p className="text-sm leading-relaxed">{t('full')}</p>
    </div>
  );
}
