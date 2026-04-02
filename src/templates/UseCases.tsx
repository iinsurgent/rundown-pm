import { useTranslations } from 'next-intl';

import { Background } from '@/components/Background';
import { FeatureCard } from '@/features/landing/FeatureCard';
import { Section } from '@/features/landing/Section';

export const UseCases = () => {
  const t = useTranslations('UseCases');

  return (
    <div id="scenarios">
      <Background>
        <Section
          subtitle={t('section_subtitle')}
          title={t('section_title')}
          description={t('section_description')}
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <FeatureCard
              icon={(
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M0 0h24v24H0z" stroke="none" />
                  <rect x="4" y="5" width="16" height="14" rx="2" />
                  <path d="M8 9h8M8 13h8M8 17h5" />
                </svg>
              )}
              title={t('case1_title')}
            >
              {t('case1_description')}
            </FeatureCard>

            <FeatureCard
              icon={(
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M0 0h24v24H0z" stroke="none" />
                  <path d="M8 7a4 4 0 1 0 0 8a4 4 0 0 0 0-8" />
                  <path d="M16 9h3M18 7v4" />
                  <path d="M5 19c1.2-2 2.87-3 5-3s3.8 1 5 3" />
                </svg>
              )}
              title={t('case2_title')}
            >
              {t('case2_description')}
            </FeatureCard>

            <FeatureCard
              icon={(
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M0 0h24v24H0z" stroke="none" />
                  <path d="M7 4v4M17 4v4M4 11h16" />
                  <rect x="4" y="6" width="16" height="14" rx="2" />
                  <path d="M8 15h3M13 15h3" />
                </svg>
              )}
              title={t('case3_title')}
            >
              {t('case3_description')}
            </FeatureCard>

            <FeatureCard
              icon={(
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M0 0h24v24H0z" stroke="none" />
                  <path d="M12 5l7 4v6l-7 4l-7-4V9z" />
                  <path d="M12 12l7-3M12 12v7M12 12L5 9" />
                </svg>
              )}
              title={t('case4_title')}
            >
              {t('case4_description')}
            </FeatureCard>
          </div>
        </Section>
      </Background>
    </div>
  );
};
