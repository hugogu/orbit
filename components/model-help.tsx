import type { Translate } from '../lib/i18n';
import { asteroidModelNote, asteroidSurfaceNote } from '../lib/asteroids';

export function ModelHelp({ t }: { t: Translate }) {
  return (
    <section
      className="model-explainer model-help"
      aria-label={t('模型主题')}
    >
      <details name="help-model">
        <summary className="detail-toggle">{t('轨道与坐标')}</summary>
        <p>{t(asteroidModelNote)}</p>
        <p>
          {t(
            '太阳、八大行星、冥王星和月球的位置由 Astronomy Engine 按 UTC 日期计算，以固定 J2000 黄道坐标显示几何位置，不含光行时。自转轴和本初子午线使用天文模型；地球采用地球定向转换。纹理经度未全部校准，云层纹理不代表实时天气。高速时自转会出现视觉混叠。',
          )}
        </p>
      </details>
      <details name="help-model">
        <summary className="detail-toggle">{t('外观与比例')}</summary>
        <p>{t(asteroidSurfaceNote)}</p>
        <p>
          {t(
            '大小与距离可分别设置；同时开启真实大小和真实距离时，太阳、行星与卫星会使用同一物理尺度。彗核形状使用公开模型或观测约束的明确近似；彗核表面、彗尾和光晕仍为示意。月球和四颗伽利略卫星的模型包含摄动。其余 14 颗卫星采用 JPL 平均轨道近似，其中土卫一加入了长周期修正。轨道平面固定，结果不适合精密预报。除月球外，自转朝向均为示意，海卫二独立自转。未纳入全部卫星和冥王星双星质心运动；外围粒子为示意。彗星采用 JPL 带历元的二体轨道，远离历元时误差增大。',
          )}
        </p>
        <p>
          {t('太阳没有固体表面，温度随层次变化，自转随纬度变化。')}{' '}
          {t(
            '引力数据为赤道参考值；巨行星没有可站立的固体表面。自转方向相对于太阳系通常的公转方向。轨道参数为科普近似值。',
          )}
        </p>
      </details>
      <details name="help-model">
        <summary className="detail-toggle">{t('引力沙盘')}</summary>
        <p>
          {t(
            '沙盘模式离开历表，改用牛顿万有引力对质点做速度 Verlet 积分：太阳、八大行星与冥王星共 10 个天体，地球以地月质心参与计算，不含卫星、彗星与小行星。积分步长按当前最紧密的一对天体自动选取，能量误差有界并实时显示。未计入广义相对论效应；不加改动运行一年，各天体与真实历表的差距约在 10⁻³ AU 以内，属于模型差异而非积分误差。这是用于理解引力的实验装置，不是预测工具。',
          )}
        </p>
        <p>
          {t(
            '沙盘中的自转周期与轴倾角只改变外观：点质量模型没有自转与轨道的耦合，它们不产生任何引力效应。天体相撞按完全非弹性合并处理，质量与动量守恒、体积相加。对照用的原始轨迹由同一积分器、同一步长从同一时刻推进，因此两条路径的差异只来自你所做的改动。改动带有发生时刻，会在运行中即时生效而不重来；分享链接携带的也正是这份「配方」——分叉时刻与全部改动，而不是算出来的轨迹，所以对方打开后会演算出同一条路径。',
          )}
        </p>
      </details>
      <details name="help-model">
        <summary className="detail-toggle">{t('观测与天空')}</summary>
        <p>
          {t('按太阳上缘和标准大气折射计算')}。{' '}
          {t(
            '经纬度采用 WGS84（不是国内地图的偏移坐标），只在本页计算使用。时差需包含当日夏令时；当地可见性不考虑地形、建筑和实际天气。',
          )}
        </p>
        <p>
          {t(
            '星空采用真实亮星星表和 Solar System Scope 银河全景。地表观星按观测地点和模拟时间对齐天空；银河图中未测绘区域可能为示意填充。',
          )}
        </p>
      </details>
      <details name="help-model">
        <summary className="detail-toggle">{t('太阳、星空与食影')}</summary>
        <p>
          {t(
            '太阳活动使用可重现的科普模型：日珥约一天形成，维持约 14–86 天后消散；黑子约 1–2 天长成，持续约 6–64 天。活动区随纬度以约 25–36 天的周期自转，内部等离子流以小时为尺度演化。所有活动与 UTC 模拟时钟同步，暂停和跳转日期同样生效。这些活动区并非历史观测或未来预报，未模拟真实太阳活动周期。 依据：',
          )}
          <a
            href="https://www.nasa.gov/image-article/what-solar-prominence/"
            target="_blank"
            rel="noreferrer"
          >
            {t('NASA 日珥')}
          </a>
          、
          <a
            href="https://science.nasa.gov/sun/sunspots/"
            target="_blank"
            rel="noreferrer"
          >
            {t('NASA 黑子')}
          </a>
          、
          <a
            href="https://www.nasa.gov/image-article/solar-rotation-varies-by-latitude/"
            target="_blank"
            rel="noreferrer"
          >
            {t('太阳自转')}
          </a>
          。
        </p>
        <p>
          {t(
            '动态食影按有限大小的太阳与遮挡天体计算，独立于画面中的放大比例；地月及伽利略卫星使用星历，其他卫星沿用近似轨道。轮廓表示当前影区边界，日食显示完整食带与中心线，纯偏食显示覆盖区；其他食影保留过去 90 分钟的影轴轨迹。模型采用球形天体、均匀日面，未计入太阳临边昏暗和月缘地形；月食按地球本影深度示意大气透射的铜红色，实际色泽与亮度还受云层和气溶胶影响，不作预测。星环及彗核不参与食影计算。',
          )}
        </p>
      </details>
    </section>
  );
}
