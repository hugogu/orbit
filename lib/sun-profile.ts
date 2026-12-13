import { SOLAR_MASS_KG } from './sandbox/physics';

export const solarAgeYears = 4.6e9;
export const solarMassApproxKg = Number(SOLAR_MASS_KG.toPrecision(3));

export const sunHighlights = [
  {
    heading: '结构与能量',
    text: '太阳核心温度约为 1,500 万摄氏度。',
  },
  {
    heading: '太阳活动',
    text: '太阳活动有大约 11 年的周期，并不是每次都严格等长。',
  },
  {
    heading: '演化与太阳系',
    text: '太阳最终会膨胀成红巨星，但这属于数十亿年后的演化。',
  },
] as const;

export function sunScaleFacts(locale: string) {
  const number = (value: number, maximumFractionDigits: number) =>
    value.toLocaleString(locale, { maximumFractionDigits });
  return [
    {
      label: '质量（约）',
      value: number(solarMassApproxKg / 1e30, 2) + ' × 10³⁰',
      unit: 'kg',
    },
    {
      label: '年龄（约）',
      value: number(solarAgeYears / 1e9, 1) + ' × 10⁹',
      unit: '年',
    },
  ];
}
