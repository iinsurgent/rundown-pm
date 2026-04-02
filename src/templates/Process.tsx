import { useTranslations } from 'next-intl';

import { Section } from '@/features/landing/Section';

export const Process = () => {
  const t = useTranslations('Process');

  return (
    <div id="process">
      <Section
        subtitle={t('section_subtitle')}
        title={t('section_title')}
        description={t('section_description')}
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                01
              </div>
              <div className="text-lg font-semibold">{t('step1_title')}</div>
            </div>

            <div className="mt-4 text-muted-foreground">
              {t('step1_description')}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                02
              </div>
              <div className="text-lg font-semibold">{t('step2_title')}</div>
            </div>

            <div className="mt-4 text-muted-foreground">
              {t('step2_description')}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                03
              </div>
              <div className="text-lg font-semibold">{t('step3_title')}</div>
            </div>

            <div className="mt-4 text-muted-foreground">
              {t('step3_description')}
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
};
