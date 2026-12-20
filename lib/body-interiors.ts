// Outside in. Thin layers are enlarged for picking. The material is an
// illustration of a physical regime, not a measured color or texture.
// Sources: https://science.nasa.gov/<body>/facts/ (Moon uses /moon/),
// https://science.nasa.gov/mission/insight/science-highlights/ and
// https://www.caltech.edu/about/news/saturn-makes-waves-in-its-own-rings
export type InteriorLayer = {
  name: string;
  description: string;
  detail: string;
  material:
    | 'crust'
    | 'mantle'
    | 'metal'
    | 'liquid'
    | 'hydrogen'
    | 'cloud'
    | 'fluid'
    | 'rock'
    | 'diffuse'
    | 'convection'
    | 'plasma'
    | 'radiation'
    | 'fusion';
  radius: number;
  color: string;
};

const interiors: Record<string, InteriorLayer[]> = {
  sun: [
    {
      name: '光球',
      material: 'plasma',
      radius: 1,
      color: '#ffb343',
      description: '我们看到的日面就在这里，大部分阳光从这里射向太空。',
      detail:
        '光球厚约 400 公里，温度约 5500°C。越往外气体越稀薄，光子更容易逃逸，所以我们看到一个轮廓清楚的圆盘。',
    },
    {
      name: '对流区',
      material: 'convection',
      radius: 0.9,
      color: '#e45225',
      description: '热等离子体上升，冷却后下沉，在日面形成米粒状花纹。',
      detail:
        '在这一带，物质本身开始承担大部分热量输运。米粒中心是上升的热流，暗边是冷却后回落的等离子体。',
    },
    {
      name: '辐射区',
      material: 'radiation',
      radius: 0.68,
      color: '#ff962d',
      description: '光子反复被吸收和放出，能量缓慢向外传递。',
      detail:
        '能量每走很短一段路就会改变方向。据估算，从日核到对流区底部，这段曲折的旅程可能要十几万年。',
    },
    {
      name: '日核',
      material: 'fusion',
      radius: 0.25,
      color: '#fff2ae',
      description: '约 1500 万摄氏度的高温下，氢聚变为氦并释放能量。',
      detail:
        '中心密度约为水的 150 倍。聚变产生的氦核比原料总质量轻，少掉的质量转化为能量。',
    },
  ],
  mercury: [
    {
      name: '岩石壳',
      material: 'crust',
      radius: 1,
      color: '#b5b1ac',
      description: '撞击留下盆地，行星冷却收缩又让地表隆起成陡崖。',
      detail:
        '卡洛里盆地直径约 1550 公里。盆地记录了早期撞击，绵延数百公里的陡崖则记录了水星后来的收缩。',
    },
    {
      name: '岩石幔',
      material: 'mantle',
      radius: 0.89,
      color: '#e47545',
      description: '高温岩石包围金属核，将内部热量向外传递。',
      detail:
        '水星的岩石幔和外壳合起来仅厚约 400 公里。金属核几乎占满整个半径，留给硅酸盐岩石的空间很薄。',
    },
    {
      name: '金属核',
      material: 'metal',
      radius: 0.75,
      color: '#ffc064',
      description: '巨大的金属核半径约为水星半径的 85%，其中一部分可能是液态。',
      detail:
        '核半径约 2070 公里。如此多的金属集中在内部，解释了水星虽小，平均密度却仅次于地球。',
    },
  ],
  venus: [
    {
      name: '大气层',
      material: 'cloud',
      radius: 1,
      color: '#f0cb83',
      description: '浓密的二氧化碳大气留住热量，硫酸云遮住地表。',
      detail:
        '地面气压约为地球海平面的 93 倍，温度约 467°C。升到约 50 公里高处，气压才接近地球海平面。',
    },
    {
      name: '岩石壳',
      material: 'crust',
      radius: 0.91,
      color: '#af7056',
      description: '薄薄的岩石外壳上分布着广阔的火山平原。',
      detail:
        '雷达穿透云层，发现了平顶陡壁的“煎饼状”穹丘。黏稠熔岩流动缓慢，在喷口附近堆积，可能形成了这些地貌。',
    },
    {
      name: '岩石幔',
      material: 'mantle',
      radius: 0.81,
      color: '#e47545',
      description: '高温岩石包围金属核，将内部热量向外传递。',
      detail:
        '深处的温度和压力变化能使部分岩石熔化。岩浆沿裂缝上升，喷出后冷却成新的地表岩层。',
    },
    {
      name: '铁核',
      material: 'metal',
      radius: 0.48,
      color: '#ffd17a',
      description: '金星可能有与地核大小相近的铁核，其物态仍不明确。',
      detail:
        '金星没有像地球那样的全球内禀磁场。探测器测到的感应磁场主要来自太阳风与高层大气的相互作用。',
    },
  ],
  earth: [
    {
      name: '地壳',
      material: 'crust',
      radius: 1,
      color: '#76bce6',
      description: '大陆地壳通常比海洋地壳厚，两者都随板块移动。',
      detail:
        '大陆下方平均厚约 30 公里，深海底下可薄至约 5 公里。地壳与最上部坚硬的地幔一起构成岩石圈。',
    },
    {
      name: '地幔',
      material: 'mantle',
      radius: 0.91,
      color: '#dc6139',
      description:
        '地幔厚约 2900 公里。大部分岩石呈固态，却能在漫长的时间里缓慢流动。',
      detail:
        '较热的岩石缓慢上升，较冷、较密的板块向下沉入地幔。这种对流把深处的热量带到靠近地表的地方。',
    },
    {
      name: '液态外核',
      material: 'liquid',
      radius: 0.55,
      color: '#ffad36',
      description: '液态铁镍的流动产生电流，维持地球磁场。',
      detail:
        '外核厚约 2300 公里。地震横波无法穿过液体，地震仪记录到的横波阴影区为外核呈液态提供了证据。',
    },
    {
      name: '固态内核',
      material: 'metal',
      radius: 0.23,
      color: '#ffe69a',
      description: '中心的铁在巨大压力下保持固态。',
      detail:
        '内核半径约 1220 公里，温度可达约 5400°C。这里的压力比外核更高，铁镍合金的熔点也随之升高。',
    },
  ],
  mars: [
    {
      name: '岩石壳',
      material: 'crust',
      radius: 1,
      color: '#dd976f',
      description: '地表尘埃中的氧化铁让火星呈现红色。',
      detail:
        '“洞察号”在着陆点下方识别出多层地壳。部分古老岩石仍保留磁性，记录了火星早已消失的全球磁场。',
    },
    {
      name: '岩石幔',
      material: 'mantle',
      radius: 0.89,
      color: '#e47545',
      description: '高温岩石包围金属核，将内部热量向外传递。',
      detail:
        '火星震产生的波沿不同路径穿过岩石。“洞察号”记录波的到达时间，帮助科学家推算地幔厚度和内部结构。',
    },
    {
      name: '金属核',
      material: 'liquid',
      radius: 0.51,
      color: '#ffcc69',
      description: '致密的核心富含铁，也含有镍和硫。',
      detail:
        '“洞察号”的测量支持火核至少部分熔融。铁中混入较轻的元素能降低熔点，使火星冷却后仍能保留液态金属。',
    },
  ],
  jupiter: [
    {
      name: '氢氦包层',
      material: 'cloud',
      radius: 1,
      color: '#e7b887',
      description: '云层下方的氢随深度增加逐渐变为致密流体。',
      detail:
        '明暗相间的云带由高速气流分隔。向下穿过云顶，压力持续升高，途中没有可供着陆的固体地面。',
    },
    {
      name: '金属氢层',
      material: 'hydrogen',
      radius: 0.74,
      color: '#62bacb',
      description: '高压使氢能够导电。流动的金属氢有助于产生磁场。',
      detail:
        '这里的氢受到强烈挤压，电子能在物质中自由移动。木星快速自转有助于组织导电流体的运动，维持强磁场。',
    },
    {
      name: '弥散核',
      material: 'diffuse',
      radius: 0.42,
      color: '#ffa169',
      description:
        '朱诺号的测量表明，重元素可能与金属氢混合，核的边界并不清晰。',
      detail:
        '飞船掠过木星时，速度的微小变化反映了引力差异。科学家据此推断，重元素分布的范围比紧实小核模型预期的更广。',
    },
  ],
  saturn: [
    {
      name: '氢氦包层',
      material: 'cloud',
      radius: 1,
      color: '#ecd29d',
      description: '云层下方的氢随深度增加逐渐变为致密流体。',
      detail:
        '淡黄色云带下没有坚硬地面。土星平均密度比水还低，但向内压力不断增大，深处的氢被压成液体。',
    },
    {
      name: '金属氢层',
      material: 'hydrogen',
      radius: 0.74,
      color: '#62bacb',
      description: '高压使氢能够导电。流动的金属氢有助于产生磁场。',
      detail:
        '这一带位于普通液态氢下方。压力改变了氢的导电性，“金属”描述的是它的电学性质，氢仍能流动。',
    },
    {
      name: '富重元素核',
      material: 'diffuse',
      radius: 0.37,
      color: '#efa16a',
      description: '岩石和金属可能与氢、氦混合，形成逐渐过渡的核心。',
      detail:
        '土星内部的振荡能在星环中激起波纹。分析“卡西尼号”记录的波纹后，研究者推测弥散核心可能延伸到约六成行星半径处。',
    },
  ],
  uranus: [
    {
      name: '大气层',
      material: 'cloud',
      radius: 1,
      color: '#8fdfdf',
      description: '大气以氢和氦为主，甲烷吸收红光，使天王星呈蓝绿色。',
      detail:
        '甲烷只占很小一部分，却能改变反射光的颜色。阳光穿过大气，在云顶反射后再次穿过含甲烷的气体。',
    },
    {
      name: '高压流体层',
      material: 'fluid',
      radius: 0.75,
      color: '#428ac8',
      description: '水、氨和甲烷等物质在深处形成炽热致密的流体。',
      detail:
        '“冰巨星”中的“冰”指水、氨等易挥发物质。靠近核心的温度可能接近 5000°C，这里的物质形态与地表冰块截然不同。',
    },
    {
      name: '岩石核',
      material: 'rock',
      radius: 0.3,
      color: '#ffbe76',
      description: '模型推测中心有一个较小的岩石核，成分尚不确定。',
      detail:
        '这幅图采用小岩核模型。仅凭行星的质量和半径，难以判断岩石有多少集中在中心，又有多少混入了上方的流体。',
    },
  ],
  neptune: [
    {
      name: '大气层',
      material: 'cloud',
      radius: 1,
      color: '#97baff',
      description: '强风吹过含甲烷的云层，大气向下逐渐融入高压流体层。',
      detail:
        '海王星的风速可超过每小时 2000 公里，推动甲烷冰晶云飞驰。追踪亮云的位置变化可以测量这些高空风。',
    },
    {
      name: '高压流体层',
      material: 'fluid',
      radius: 0.75,
      color: '#428ac8',
      description: '水、氨和甲烷等物质在深处形成炽热致密的流体。',
      detail:
        '深处的压力极高，即使温度远超地球海平面上水的沸点，富水物质也可能保持致密状态。',
    },
    {
      name: '岩石核',
      material: 'rock',
      radius: 0.3,
      color: '#ffbe76',
      description: '模型推测中心有一个较小的岩石核，成分尚不确定。',
      detail:
        '一种模型估计核心质量与整个地球相近。核心外面还有厚重的流体层，因此核心只占海王星总质量的一小部分。',
    },
  ],
  'moon-moon': [
    {
      name: '月壳',
      material: 'crust',
      radius: 1,
      color: '#bcbac2',
      description: '月球背面的岩石外壳通常比正面厚。',
      detail:
        '早期月球曾有岩浆海洋。冷却时，密度较低的晶体上浮并聚集成最初的月壳，今天明亮的高地保留了这些古老岩石。',
    },
    {
      name: '月幔',
      material: 'mantle',
      radius: 0.89,
      color: '#c57350',
      description: '月幔可能富含橄榄石和辉石，靠近月核处有部分熔融的物质。',
      detail:
        '月幔局部熔化产生的岩浆曾沿裂缝上涌，填满巨大的撞击盆地。凝固的深色玄武岩就是今天看到的月海。',
    },
    {
      name: '液态外核',
      material: 'liquid',
      radius: 0.35,
      color: '#f7ae48',
      description: '约 90 公里厚的液态铁层包裹着固态内核。',
      detail:
        '这层液态铁与上方部分熔融的岩石成分不同。研究者通过分析阿波罗任务记录的月震波，推断出月核的分层。',
    },
    {
      name: '固态内核',
      material: 'metal',
      radius: 0.21,
      color: '#ffe69a',
      description: '中心的铁在巨大压力下保持固态。',
      detail:
        '内核半径约 240 公里，仅为月球半径的约七分之一。与地球相比，月球的金属核在整个天体中所占的比例小得多。',
    },
  ],
};

export function interiorLayers(
  id: string,
): readonly InteriorLayer[] | undefined {
  return Object.hasOwn(interiors, id) ? interiors[id] : undefined;
}
