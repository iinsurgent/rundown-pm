import { ArrowRightIcon } from '@radix-ui/react-icons';
import { useTranslations } from 'next-intl';

import { badgeVariants } from '@/components/ui/badgeVariants';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { CenteredHero } from '@/features/landing/CenteredHero';
import { Section } from '@/features/landing/Section';

export const Hero = () => {
  const t = useTranslations('Hero');

  return (
    <Section className="py-36">
      <CenteredHero
        banner={(
          <div className={badgeVariants({ variant: 'outline' })}>
            {t('badge')}
          </div>
        )}
        title={t.rich('title', {
          important: chunks => (
            <span className="text-foreground underline decoration-primary/40 underline-offset-8">
              {chunks}
            </span>
          ),
        })}
        description={t('description')}
        buttons={(
          <>
            <a
              className={buttonVariants({ size: 'lg' })}
              href="/generator"
            >
              {t('primary_button')}
              <ArrowRightIcon className="ml-1 size-5" />
            </a>

            <a
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
              href="#features"
            >
              {t('secondary_button')}
            </a>
          </>
        )}
      />
    </Section>
  );
};
