import type { RegionId } from './solar';

type StructureProfile = {
  extent: string;
  detail: string;
  facts: ReadonlyArray<readonly [label: string, value: string, unit?: string]>;
  factSubject?: string;
  image: StructureImage;
  observation?: StructureImage;
};

type StructureImage = {
  caption: string;
  width: number;
  height: number;
  source: string;
  credit: string;
  orbitChart?: boolean;
};

function orbitChart(caption: string): StructureImage {
  return {
    caption,
    width: 1400,
    height: 960,
    source: 'https://github.com/cosinekitty/astronomy',
    credit: 'Orbits Observer · Astronomy Engine',
    orbitChart: true,
  };
}

export const structureProfiles: Record<RegionId, StructureProfile> = {
  inner: {
    extent:
      '0.39–1.52 AU 对应水星到火星的轨道半长轴。半长轴表示椭圆轨道的大小，各行星的瞬时日心距离会随公转改变。地球约在 1 AU 处，小行星主带位于火星轨道之外。',
    detail:
      '四颗类地行星都有固体表面，但环境差异很大。水星只有稀薄的外逸层，金星有厚重的二氧化碳大气，地球有长期稳定的地表海洋，火星的大气则稀薄得多。距离影响获得的日照，行星的质量和大气仍会改变其环境。',
    facts: [
      ['水星', '0.39', 'AU'],
      ['火星', '1.52', 'AU'],
    ],
    image: orbitChart(
      '从太阳向外依次是水星、金星、地球和火星的轨道。图中放大了天体，便于辨认。',
    ),
  },
  asteroids: {
    extent:
      '主带位于火星与木星之间。木星特洛伊小行星沿木星轨道运行，近地小行星的轨道会接近地球。这些族群的划分依据是轨道，外观相近的天体也可能属于不同族群。',
    detail:
      '碰撞能把较大的母体打碎。碎片会在相近的轨道上留下一组可辨认的成员，称为小行星家族。观测它们的轨道和反射光谱，可以追溯碰撞历史，也能比较哪些小行星可能是陨石的来源。',
    facts: [
      ['谷神星', '2.77', 'AU'],
      ['灶神星', '2.36', 'AU'],
    ],
    image: orbitChart(
      '金色点带示意小行星主带，内侧是火星轨道，外侧是木星轨道。点的大小和数量仅供示意。',
    ),
    observation: {
      caption:
        '曙光号的增强色影像显示谷神星奥卡托撞击坑内的明亮沉积。色彩用于突出地表差异。',
      width: 1440,
      height: 810,
      source:
        'https://science.nasa.gov/image-article/apod-2015-december-11-the-brightest-spot-on-ceres/',
      credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
    },
  },
  outer: {
    extent:
      '5.2–30.1 AU 对应木星到海王星的轨道半长轴。即使四颗巨行星都在小行星主带之外，它们之间也有广阔的间隔。海王星绕太阳一圈约需 165 个地球年。',
    detail:
      '行星的环和卫星记录了各自的演化。木卫一的火山由潮汐加热驱动；土星环主要由水冰颗粒组成。比较这些卫星与环系，可以看到引力如何在同一个行星系统中塑造不同的环境。',
    facts: [
      ['木星', '5.20', 'AU'],
      ['海王星', '30.1', 'AU'],
    ],
    image: orbitChart(
      '从太阳向外依次是木星、土星、天王星和海王星的轨道。图中放大了天体，便于辨认。',
    ),
    observation: {
      caption:
        '哈勃太空望远镜的巨行星拼图。从左到右可辨认木星、天王星、土星和海王星。画面经过合成，行星之间的距离为示意。',
      width: 1340,
      height: 520,
      source: 'https://science.nasa.gov/image-detail/hubble_opal_composite/',
      credit:
        'NASA, ESA, A. Simon (NASA-GSFC), M. H. Wong (UC Berkeley); J. DePasquale and A. Pagan (STScI)',
    },
  },
  kuiper: {
    extent:
      '柯伊伯带主体从海王星附近延伸到约 50 AU，外侧还分布着离散盘等族群。范围是对一群轨道的概括。冥王星的平均轨道尺度约 39.5 AU，但沿椭圆轨道运行时有时比海王星离太阳更近。',
    detail:
      '经典带中有一群轨道较圆、倾角较低的天体，称为动力学冷族群。这里的「冷」描述轨道的分散程度。阿罗科特属于这个族群；能保存两个相连的叶瓣，有助于研究早期温和的聚合过程。',
    facts: [
      ['海王星', '30.1', 'AU'],
      ['冥王星', '39.5', 'AU'],
    ],
    image: orbitChart(
      '蓝色点带示意柯伊伯带主体，蓝线是海王星轨道，金线是冥王星倾斜的椭圆轨道。',
    ),
    observation: {
      caption:
        '新视野号在 2019 年飞掠时拍摄的阿罗科特。增强色影像显示红褐色的两个叶瓣及连接处。',
      width: 1280,
      height: 900,
      source:
        'https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/facts/',
      credit:
        'NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute/Roman Tkachenko',
    },
  },
  scattered: {
    extent:
      '离散盘的天体沿细长、倾斜的轨道运行。阋神星的轨道相对黄道倾斜约 44°，绕太阳一圈约需 557 年。仅凭一次观测的距离，无法判断一个天体属于离散盘、经典带还是其他族群。',
    detail:
      '天文学家通过多次测量天体在背景恒星之间的位置来拟合轨道。把轨道向前积分，可以检验海王星是否仍会显著改变它。近日点远离海王星且与它相互作用较弱的对象，常被归入分离天体。',
    factSubject: '阋神星',
    facts: [
      ['轨道倾角', '≈44°'],
      ['公转周期', '≈557', '年'],
    ],
    image: orbitChart(
      '五条金线示意离散盘天体倾斜、狭长的轨道，亮点标出各自的远日点。蓝色点带代表柯伊伯带，蓝线是海王星轨道。',
    ),
  },
  heliosphere: {
    extent:
      '旅行者 1 号和 2 号分别在约 122 AU 和 119 AU 处越过日球顶。这是两个方向上的测量，距离会随方向和时间变化。日球顶之外仍有受太阳引力束缚的远处天体。',
    detail:
      '旅行者沿各自的航线直接测量等离子体，IBEX 则从较近处观测来自外部边界区的高能中性原子。两类数据提供局部穿越和大范围图像，对日球层整体形状的解释仍依赖模型。',
    facts: [
      ['Voyager 1', '≈122', 'AU'],
      ['Voyager 2', '≈119', 'AU'],
    ],
    image: {
      caption:
        '两艘旅行者号穿越日球顶的概念插图。蓝色区域表示太阳风形成的空间，边界形状与探测器比例均为示意。',
      width: 1440,
      height: 810,
      source:
        'https://science.nasa.gov/photojournal/two-interstellar-travelers/',
      credit: 'NASA/JPL-Caltech',
    },
  },
  oort: {
    extent:
      '奥尔特云的估计距离远超柯伊伯带和日球顶。按图中的对数刻度，每向外一大格，距离乘以十。内缘在几千 AU 的估计与最远可达约 100,000 AU 的估计，反映的是不同部分的可能尺度。',
    detail:
      '长周期彗星来自各种方向，支持遥远彗星库比行星盘更接近三维包围结构。天文学家利用彗星进入行星区之前的轨道推断其来源。受行星扰动后，彗星当前的轨道不能直接当作原始轨道。',
    facts: [
      ['内缘估计', '2,000–5,000', 'AU'],
      ['外缘估计', '10,000–100,000', 'AU'],
    ],
    image: {
      caption:
        'NASA 的对数距离图将行星轨道、日球顶和推测的奥尔特云放在同一轴上。点阵是推测分布的示意。',
      width: 1280,
      height: 720,
      source:
        'https://science.nasa.gov/resource/oort-cloud-and-scale-of-the-solar-system-infographic/',
      credit: 'NASA/JPL-Caltech',
    },
  },
};

export function structureImagePath(
  id: RegionId,
  image = structureProfiles[id].image,
) {
  return `/structures/images/${id}${image.orbitChart ? '-orbits' : ''}.webp`;
}
