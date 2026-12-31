'use client';

import { useState } from 'react';
import {
  compareEclipseLunations,
  type EclipseLunation,
} from '../lib/eclipse-lunations';
import { useI18n } from '../lib/i18n/provider';
import { utcOffsetLabel } from '../lib/observer-time';

const lunationLabels = [
  ['previous', '前一次新月'],
  ['selected', '对应新月'],
  ['next', '后一次新月'],
] as const;

export default function EclipseLunationComparison({
  peak,
  utcOffset,
  format,
}: {
  peak: number;
  utcOffset: number;
  format: (time: number) => string;
}) {
  const { t } = useI18n();
  const [comparison, setComparison] = useState<
    ReturnType<typeof compareEclipseLunations> | undefined
  >();

  return (
    <details className="eclipse-lunations">
      <summary
        onClick={() => {
          if (comparison === undefined)
            setComparison(compareEclipseLunations(peak));
        }}
      >
        {t('与相邻新月比较')}
      </summary>
      {comparison === null && <p>{t('未找到可比较的新月。')}</p>}
      {comparison && (
        <>
          <ul className="eclipse-lunation-list">
            {lunationLabels.map(([key, label]) => (
              <li key={key}>
                <strong>{t(label)}</strong>
                <LunationFacts
                  lunation={comparison[key]}
                  utcOffset={utcOffset}
                  format={format}
                />
              </li>
            ))}
          </ul>
          <p>
            {t(
              '新月发生于日月地心黄经相等时。黄纬以当日真黄道为基准，正值在北，负值在南。全球日食按食甚与新月相距不超过 24 小时匹配。',
            )}
          </p>
          <p>
            {t(
              '月球轨道倾斜，新月时往往从太阳以北或以南经过。是否发生日食还取决于日月的视大小与月球影子能否到达地球。全球有日食时，当地可见性以该地点的日食详情为准。',
            )}
          </p>
          <p>
            {t('请勿用模拟时刻判断何时可以摘下日食眼镜。')}{' '}
            <a
              href="https://science.nasa.gov/eclipses/safety/"
              target="_blank"
              rel="noreferrer"
            >
              {t('观测安全')}
            </a>
          </p>
        </>
      )}
    </details>
  );
}

function LunationFacts({
  lunation,
  utcOffset,
  format,
}: {
  lunation: EclipseLunation;
  utcOffset: number;
  format: (time: number) => string;
}) {
  const { t, locale } = useI18n();
  if (lunation.status !== 'found') {
    return (
      <span>
        {t(
          lunation.status === 'outside'
            ? '新月超出模拟日期范围。'
            : '未找到可比较的新月。',
        )}
      </span>
    );
  }

  const iso = new Date(lunation.time).toISOString();
  const utc = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone: 'UTC',
  }).format(lunation.time);
  const latitude = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  }).format(lunation.latitude);
  return (
    <>
      {utcOffset !== 0 && (
        <time dateTime={iso}>
          {format(lunation.time)} ({utcOffsetLabel(utcOffset)})
        </time>
      )}
      <time dateTime={iso}>{utc} (UTC)</time>
      <span>{t('地心月球黄纬 {{latitude}}°', { latitude })}</span>
      <span>
        {lunation.eclipse
          ? t('全球有日食（{{kind}}）', { kind: t(lunation.eclipse) })
          : t('全球无日食')}
      </span>
    </>
  );
}
