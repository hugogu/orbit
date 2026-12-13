import type { RegionId } from './solar';

type StructureProfile = {
  slug: string;
  dynamics: string;
  evidence: string;
  bodies: readonly string[];
  sources: ReadonlyArray<{ title: string; url: string }>;
};

export const structureGuide: Record<RegionId, StructureProfile> = {
  inner: {
    slug: 'inner-solar-system',
    dynamics:
      '靠近年轻太阳的区域温度较高，岩石和金属可以凝结并聚集，水冰则难以保留。水星、金星、地球和火星由此形成，之后经历了不同的大气演化。',
    evidence:
      '从地球上看，水星和金星总在太阳附近。火星则可在冲日时整夜可见，因为地球的轨道位于火星轨道以内。',
    bodies: ['mercury', 'venus', 'earth', 'mars'],
    sources: [
      {
        title: 'NASA · About the Planets',
        url: 'https://science.nasa.gov/solar-system/planets/',
      },
      {
        title: 'NASA · Basics of Space Flight',
        url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter1-2/',
      },
    ],
  },
  asteroids: {
    slug: 'asteroid-belt',
    dynamics:
      '主带内的天体成分多样，包含岩石、金属和富碳物质。与木星公转周期呈简单整数比的部分轨道受到反复扰动，形成柯克伍德空隙。',
    evidence:
      '曙光号先后环绕灶神星和谷神星，记录了灶神星的巨型撞击盆地和谷神星的明亮盐类沉积，显示出两者迥异的演化历史。',
    bodies: ['ceres', 'vesta', 'pallas', 'hygiea'],
    sources: [
      {
        title: 'NASA · Asteroid Facts',
        url: 'https://science.nasa.gov/solar-system/asteroids/facts/',
      },
      { title: 'NASA · Dawn', url: 'https://science.nasa.gov/mission/dawn/' },
    ],
  },
  outer: {
    slug: 'outer-solar-system',
    dynamics:
      '木星和土星主要由氢和氦组成。天王星和海王星所含的水、氨和甲烷等物质比例更高。在天文学中，冰巨星的「冰」指这类物质，即使它们在行星内部并非固态。',
    evidence:
      '旅行者 2 号依次飞掠四颗巨行星。木星和土星后来还有轨道探测，而天王星和海王星的近距数据主要来自旅行者 2 号的一次飞掠。',
    bodies: ['jupiter', 'saturn', 'uranus', 'neptune'],
    sources: [
      {
        title: 'NASA · About the Planets',
        url: 'https://science.nasa.gov/solar-system/planets/',
      },
      {
        title: 'NASA · Voyager',
        url: 'https://science.nasa.gov/mission/voyager/',
      },
    ],
  },
  kuiper: {
    slug: 'kuiper-belt',
    dynamics:
      '柯伊伯带主体由在海王星以外运行的冰质小天体组成，包含经典带和共振族群。冥王星每绕太阳两圈，海王星就绕太阳三圈，这是 3∶2 共振。',
    evidence:
      '新视野号于 2015 年飞掠冥王星，2019 年飞掠阿罗科特。阿罗科特相连的双叶形状，为研究早期小天体如何缓慢聚合提供了线索。',
    bodies: ['neptune', 'pluto'],
    sources: [
      {
        title: 'NASA · Kuiper Belt Facts',
        url: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/',
      },
      {
        title: 'NASA · New Horizons',
        url: 'https://science.nasa.gov/mission/new-horizons/',
      },
    ],
  },
  scattered: {
    slug: 'scattered-disk',
    dynamics:
      '早期与海王星的引力相互作用把许多冰质天体送上了高偏心率、高倾角轨道。它们的近日点可接近海王星轨道，远日点可达数百 AU，与柯伊伯带的分布有重叠。',
    evidence:
      '阋神星是代表成员。天体靠近太阳时通常更亮，因此巡天更容易发现接近近日点的成员，已知样本受这个选择效应影响。',
    bodies: ['neptune'],
    sources: [
      {
        title: 'NASA · Kuiper Belt Facts: Scattered Disk',
        url: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/',
      },
      {
        title: 'NASA · Eris',
        url: 'https://science.nasa.gov/dwarf-planets/eris/',
      },
    ],
  },
  heliosphere: {
    slug: 'heliosphere',
    dynamics:
      '太阳风在终止激波处骤然减速，随后流过日鞘，直至日球顶与局部星际介质相接。周围星际物质的流动和太阳活动都会影响日球层的形状。',
    evidence:
      '旅行者 1 号于 2012 年越过日球顶，旅行者 2 号于 2018 年越过。原位测得的粒子和等离子体变化，为识别这道边界提供了证据。',
    bodies: ['sun', 'earth'],
    sources: [
      {
        title: 'NASA · Voyager Interstellar Mission',
        url: 'https://science.nasa.gov/mission/voyager/interstellar-mission/',
      },
      {
        title: 'NASA · Heliosphere',
        url: 'https://science.nasa.gov/heliophysics/focus-areas/heliosphere/',
      },
    ],
  },
  oort: {
    slug: 'oort-cloud',
    dynamics:
      '一种解释是，巨行星早期将冰质小天体散射到远处。银河系的潮汐引力和掠过的恒星可改变这些轨道，也可能将少数天体送回太阳附近，成为长周期彗星。',
    evidence:
      '来自不同方向的长周期彗星，是推断奥尔特云存在的重要线索。模型把内缘放在约 2,000–5,000 AU，外缘估计差异很大，约为 10,000–100,000 AU。',
    bodies: ['hale-bopp'],
    sources: [
      {
        title: 'NASA · Oort Cloud Facts',
        url: 'https://science.nasa.gov/solar-system/oort-cloud/facts/',
      },
      {
        title: 'NASA · Comet Facts',
        url: 'https://science.nasa.gov/solar-system/comets/facts/',
      },
    ],
  },
};

export const structureEncyclopedia = '结构百科';
export const structureIndexDescription =
  '从内太阳系到奥尔特云，了解七个分区的位置、形成机制和观测证据。';
export const structureDynamics = '形成与演化';
export const structureEvidence = '观测与探测';
export const structureSceneNote =
  '三维场景采用示意比例，高亮用于标示所选分区。粒子分布、区带边界和球壳形状均经过简化。';
