import { useTranslations } from 'next-intl';
import React from 'react';

export const CenteredFooter = (props: {
  logo: React.ReactNode;
  name: string;
  iconList: React.ReactNode;
  legalLinks: React.ReactNode;
  children: React.ReactNode;
}) => {
  const t = useTranslations('Footer');

  return (
    <div className="flex flex-col items-center text-center">
      {props.logo}

      <ul className="mt-4 flex gap-x-8 text-lg max-sm:flex-col [&_a:hover]:opacity-100 [&_a]:opacity-60">
        {props.children}
      </ul>

      {props.iconList && (
        <ul className="mt-4 flex flex-row gap-x-5 text-muted-foreground [&_svg:hover]:text-primary [&_svg:hover]:opacity-100 [&_svg]:size-5 [&_svg]:fill-current [&_svg]:opacity-60">
          {props.iconList}
        </ul>
      )}

      <div className="mt-6 flex w-full items-center justify-between gap-x-4 gap-y-2 border-t pt-4 text-sm text-muted-foreground max-md:flex-col max-md:items-start max-md:text-left">
        <p className="m-0 leading-6">
          {t('footer_text', {
            year: 2026,
            name: props.name,
          })}
        </p>

        <ul className="flex gap-x-4 text-sm font-medium [&_a:hover]:opacity-100 [&_a]:opacity-60">
          {props.legalLinks}
        </ul>
      </div>
    </div>
  );
};
