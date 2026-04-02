import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { CenteredFooter } from '@/features/landing/CenteredFooter';
import { Section } from '@/features/landing/Section';
import { AppConfig } from '@/utils/AppConfig';

import { Logo } from './Logo';

export const Footer = () => {
  const t = useTranslations('Footer');

  return (
    <div id="footer">
      <Section className="pb-16 pt-0">
        <CenteredFooter
          logo={<Logo />}
          name={AppConfig.name}
          iconList={null}
          legalLinks={(
            <>
              <li>
                <span className="opacity-60">{t('terms_of_service')}</span>
              </li>
              <li>
                <span className="opacity-60">{t('privacy_policy')}</span>
              </li>
            </>
          )}
        >
          <li>
            <Link href="#features">{t('product')}</Link>
          </li>

          <li>
            <Link href="#process">{t('docs')}</Link>
          </li>

          <li>
            <Link href="#scenarios">{t('community')}</Link>
          </li>

          <li>
            <Link href="#footer">{t('company')}</Link>
          </li>
        </CenteredFooter>
      </Section>
    </div>
  );
};
