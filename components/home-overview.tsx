import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import { languages } from '../lib/i18n/languages';
import {
  bodiesIndexPath,
  homePath,
  seoLocales,
  structuresIndexPath,
} from '../lib/seo';

export default function HomeOverview() {
  const { locale, t } = useI18n();

  return (
    <section
      className="observatory-overview"
      id="observatory-overview"
      aria-labelledby="observatory-title"
      tabIndex={-1}
    >
      <h1 id="observatory-title">{t('太阳系观测台')}</h1>
      <p>
        {t('在三维太阳系中探索行星、卫星、小行星和彗星。选择天体跟随它运行，暂停或跳转日期，比较不同时刻的轨道和天体位置。')}
      </p>
      <p>
        {t('模拟时钟以 UTC 为准，支持 1700 至 2200 年。可分别调整天体大小与距离的显示比例，也可以从地表视角查看指定地点的天空。')}
      </p>
      <div className="observatory-overview-links">
        <a href={bodiesIndexPath(locale)}>
          {t('天体档案')}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a href={structuresIndexPath(locale)}>
          {t('太阳系结构')}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <details>
        <summary>{t('语言')}</summary>
        <ul className="observatory-language-links">
          {seoLocales.map((item) => (
            <li key={item}>
              <a href={homePath(item)} lang={languages[item].intl}>
                {languages[item].name}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
