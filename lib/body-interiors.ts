// Outside in. Radii are for the illustration, with thin layers enlarged for picking.
// Reference for each body: https://science.nasa.gov/<body>/facts/ (Moon uses /moon/).
export type InteriorLayer = {
  name: string;
  description: string;
  radius: number;
  color: string;
};

function layer(
  name: string,
  description: string,
  radius: number,
  color: string,
): InteriorLayer {
  return { name, description, radius, color };
}

const rockyMantle = layer(
  '岩石幔',
  '高温岩石包围金属核，将内部热量向外传递。',
  0.89,
  '#e47545',
);
const solidCore = layer(
  '固态内核',
  '中心的铁在巨大压力下保持固态。',
  0.23,
  '#ffe69a',
);
const gasEnvelope = layer(
  '氢氦包层',
  '云层下方的氢随深度增加逐渐变为致密流体。',
  1,
  '#e7b887',
);
const metallicHydrogen = layer(
  '金属氢层',
  '高压使氢能够导电。流动的金属氢有助于产生磁场。',
  0.74,
  '#62bacb',
);
const iceGiantLayers = [
  layer(
    '高压流体层',
    '水、氨和甲烷等物质在深处形成炽热致密的流体。',
    0.75,
    '#428ac8',
  ),
  layer(
    '岩石核',
    '模型推测中心有一个较小的岩石核，成分尚不确定。',
    0.3,
    '#ffbe76',
  ),
];

const interiors: Record<string, InteriorLayer[]> = {
  sun: [
    layer(
      '光球',
      '我们看到的日面就在这里，大部分阳光从这里射向太空。',
      1,
      '#ffb343',
    ),
    layer(
      '对流区',
      '热等离子体上升，冷却后下沉，在日面形成米粒状花纹。',
      0.9,
      '#e45225',
    ),
    layer(
      '辐射区',
      '光子反复被吸收和放出，能量缓慢向外传递。',
      0.68,
      '#ff962d',
    ),
    layer(
      '日核',
      '约 1500 万摄氏度的高温下，氢聚变为氦并释放能量。',
      0.25,
      '#fff2ae',
    ),
  ],
  mercury: [
    layer(
      '岩石壳',
      '撞击留下盆地，行星冷却收缩又让地表隆起成陡崖。',
      1,
      '#b5b1ac',
    ),
    rockyMantle,
    layer(
      '金属核',
      '巨大的金属核半径约为水星半径的 85%，其中一部分可能是液态。',
      0.75,
      '#ffc064',
    ),
  ],
  venus: [
    layer(
      '大气层',
      '浓密的二氧化碳大气留住热量，硫酸云遮住地表。',
      1,
      '#f0cb83',
    ),
    layer('岩石壳', '薄薄的岩石外壳上分布着广阔的火山平原。', 0.91, '#af7056'),
    { ...rockyMantle, radius: 0.81 },
    layer(
      '铁核',
      '金星可能有与地核大小相近的铁核，其物态仍不明确。',
      0.48,
      '#ffd17a',
    ),
  ],
  earth: [
    layer('地壳', '大陆地壳通常比海洋地壳厚，两者都随板块移动。', 1, '#76bce6'),
    layer(
      '地幔',
      '地幔厚约 2900 公里。大部分岩石呈固态，却能在漫长的时间里缓慢流动。',
      0.91,
      '#dc6139',
    ),
    layer(
      '液态外核',
      '液态铁镍的流动产生电流，维持地球磁场。',
      0.55,
      '#ffad36',
    ),
    solidCore,
  ],
  mars: [
    layer('岩石壳', '地表尘埃中的氧化铁让火星呈现红色。', 1, '#dd976f'),
    rockyMantle,
    layer('金属核', '致密的核心富含铁，也含有镍和硫。', 0.51, '#ffcc69'),
  ],
  jupiter: [
    gasEnvelope,
    metallicHydrogen,
    layer(
      '弥散核',
      '朱诺号的测量表明，重元素可能与金属氢混合，核的边界并不清晰。',
      0.42,
      '#ffa169',
    ),
  ],
  saturn: [
    { ...gasEnvelope, color: '#ecd29d' },
    metallicHydrogen,
    layer(
      '富重元素核',
      '岩石和金属可能与氢、氦混合，形成逐渐过渡的核心。',
      0.37,
      '#efa16a',
    ),
  ],
  uranus: [
    layer(
      '大气层',
      '大气以氢和氦为主，甲烷吸收红光，使天王星呈蓝绿色。',
      1,
      '#8fdfdf',
    ),
    ...iceGiantLayers,
  ],
  neptune: [
    layer(
      '大气层',
      '强风吹过含甲烷的云层，大气向下逐渐融入高压流体层。',
      1,
      '#97baff',
    ),
    ...iceGiantLayers,
  ],
  'moon-moon': [
    layer('月壳', '月球背面的岩石外壳通常比正面厚。', 1, '#bcbac2'),
    layer(
      '月幔',
      '月幔可能富含橄榄石和辉石，靠近月核处有部分熔融的物质。',
      0.89,
      '#c57350',
    ),
    layer(
      '液态外核',
      '约 90 公里厚的液态铁层包裹着固态内核。',
      0.35,
      '#f7ae48',
    ),
    { ...solidCore, radius: 0.21 },
  ],
};

export function interiorLayers(
  id: string,
): readonly InteriorLayer[] | undefined {
  return Object.hasOwn(interiors, id) ? interiors[id] : undefined;
}
