import { unstable_setRequestLocale } from 'next-intl/server';

import { RundownGenerator } from '@/features/generator/RundownGenerator';

export const metadata = {
  title: 'Rundown 生成器',
  description: '填写直播信息，预览 AI 直播 Rundown 的生成结果骨架。',
};

const GeneratorPage = (props: { params: { locale: string } }) => {
  unstable_setRequestLocale(props.params.locale);

  return <RundownGenerator />;
};

export default GeneratorPage;
