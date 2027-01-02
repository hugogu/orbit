'use client';
import { interiorLayers } from '@/lib/body-interiors';
import BodyInterior, {
  InteriorButton,
  type InteriorView,
} from '@/components/body-interior';
import SettingRow from '@/components/setting-row';
import PanelTitle from '@/components/panel-title';
import { I18nProvider, useI18n } from '../../lib/i18n/provider';
import type { Locale } from '../../lib/i18n/languages';
import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
  type CSSProperties,
} from 'react';
import { flushSync, preload } from 'react-dom';
import { registerObservatoryTools } from '@/lib/observatory-tools';
import {
  Orbit,
  Star,
  Waypoints,
  Sun,
  Eclipse,
  ScanLine,
  ImageIcon,
  Sunrise,
  Mountain,
  Tags,
  CircleDotDashed,
  Mouse,
  Hand,
  Keyboard,
  Globe2,
  Layers3,
  FlaskConical,
  Maximize,
  Minimize,
  HelpCircle,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ArrowUpRight,
  LocateFixed,
  SlidersHorizontal,
  Info,
  CalendarDays,
  CalendarClock,
  Sparkles,
  Share2,
  Download,
  X,
  Telescope,
} from 'lucide-react';
import LanguagePicker from '../../components/language-picker';
import HomeOverview from '../../components/home-overview';
import SolarScene, { type SceneHandle } from '@/components/solar-scene';
import MoonGuide from '@/components/moon-guide';
import MoonDetails from '@/components/moon-details';
import LunarPanel from '@/components/lunar-panel';
import MoonPhaseCard from '@/components/moon-phase-card';
import VenusPhase from '@/components/venus-phase';
import MarsSeasons from '@/components/mars-seasons';
import MercurySolarDay, {
  mercurySolarDayTitle,
} from '@/components/mercury-solar-day';
import BodyPreviewCard, { BodyPortrait } from '@/components/body-preview-card';
import BodyTextureBadge from '@/components/body-texture-badge';
import { useCompactLayout } from '@/hooks/use-compact-layout';
import BodyNavigation from '@/components/body-navigation';
import { dawnTour, dawnTourStep } from '@/lib/dawn-tour';
import { bodyFromHash } from '@/lib/body-navigation';
import PhysicalFacts from '@/components/physical-facts';
import SunriseSunset from '@/components/sunrise-sunset';
import CuriosityCard, { CuriositySource } from '@/components/curiosity-card';
import ConceptHint from '@/components/concept-hint';
import { ModelHelp } from '@/components/model-help';
import { sunHighlights, sunScaleFacts } from '@/lib/sun-profile';
import { pickCuriosities } from '@/lib/curiosities';
import AstronomyPanel from '@/components/astronomy-panel';
import type { PlannerTab } from '@/lib/planet-events';
import type { PlanetEventView } from '@/lib/planet-event-view';
import {
  plannerIntent,
  solarEclipseSiteIntent,
  withoutPlannerIntent,
} from '@/lib/explorer-intent';
import {
  solarEclipse2027SiteLocation,
  type SolarEclipse2027Site,
} from '@/lib/solar-eclipse-2027';
import TimeJump from '@/components/time-jump';
import EclipseProgressPanel from '@/components/eclipse-progress-panel';
import { useEclipseProgress } from '@/components/use-eclipse-progress';
import LayoutSettings from '@/components/layout-settings';
import GroundControls from '@/components/ground-controls';
import NamedStarCard from '@/components/named-star-card';
import type { NamedStar } from '@/lib/named-stars';
import { useDeviceAttitude } from '@/components/use-device-attitude';
import { currentLocation } from '@/lib/geolocation';
import ShareDialog from '@/components/share-dialog';
import GitHubLink from '@/components/github-link';
import { StructureDossier } from '@/components/structure-dossier';
import { structureEncyclopedia } from '@/lib/structure-guide';
import { rememberEventView, restoreEventView } from '@/lib/event-return';
import { appStoreUrl } from '@/lib/app-store';
import {
  decodeShareView,
  hasShareView,
  withoutShareView,
  type CameraPose,
  type ShareView,
} from '@/lib/share-view';
import { comets, cometModelNote, cometPerihelion } from '@/lib/comets';
import { asteroids } from '@/lib/asteroids';
import AsteroidDetails from '@/components/asteroid-details';
import {
  DAY_MS,
  J2000_MS,
  utcMinuteLabel,
  validTime,
} from '@/lib/simulation-time';
import {
  locateTimeZone,
  observerOffset,
  observerTimeLabel,
  utcOffsetLabel,
} from '@/lib/observer-time';
import {
  fallbackSkyLocation,
  type ChosenLocationSource,
  type ObserverLocationSource,
  type SkyLocation,
} from '@/lib/sky-events';
import { orbitingMoons } from '@/lib/moon-orbits';
import { bodyMotion } from '@/lib/body-motion';
import { heliocentricDistance } from '@/lib/ephemeris';
import { lightTimeMinutesSeconds, marsObservation } from '@/lib/mars-observation';
import { formatSaturnRingTilt, saturnRingTilt } from '@/lib/saturn-ring-tilt';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  isTextureQuality,
  textureQualityLabels,
  moonPreviewTexturePath,
  type BodyTextureInfo,
  type TextureQuality,
} from '@/lib/texture-quality';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SandboxPanel from '@/components/sandbox-panel';
import SandboxBodyEditor from '@/components/sandbox-body-editor';
import { createRun, type RunEdit } from '@/lib/sandbox/run';
import {
  catalogueDefaults,
  centralBody,
  centreOf,
  createdBody,
  nextAddition,
  type NewBody,
  type SandboxField,
} from '@/lib/sandbox/edits';
import {
  forkScenario,
  rewoundScenario,
  type SandboxScenario,
} from '@/lib/sandbox/scenario';
import { decodeSandbox, encodeSandbox } from '@/lib/sandbox/share';
import {
  elapsedLabel,
  sandboxSpeeds,
  defaultSandboxSpeed,
  moonSpeeds,
} from '@/lib/sandbox/view';
import {
  Dialog,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  bodies,
  regions,
  speeds,
  speedLabel,
  type ScaleMode,
} from '@/lib/solar';
import {
  loadPreferences,
  savePreferences,
  type StoredPreferences,
} from '@/lib/preferences';
import {
  aboutPath,
  bodyDetailsPath,
  catalogEntry,
  eventsIndexPath,
  privacyPath,
} from '@/lib/seo';
import {
  DEFAULT_ORBIT_LINE_WIDTH,
  MAX_ORBIT_LINE_WIDTH,
  MIN_ORBIT_LINE_WIDTH,
  ORBIT_LINE_WIDTH_STEP,
} from '@/lib/orbit-line-width';
// Real time, one day per second, and the fastest stay labelled at any
// control width. The remaining stops appear only where the track is wide enough
// for them, so the class follows the preset rather than its index. The set is
// read from whichever list is live, because the sandbox offers its own.
function speedMarkerModifier(value: number, presets: readonly number[]) {
  return value === presets[0] || value === 1 || value === presets.at(-1)
    ? ''
    : ' speed-marker--optional';
}
function ObservatoryView() {
  const { t, locale } = useI18n();
  const usesDetailsSheet = useCompactLayout();
  const [selected, setSelected] = useState<string | null>(null),
    [paused, setPaused] = useState(false),
    [speed, setSpeed] = useState(0),
    [sandboxScenario, setSandboxScenario] = useState<SandboxScenario | null>(
      null,
    ),
    [sandboxSpeed, setSandboxSpeed] = useState(
      sandboxSpeeds.indexOf(defaultSandboxSpeed),
    ),
    [sandboxPaused, setSandboxPaused] = useState(false),
    [sandboxBaseline, setSandboxBaseline] = useState(true),
    [sandboxTrails, setSandboxTrails] = useState(true),
    [orbits, setOrbits] = useState(true),
    [orbitLineWidth, setOrbitLineWidth] = useState(DEFAULT_ORBIT_LINE_WIDTH),
    [labels, setLabels] = useState(true),
    [belts, setBelts] = useState(true),
    [scale, setScale] = useState<ScaleMode>('illustrated'),
    [view, setView] = useState(205),
    [reset, setReset] = useState(0),
    [top, setTop] = useState(false),
    [ground, setGround] = useState(false),
    [selectedStar, setSelectedStar] = useState<NamedStar | null>(null),
    [groundDirection, setGroundDirection] = useState({ azimuth: 0, altitude: 15 }),
    [observerView, setObserverView] = useState<SkyLocation | null>(null),
    [nearNow, setNearNow] = useState(true),
    [time, setTime] = useState<number | null>(null),
    [epoch, setEpoch] = useState<number | null>(null),
    [astronomy, setAstronomy] = useState(false),
    [astronomyKind, setAstronomyKind] = useState<PlannerTab>('solar'),
    [plannerStart, setPlannerStart] = useState<number | null>(null),
    [plannerSite, setPlannerSite] = useState<SolarEclipse2027Site>(),
    [lunar, setLunar] = useState(false),
    [timeJump, setTimeJump] = useState(false),
    [tab, setTab] = useState('explore'),
    [dawnStep, setDawnStep] = useState<number | null>(null),
    [cometId, setCometId] = useState('halley'),
    [cometClose, setCometClose] = useState(false),
    [region, setRegion] = useState('inner'),
    [help, setHelp] = useState(false),
    [helpTab, setHelpTab] = useState('operation'),
    [settings, setSettings] = useState(false),
    [shadows, setShadows] = useState(true),
    [shadowGuides, setShadowGuides] = useState(true),
    [eclipseView, setEclipseView] = useState(false),
    [planetEventView, setPlanetEventView] = useState<PlanetEventView | null>(
      null,
    ),
    [galaxy, setGalaxy] = useState(true),
    [stars, setStars] = useState(true),
    [constellations, setConstellations] = useState(true),
    [solarActivity, setSolarActivity] = useState(true),
    [cometTails, setCometTails] = useState(true),
    [realSizes, setRealSizes] = useState(false),
    [realSurface, setRealSurface] = useState(true),
    [realTerrain, setRealTerrain] = useState(true),
    [systemView, setSystemView] = useState(false),
    [textureQuality, setTextureQuality] = useState<TextureQuality>('auto'),
    [bodyTexture, setBodyTexture] = useState<BodyTextureInfo | null>(null),
    [actionLabels, setActionLabels] = useState(true),
    [nightVision, setNightVision] = useState(false),
    [curiosityPicks, setCuriosityPicks] = useState<Record<string, number>>({}),
    [details, setDetails] = useState(false),
    [plutoCompare, setPlutoCompare] = useState(false),
    [plutoReturnTime, setPlutoReturnTime] = useState<number | null>(null),
    [share, setShare] = useState(false),
    [shareView, setShareView] = useState<ShareView | null>(null),
    [cameraPose, setCameraPose] = useState<CameraPose | null>(null),
    [fullscreen, setFullscreen] = useState(false),
    [notice, setNotice] = useState(''),
    [preferencesReady, setPreferencesReady] = useState(false),
    [settingsTab, setSettingsTab] = useState('layout'),
    [observerLocation, setObserverLocation] =
      useState<SkyLocation>(fallbackSkyLocation),
    [observerLocationSource, setObserverLocationSource] =
      useState<ObserverLocationSource>('fallback');
  const sensor = useDeviceAttitude(ground, observerLocation);
  const locationTicket = useRef(0);
  useEffect(
    () => () => {
      locationTicket.current++;
    },
    [],
  );
  const [interior, setInterior] = useState<InteriorView | null>(null);
  const interiorPanel = useRef<HTMLElement>(null);
  const layers =
    selected && !ground && tab !== 'sandbox'
      ? interiorLayers(selected)
      : undefined;
  const inspecting = !!interior && !!layers;
  function openInterior() {
    setDetails(false);
    setInterior({ selected: 0, amount: 0, reset: 0 });
  }
  const scene = useRef<SceneHandle | null>(null);
  const [mercuryStart, setMercuryStart] = useState<number | null>(null);
  const mercuryLessonAvailable =
    selected === 'mercury' && !ground && tab !== 'sandbox' && !sandboxScenario;
  if (!mercuryLessonAvailable && mercuryStart !== null) setMercuryStart(null);
  const mercuryLessonOpen = mercuryLessonAvailable && mercuryStart !== null;
  const closeMercuryLesson = useCallback(() => {
    setMercuryStart(null);
    requestAnimationFrame(() => {
      const launcher = usesDetailsSheet
        ? '.body-preview button'
        : '.info-panel .mercury-solar-day-open';
      const button = document.querySelector<HTMLElement>(launcher);
      button?.focus({ preventScroll: true });
      if (document.activeElement !== button)
        document.querySelector<HTMLElement>('.rail-end .mobile-info')?.focus({ preventScroll: true });
    });
  }, [usesDetailsSheet]);
  const reportTime = useCallback((value: number) => {
    setTime(value);
    setNearNow(Math.abs(value - Date.now()) < 30000);
  }, []);
  const capture = useCallback(() => scene.current?.capture() ?? null, []);
  const selectedMoon = orbitingMoons.find((m) => m.id === selected);
  // Start the lunar surface before the scene queues the rest of the catalogue.
  if (
    preferencesReady &&
    !ground &&
    tab !== 'sandbox' &&
    selectedMoon?.heightTexture
  ) {
    preload(moonPreviewTexturePath, {
      as: 'image',
      crossOrigin: 'anonymous',
      fetchPriority: 'high',
    });
  }
  const selectedAsteroid = asteroids.find((item) => item.id === selected);
  const body = bodies.find(
    (b) => b.id === (selectedMoon?.parentId ?? selected),
  );
  const activeRegion = regions.find((r) => r.id === region)!;
  const structure = tab === 'structure' && !ground && !selected;
  const regionList = useRef<HTMLElement>(null);
  useEffect(() => {
    if (structure)
      regionList.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
        });
  }, [structure, region]);
  const activeComet = comets.find((c) => c.id === cometId)!;
  const isComet = selected === cometId;
  const previewEntry = useMemo(
    () =>
      usesDetailsSheet && !ground && tab !== 'sandbox' && selected
        ? catalogEntry(selected)
        : undefined,
    [usesDetailsSheet, ground, tab, selected],
  );
  // The followed body names both the status line and the compact mobile picker.
  const followed = isComet
    ? activeComet
    : (selectedAsteroid ?? selectedMoon ?? body);
  const followLabel = followed ? t(followed.name) : null;
  // Read live from the followed body's own path, so the numbers and the orbit
  // on screen can never disagree. The Sun holds the origin and reports nothing.
  // A run has left the ephemeris behind, so the catalogue's own speed and
  // longitude no longer describe what is on screen.
  const motion =
    followed && time !== null && !sandboxScenario
      ? bodyMotion(followed.id, (time - J2000_MS) / DAY_MS)
      : null;
  const motionReadout = motion
    ? t('{{speed}} km/s · 黄经 {{longitude}}°', {
        speed: motion.speed.toLocaleString(locale, {
          minimumFractionDigits: 1,
          // A slow outer moon or a comet near aphelion earns the second
          // decimal that a planet's tens of km/s would only clutter.
          maximumFractionDigits: motion.speed < 10 ? 2 : 1,
        }),
        longitude: motion.longitude.toLocaleString(locale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      })
    : undefined;
  const motionFrame = motion
    ? t('相对{{center}}的轨道速度与黄经，J2000 黄道坐标', {
        center: t(motion.center),
      })
    : undefined;
  const marsView =
    body?.id === 'mars' && time !== null && !sandboxScenario
      ? marsObservation(time)
      : null;
  const ringTilt =
    body?.id === 'saturn' && time !== null && !sandboxScenario
      ? saturnRingTilt(time)
      : null;
  // Topic views choose a distance mode without overwriting the user's layout preference.
  // One set of playback controls drives whichever clock is in charge. A run
  // with moons offers only the rates its step can keep up with; the moon
  // list is a prefix of the other, so a rate chosen without moons comes back
  // when they are switched off again.
  const runSpeeds = sandboxScenario?.moons ? moonSpeeds : sandboxSpeeds;
  const runSpeed = Math.min(sandboxSpeed, runSpeeds.length - 1);
  const sandboxRate = runSpeeds[runSpeed];
  const clockSpeeds = sandboxScenario ? runSpeeds : speeds;
  const clockSpeed = sandboxScenario ? runSpeed : speed;
  const running = sandboxScenario ? !sandboxPaused : !paused;
  const displayScale = ground
    ? scale
    : sandboxScenario
      ? 'distance'
      : isComet
        ? 'distance'
        : tab === 'structure'
          ? 'illustrated'
          : scale;
  useEffect(() => {
    queueMicrotask(() => {
      const now = Date.now();
      setEpoch(now);
      setTime(now);
      const preferences = loadPreferences();
      if (preferences.orbits !== undefined) setOrbits(preferences.orbits);
      if (preferences.orbitLineWidth !== undefined)
        setOrbitLineWidth(preferences.orbitLineWidth);
      if (preferences.labels !== undefined) setLabels(preferences.labels);
      if (preferences.belts !== undefined) setBelts(preferences.belts);
      if (preferences.scale !== undefined) setScale(preferences.scale);
      if (preferences.shadows !== undefined) setShadows(preferences.shadows);
      if (preferences.shadowGuides !== undefined)
        setShadowGuides(preferences.shadowGuides);
      if (preferences.galaxy !== undefined) setGalaxy(preferences.galaxy);
      if (preferences.stars !== undefined) setStars(preferences.stars);
      if (preferences.constellations !== undefined)
        setConstellations(preferences.constellations);
      if (preferences.solarActivity !== undefined)
        setSolarActivity(preferences.solarActivity);
      if (preferences.cometTails !== undefined)
        setCometTails(preferences.cometTails);
      if (preferences.realSizes !== undefined)
        setRealSizes(preferences.realSizes);
      if (preferences.realSurface !== undefined)
        setRealSurface(preferences.realSurface);
      if (preferences.realTerrain !== undefined)
        setRealTerrain(preferences.realTerrain);
      if (preferences.textureQuality !== undefined)
        setTextureQuality(preferences.textureQuality);
      if (preferences.nightVision !== undefined)
        setNightVision(preferences.nightVision);
      if (preferences.actionLabels !== undefined)
        setActionLabels(preferences.actionLabels);
      const savedLocation = preferences.observerLocation;
      const savedSource = preferences.observerLocationSource;
      if (savedLocation && savedSource)
        setObserverLocation(
          savedSource === 'device' && !savedLocation.timeZone
            ? locateTimeZone(savedLocation, Date.now())
            : savedLocation,
        );
      else setObserverLocation(fallbackSkyLocation);
      if (savedLocation && savedSource) {
        setObserverLocationSource(savedSource);
      } else {
        setObserverLocationSource('fallback');
      }
      setPreferencesReady(true);
      let previous: unknown;
      try {
        previous = JSON.parse(
          localStorage.getItem('orbit-curiosities-v1') ?? 'null',
        );
      } catch {
        /* Ignore corrupt or unavailable storage. */
      }
      const picks = pickCuriosities(previous);
      setCuriosityPicks(picks);
      try {
        localStorage.setItem('orbit-curiosities-v1', JSON.stringify(picks));
      } catch {
        /* Random facts still work without persistence. */
      }
    });
  }, []);
  useEffect(() => {
    if (!preferencesReady) return;
    document.documentElement.classList.toggle('night-vision', nightVision);
  }, [nightVision, preferencesReady]);
  useEffect(() => {
    if (!preferencesReady) return;
    const preferences: StoredPreferences = {
      orbits,
      orbitLineWidth,
      labels,
      belts,
      scale,
      shadows,
      shadowGuides,
      galaxy,
      stars,
      constellations,
      solarActivity,
      cometTails,
      realSizes,
      realSurface,
      realTerrain,
      textureQuality,
      actionLabels,
      nightVision,
    };
    if (
      observerLocationSource === 'device' ||
      observerLocationSource === 'manual'
    ) {
      preferences.observerLocation = observerLocation;
      preferences.observerLocationSource = observerLocationSource;
    }
    savePreferences(preferences);
  }, [
    preferencesReady,
    orbits,
    orbitLineWidth,
    labels,
    belts,
    scale,
    shadows,
    shadowGuides,
    galaxy,
    stars,
    constellations,
    solarActivity,
    cometTails,
    realSizes,
    realSurface,
    realTerrain,
    textureQuality,
    actionLabels,
    nightVision,
    observerLocation,
    observerLocationSource,
  ]);
  function seekTime(ms: number, live = false) {
    setPlanetEventView(null);
    setEpoch(ms);
    setTime(ms);
    setPaused(!live);
    if (live) setSpeed(0);
    if (live) setEclipseView(false);
  }
  // The share dialog works from a snapshot, so the running clock cannot move
  // the moment out from under the captured frame and its link.
  function currentView(): ShareView {
    return {
      // A run's link is anchored to the instant it forked from, not to
      // wherever the simulation has since reached: the recipient replays the
      // recipe from the same start and arrives at the same path.
      time: sandboxScenario?.epoch ?? scene.current?.time() ?? time ?? Date.now(),
      paused,
      speedIndex: speed,
      selected,
      view,
      top,
      cometClose,
      region: tab === 'structure' && !selected ? region : null,
      camera: scene.current?.pose() ?? null,
      sandbox: sandboxScenario ? encodeSandbox(sandboxScenario) : null,
    };
  }
  function openShare() {
    setShareView(currentView());
    setShare(true);
  }
  function openEventGuide() {
    if (!ground) rememberEventView(currentView());
  }
  function updateObserverLocation(
    next: SkyLocation,
    source: ChosenLocationSource = 'manual',
  ) {
    locationTicket.current++;
    setObserverLocation(next);
    setObserverLocationSource(source);
  }
  // Rebuilt whenever the scenario changes, which is how an edit or a reset
  // restarts the run: the scene reads this object every frame and advances it.
  // Rebuilt only when the recipe is replaced outright — entering, resetting,
  // or opening a shared link. An edit is recorded on the running simulation
  // instead, so the elapsed time and the travelled path both survive it.
  const sandboxRun = useMemo(
    () => (sandboxScenario ? createRun(sandboxScenario) : null),
    [sandboxScenario],
  );
  const observationTime = sandboxRun
    ? sandboxRun.scenario.epoch + sandboxRun.shownDays * DAY_MS
    : (time ?? epoch ?? J2000_MS);
  const localOffset = observerOffset(observationTime, observerLocation);
  const timedObserverLocation = useMemo(
    () => ({ ...observerLocation, utcOffset: localOffset }),
    [observerLocation, localOffset],
  );
  const clockLabel =
    time === null ? null : observerTimeLabel(time, observerLocation);
  const clockZone = utcOffsetLabel(localOffset);
  const sandboxEarthAvailable =
    !sandboxRun || sandboxRun.variant.some((point) => point.id === 'earth');
  useEffect(() => {
    if (!ground || sandboxEarthAvailable) return;
    queueMicrotask(() => {
      setGround(false);
      setObserverView(null);
      locationTicket.current++;
      setNotice('沙盘中的地球已被移除或吞并，已返回总览。');
    });
  }, [ground, sandboxEarthAvailable]);
  // The scene advances the run on the render clock; the readouts and the
  // elapsed clock sample it a few times a second instead of re-rendering the
  // page on every frame.
  const [, setSandboxTick] = useState(0);
  // The panel reads a running simulation, so it is refreshed while the run is
  // moving and only then: paused, the same readings every quarter second
  // re-rendered the whole page, and the scene with it, for nothing. A change
  // made while paused refreshes it itself.
  useEffect(() => {
    if (!sandboxRun || sandboxPaused) return;
    const timer = setInterval(() => setSandboxTick((v) => v + 1), 250);
    return () => clearInterval(timer);
  }, [sandboxRun, sandboxPaused]);
  const applyToRun = useCallback(
    (edit: RunEdit) => {
      sandboxRun?.apply(edit);
      setSandboxTick((v) => v + 1);
    },
    [sandboxRun],
  );
  // The editor appears in the information column on a wide screen and in the
  // details sheet on a phone; both ask the same question.
  // Only a body the run still carries: after starting over, a body the viewer
  // added is gone, and one absorbed in a merge has nothing left to edit.
  const sandboxEditing =
    !!sandboxRun && !!selected && !!sandboxRun.liveSpec(selected);
  const enterSandbox = useCallback(() => {
    setSandboxScenario(forkScenario(time ?? Date.now()));
    setSandboxPaused(false);
    setSandboxSpeed(sandboxSpeeds.indexOf(defaultSandboxSpeed));
    // A physical run only reads correctly against true distances; the
    // illustrated layout gives every body its own invented distance. The
    // layout change needs a reframe, and a run belongs to the whole system
    // rather than to whichever body happened to be followed.
    setSystemView(false);
    setEclipseView(false);
    setCameraPose(null);
    setPlanetEventView(null);
    setSelected(null);
    setView(205);
    setReset((v) => v + 1);
  }, [time]);
  const leaveSandbox = useCallback(() => {
    setSandboxScenario(null);
    setSelected(null);
    setReset((v) => v + 1);
  }, []);
  // The timeline's reset only turns the clock back: the same recipe replays
  // from the fork, so the run retraces its own path, changes and all.
  const rewindSandbox = useCallback(
    () =>
      setSandboxScenario((current) =>
        current ? rewoundScenario(current) : current,
      ),
    [],
  );
  // The panel's reset starts over from the same fork with nothing changed.
  // Changes a shared link brought are part of the recipe, so replaying could
  // never shed them. Once they are gone the link in the address bar no longer
  // describes the run, so it is dropped like any consumed observation, or a
  // reload would bring them straight back.
  const startSandboxOver = useCallback(() => {
    setSandboxScenario((current) =>
      current ? forkScenario(current.epoch, current.moons) : current,
    );
    const { pathname, search, hash } = window.location;
    if (hasShareView(new URLSearchParams(search)))
      window.history.replaceState(
        null,
        '',
        pathname + withoutShareView(search) + hash,
      );
  }, []);
  // Moons change the physics of the whole run rather than one body in it, so
  // the switch replays the recipe from the fork with them on or off, keeping
  // every change, as the timeline's reset does.
  const setSandboxMoons = useCallback((on: boolean) => {
    setSandboxScenario((current) =>
      current ? { ...rewoundScenario(current), moons: on } : current,
    );
  }, []);
  const editSandboxBody = useCallback(
    (id: string, field: SandboxField, value: number) =>
      applyToRun({ kind: 'set', id, field, value }),
    [applyToRun],
  );
  const removeSandboxBody = useCallback(
    (id: string) => {
      applyToRun({ kind: 'remove', id });
      setSelected((current) => (current === id ? null : current));
    },
    [applyToRun],
  );
  const addSandboxBody = useCallback(
    (body: NewBody) => {
      if (!sandboxRun) return;
      // Placed about the central body where it stands as the body arrives,
      // which the run knows only once it has reached the moment on screen.
      applyToRun((run) => {
        const { id, index } = nextAddition(run);
        return {
          kind: 'add',
          body: createdBody(
            body,
            index,
            centreOf(centralBody(run.variant)),
            id,
          ),
        };
      });
    },
    [sandboxRun, applyToRun],
  );
  const resetSandboxBody = useCallback(
    (id: string) => {
      const defaults = catalogueDefaults(
        sandboxRun?.facts.find((item) => item.id === id)?.sourceId ?? null,
      );
      if (!defaults || !sandboxRun) return;
      for (const [field, value] of Object.entries(defaults))
        applyToRun({
          kind: 'set',
          id,
          field: field as SandboxField,
          value,
        });
    },
    [sandboxRun, applyToRun],
  );
  const select = useCallback((id: string) => {
    setInterior(null);
    const tour = new URLSearchParams(window.location.search).get('tour') === 'dawn';
    const tourStep = dawnTourStep(id);
    if (tour && tourStep < 0) {
      const url = new URL(window.location.href);
      url.searchParams.delete('tour');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      setDawnStep(null);
    } else if (tour) {
      setDawnStep(tourStep);
    }
    setGround(false);
    setObserverView(null);
    locationTicket.current++;
    if (window.location.hash !== `#${id}`)
      window.history.pushState(
        null,
        '',
        window.location.pathname +
          withoutShareView(window.location.search) +
          `#${id}`,
      );
    setSystemView(false);
    setEclipseView(false);
    setCameraPose(null);
    setPlanetEventView(null);
    if (comets.some((c) => c.id === id)) {
      setTab('explore');
      setCometId(id);
      setCometClose(true);
      setSelected(id);
      setReset((v) => v + 1);
      return;
    }
    // A run keeps its own tab: picking a body out of the scene is how the
    // sandbox is steered, and it must not close the panel doing the steering.
    setTab((current) => (current === 'sandbox' ? current : 'explore'));
    setSelected(id);
    setReset((v) => v + 1);
  }, []);
  // Lets go of the picked body without leaving the tab or moving the camera,
  // which is all a back step out of the phone's body editor should do.
  const deselect = useCallback(() => {
    const url = new URL(window.location.href);
    const hadTour = url.searchParams.has('tour');
    url.searchParams.delete('tour');
    if (window.location.hash || hadTour)
      window.history.pushState(
        null,
        '',
        url.pathname + withoutShareView(url.search),
      );
    setDawnStep(null);
    setSelected(null);
  }, []);
  const home = useCallback(() => {
    setInterior(null);
    setGround(false);
    setObserverView(null);
    setSandboxScenario(null);
    locationTicket.current++;
    const url = new URL(window.location.href);
    const hadTour = url.searchParams.has('tour');
    url.searchParams.delete('tour');
    if (window.location.hash || hadTour)
      window.history.pushState(
        null,
        '',
        url.pathname + withoutShareView(url.search),
      );
    setDawnStep(null);
    setSystemView(false);
    setEclipseView(false);
    setCameraPose(null);
    setPlanetEventView(null);
    setTab('explore');
    setSelected(null);
    setView(205);
    setReset((v) => v + 1);
    setTop(false);
  }, []);
  const overview = useCallback(() => {
    if (!sandboxRun) return home();
    setGround(false);
    setObserverView(null);
    locationTicket.current++;
    setSelected(null);
    setTop(false);
    setView(205);
    setReset((value) => value + 1);
  }, [home, sandboxRun]);
  function requestObserverLocation(
    maximumAge = 60000,
    onLocated?: (next: SkyLocation) => void,
  ) {
    const pending = ++locationTicket.current;
    void currentLocation(navigator.geolocation, window.isSecureContext, {
      maximumAge,
    })
      .then((fix) => {
        if (pending !== locationTicket.current) return;
        const next = locateTimeZone(
          { ...observerLocation, ...fix },
          sandboxRun
            ? sandboxRun.scenario.epoch + sandboxRun.shownDays * DAY_MS
            : (time ?? Date.now()),
        );
        updateObserverLocation(next, 'device');
        onLocated?.(next);
      })
      .catch((error: unknown) => {
        if (pending === locationTicket.current)
          setNotice(
            error instanceof Error
              ? error.message
              : '定位失败，请手动填写经纬度。',
          );
      });
  }
  function locateEarth() {
    if (!sandboxEarthAvailable) return;
    select('earth');
    setTop(false);
    setNotice('');
    setObserverView(observerLocation);
    requestObserverLocation(0, setObserverView);
  }
  function enterGround() {
    setInterior(null);
    setObserverView(null);
    if (ground) {
      setGround(false);
      locationTicket.current++;
      return;
    }
    if (!sandboxEarthAvailable) return;
    setSelectedStar(null);
    setGround(true);
    setTop(false);
    setEclipseView(false);
    setCameraPose(null);
    setPlanetEventView(null);
    // Permission APIs must be called during this tap, before any location await.
    if (window.matchMedia('(pointer: coarse)').matches) void sensor.start();
  }
  // A share link arrives with its moment and framing in the query string, and
  // is applied after the hash has selected the body. The query stays in the
  // address bar so the link can still be reloaded, bookmarked or passed on.
  const applyShareView = useCallback((search: string, hash: string) => {
    const params = new URLSearchParams(search);
    if (!hasShareView(params)) {
      const region = regions.find((item) => item.id === params.get('structure'));
      if (region && !bodyFromHash(hash)) {
        setTab('structure');
        setRegion(region.id);
        setView(region.view);
      }
      return;
    }
    const shared = decodeShareView(params, bodyFromHash(hash));
    setEpoch(shared.time);
    setTime(shared.time);
    setPaused(shared.paused);
    setSpeed(shared.speedIndex);
    setTop(shared.top);
    if (shared.selected) {
      if (comets.some((comet) => comet.id === shared.selected))
        setCometClose(shared.cometClose);
    } else if (shared.region) {
      setTab('structure');
      setRegion(shared.region);
      setView(regions.find((item) => item.id === shared.region)!.view);
    } else {
      setView(shared.view);
    }
    setPlanetEventView(null);
    setObserverView(null);
    setCameraPose(shared.camera);
    // A shared run reopens the sandbox on the fork it was shared from and
    // replays the recipe, so the recipient watches the same path form. It
    // plays as soon as it opens: the link's pause belongs to the sharer's
    // explorer clock, and a run that sat still gave no hint of what to press.
    // The body the sharer followed and the camera around it are kept as the
    // link gives them; clearing them here threw the shared view away, since
    // the camera's distance is measured from the framing of that body.
    const recipe = decodeSandbox(shared.sandbox, shared.time);
    if (recipe) {
      setSandboxScenario(recipe);
      setSandboxPaused(false);
      setTab('sandbox');
    }
    setReset((value) => value + 1);
  }, []);
  useEffect(() => {
    const restoreSelection = () => {
      const id = bodyFromHash(window.location.hash);
      if (id) select(id);
      else home();
    };
    const openPlanner = () => {
      const { pathname, search, hash } = window.location;
      const intent = plannerIntent(search);
      if (intent) {
        const params = new URLSearchParams(search);
        setPlannerStart(
          hasShareView(params)
            ? decodeShareView(params, bodyFromHash(hash)).time
            : null,
        );
        setPlannerSite(solarEclipseSiteIntent(search));
        setAstronomyKind(intent);
        setAstronomy(true);
        window.history.replaceState(
          window.history.state,
          '',
          pathname + withoutPlannerIntent(search) + hash,
        );
      }
    };
    const restore = () => {
      restoreSelection();
      openPlanner();
    };
    let live = true;
    queueMicrotask(() => {
      if (!live) return;
      restoreEventView();
      const { search, hash } = window.location;
      restoreSelection();
      if (new URLSearchParams(search).get('tour') === 'dawn') {
        const step = dawnTourStep(bodyFromHash(hash));
        if (step >= 0) setDawnStep(step);
      }
      applyShareView(search, hash);
      openPlanner();
    });
    window.addEventListener('hashchange', restore);
    window.addEventListener('popstate', restore);
    return () => {
      live = false;
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('popstate', restore);
    };
  }, [select, home, applyShareView]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        ground &&
        stars &&
        selectedStar &&
        e.key === 'Escape' &&
        !document.querySelector('[role="dialog"]')
      ) {
        setSelectedStar(null);
        return;
      }
      if (
        mercuryLessonOpen &&
        e.key === 'Escape' &&
        !document.querySelector('[role="dialog"]')
      ) {
        closeMercuryLesson();
        return;
      }
      if (
        inspecting &&
        e.key === 'Escape' &&
        !document.querySelector('[role="dialog"]')
      ) {
        setInterior(null);
        return;
      }
      if (
        e.target instanceof HTMLElement &&
        (e.target.matches('input,select,button,[role="slider"]') ||
          e.target.closest('[role="dialog"]'))
      )
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (sandboxRun) setSandboxPaused((v) => !v);
        else setPaused((v) => !v);
      }
      if (e.key.toLowerCase() === 'r') overview();
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [
    overview, sandboxRun, inspecting, ground, stars, selectedStar,
    mercuryLessonOpen, closeMercuryLesson,
  ]);
  useEffect(() => {
    const f = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else setNotice('此浏览器不支持网页全屏，可将网站添加到主屏幕。');
    } catch {
      setNotice('暂时无法进入全屏，请在浏览器中重试。');
    }
  }
  function goRegion(id: string) {
    setGround(false);
    setObserverView(null);
    setSandboxScenario(null);
    locationTicket.current++;
    const r = regions.find((r) => r.id === id)!;
    setRegion(id);
    setCameraPose(null);
    setPlanetEventView(null);
    setEclipseView(false);
    setView(r.view);
    setSelected(null);
    setReset((v) => v + 1);
  }
  useEffect(
    () =>
      registerObservatoryTools(
        {
          focus: (id) => flushSync(() => select(id)),
          simulation: (i, p) => {
            flushSync(() => {
              setSpeed(i);
              setPaused(p);
            });
          },
        },
        t,
      ),
    [select, t],
  );
  function jumpToCometPerihelion(
    direction: 'next' | 'previous',
    instant: number,
  ) {
    const peri = cometPerihelion(
      activeComet,
      (instant - J2000_MS) / DAY_MS,
      direction,
    );
    if (!validTime(peri)) {
      setNotice(
        direction === 'next'
          ? '下一次模型近日点超出 1700—2200 年范围。'
          : '上一次模型近日点超出 1700—2200 年范围。',
      );
      return;
    }
    seekTime(peri);
    setCometClose(true);
    setSpeed(3);
  }
  const textureWidth =
    bodyTexture?.id === selected ? bodyTexture.width : undefined;
  const readout = isComet ? (
    <>
      <div className="eyebrow body-dossier-eyebrow">
        <span>
          {t('彗星档案 /')}
          {activeComet.en}
        </span>
        <BodyTextureBadge width={textureWidth} />
      </div>
      <div className="detail-heading comet-detail-heading">
        <h2>{t(activeComet.name)}</h2>
        <ConceptHint label={t(cometModelNote)} />
      </div>
      <p className="description">{t(activeComet.description)}</p>
      <div className="facts">
        <div>
          <span>{t('模型公转周期')}</span>
          <strong>
            {(activeComet.period / 365.256).toLocaleString(locale, {
              maximumFractionDigits: 1,
            })}{' '}
            <small>{t('年')}</small>
          </strong>
        </div>
        <div>
          <span>{t('轨道倾角')}</span>
          <strong>
            {activeComet.inc} <small>°</small>
          </strong>
        </div>
        <div>
          <span>{t('模型近日点')}</span>
          <strong>
            {(activeComet.au * (1 - activeComet.e)).toFixed(2)}{' '}
            <small>AU</small>
          </strong>
        </div>
        <div>
          <span>{t('模型远日点')}</span>
          <strong>
            {(activeComet.au * (1 + activeComet.e)).toFixed(2)}{' '}
            <small>AU</small>
          </strong>
        </div>
      </div>
      <div className="comet-actions">
        <button
          className="primary-action"
          onClick={() => setCometClose((v) => !v)}
        >
          {cometClose ? t('查看完整轨道') : t('跟随彗星观察')}{' '}
          <LocateFixed size={16} />
        </button>
        <button
          className="secondary-action"
          onClick={() => jumpToCometPerihelion('previous', time ?? Date.now())}
        >
          {t('跳到模型上一次近日点')}
          <CalendarDays size={15} />
        </button>
        <button
          className="secondary-action"
          onClick={() => jumpToCometPerihelion('next', time ?? Date.now())}
        >
          {t('跳到模型下一次近日点')}
          <CalendarDays size={15} />
        </button>
      </div>
      <CuriosityCard
        id={activeComet.id}
        index={curiosityPicks[activeComet.id]}
        name={t(activeComet.name)}
        showSource={false}
      />
      <p className="description">
        {t(
          '靠近太阳时，冰升华产生彗发与彗尾。蓝色离子尾近乎笔直地背向太阳，尘埃尾较宽、通常弯曲；远离太阳时，活动逐渐减弱。',
        )}
      </p>
      <a className="source" href={bodyDetailsPath(locale, activeComet.id)}>
        {t('阅读{{name}}的完整资料', { name: t(activeComet.name) })}
      </a>
      <a
        className="source"
        href={`https://science.nasa.gov/solar-system/comets/${activeComet.source}/`}
        target="_blank"
        rel="noreferrer"
      >
        {t('在 NASA 继续探索')}
        <ArrowUpRight className="external-arrow" aria-hidden="true" />
      </a>
      <a
        className="source"
        href="https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html"
        target="_blank"
        rel="noreferrer"
      >
        {t('轨道参数：JPL 小天体数据库')}
        <ArrowUpRight className="external-arrow" aria-hidden="true" />
      </a>
    </>
  ) : selectedAsteroid ? (
    <AsteroidDetails
      asteroid={selectedAsteroid}
      curiosityIndex={curiosityPicks[selectedAsteroid.id]}
      textureWidth={textureWidth}
    />
  ) : selectedMoon ? (
    <MoonDetails
      moon={selectedMoon}
      onInterior={layers ? openInterior : undefined}
      curiosityIndex={curiosityPicks[selectedMoon.id]}
      onSelect={select}
      textureWidth={textureWidth}
    />
  ) : body ? (
    <>
      <div className="eyebrow body-dossier-eyebrow">
        <span>
          {t('天体档案 /')}
          {body.en}
        </span>
        <BodyTextureBadge width={textureWidth} />
      </div>
      <div className="detail-heading">
        <h2>{t(body.name)}</h2>
        <span className="type-chip">{t(body.type)}</span>
      </div>
      {layers && <InteriorButton onOpen={openInterior} />}
      <p className="description">{t(body.description)}</p>
      {mercuryLessonAvailable && time !== null && (
        <button
          type="button"
          className="secondary-action mercury-solar-day-open"
          onClick={() => {
            const start = scene.current?.time() ?? time;
            setMercuryStart(start);
            setTime(start);
            setDetails(false);
          }}
        >
          {t(mercurySolarDayTitle)}
        </button>
      )}
      {body.id === 'venus' && tab !== 'sandbox' && time !== null && (
        <VenusPhase time={time} />
      )}
      {body.id === 'mars' && tab !== 'sandbox' && time !== null && (
        <MarsSeasons time={time} />
      )}
      <div className="facts">
        <div>
          <span>{t('平均半径')}</span>
          <strong>
            {body.radius.toLocaleString(locale)} <small>km</small>
          </strong>
        </div>
        {body.id === 'sun' ? (
          sunScaleFacts(locale).map(({ label, value, unit }) => (
            <div key={label}>
              <span>{t(label)}</span>
              <strong>
                {value} <small>{t(unit)}</small>
              </strong>
            </div>
          ))
        ) : (
          <>
            <div>
              <span>{t('平均日距')}</span>
              <strong>
                {body.au || '—'} <small>{body.au ? 'AU' : ''}</small>
              </strong>
            </div>
            <div>
              <span>{t('公转周期')}</span>
              <strong>
                {body.period
                  ? body.period > 1000
                    ? (body.period / 365.256).toFixed(1)
                    : body.period.toFixed(1)
                  : '—'}{' '}
                <small>
                  {body.period ? (body.period > 1000 ? t('年') : t('天')) : ''}
                </small>
              </strong>
            </div>
          </>
        )}
        <div>
          <span>{t('自转周期')}</span>
          <strong>
            {Math.abs(body.day).toFixed(2)} <small>{t('天')}</small>
          </strong>
        </div>
      </div>
      {body.id === 'sun' && (
        <div className="dossier-highlights">
          {sunHighlights.map(({ heading, text }) => (
            <section key={heading}>
              <h3>{t(heading)}</h3>
              <p>{t(text)}</p>
            </section>
          ))}
        </div>
      )}
      {body.id === 'pluto' && !sandboxScenario && (
        <section aria-label={t('日心距离')}>
          <button
            className="secondary-action"
            aria-expanded={plutoCompare}
            onClick={() => setPlutoCompare((v) => !v)}
          >
            {t('比较冥王星与海王星')}
          </button>
          {plutoCompare &&
            time !== null &&
            (() => {
              const days = (time - J2000_MS) / DAY_MS;
              const plutoAu = heliocentricDistance('pluto', days);
              const neptuneAu = heliocentricDistance('neptune', days);
              return (
                <>
                  <div className="facts">
                    <div>
                      <span>
                        {t('冥王星')} · {t('日心距离')}
                      </span>
                      <strong>
                        {plutoAu.toLocaleString(locale, {
                          maximumFractionDigits: 3,
                        })}{' '}
                        <small>AU</small>
                      </strong>
                    </div>
                    <div>
                      <span>
                        {t('海王星')} · {t('日心距离')}
                      </span>
                      <strong>
                        {neptuneAu.toLocaleString(locale, {
                          maximumFractionDigits: 3,
                        })}{' '}
                        <small>AU</small>
                      </strong>
                    </div>
                  </div>
                  <p className="description">
                    {t(
                      plutoAu < neptuneAu
                        ? '此刻冥王星更靠近太阳。'
                        : '此刻海王星更靠近太阳。',
                    )}
                  </p>
                  <p className="description">
                    {t('同一时刻的物理日距，不受画面比例影响。')}
                  </p>
                  <p className="description">
                    {t(
                      '冥卫一相对冥王星很大，两者的共同质心位于冥王星之外。它们相互潮汐锁定，始终以大致相同的一面相对。冥王星有时比海王星更靠近太阳，但两者的轨道共振会安排相遇的时机，不能仅凭平面轨道交叠就判断它们会碰撞。',
                    )}
                  </p>
                  <p className="description">
                    {t('3:2 是长期平均轨道关系，不是单次日距比较的结论。')}
                  </p>
                  <div className="comet-actions">
                    <button
                      className="secondary-action"
                      onClick={() => {
                        setPlutoReturnTime((previous) => previous ?? time);
                        seekTime(Date.UTC(1989, 6, 1));
                      }}
                    >
                      {t('查看 1989 年')}
                    </button>
                    {plutoReturnTime !== null && (
                      <button
                        className="secondary-action"
                        onClick={() => {
                          seekTime(plutoReturnTime);
                          setPlutoReturnTime(null);
                        }}
                      >
                        {t('返回先前时刻')}
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
        </section>
      )}
      {marsView && (
        <>
          <div className="facts">
            <div>
              <span>{t('地心距离')}</span>
              <strong>
                {marsView.distanceAu.toLocaleString(locale, {
                  maximumFractionDigits: 3,
                  minimumFractionDigits: 3,
                })}{' '}
                <small>AU</small>
              </strong>
            </div>
            <div>
              <span>{t('近似视直径')}</span>
              <strong>
                {marsView.diameterArcsec.toLocaleString(locale, {
                  maximumFractionDigits: 1,
                  minimumFractionDigits: 1,
                })}{' '}
                <small>″</small>
              </strong>
            </div>
            <div>
              <span className="concept-heading">
                {t('单程光行时间')}
                <ConceptHint
                  label={t(
                    '光行时间按光行时修正后的地心视距离估算；不表示实际通信链路的时延或可用性。',
                  )}
                />
              </span>
              <strong>
                {(() => {
                  const duration = lightTimeMinutesSeconds(marsView.lightSeconds);
                  return t('{{minutes}} 分 {{seconds}} 秒', duration);
                })()}
              </strong>
            </div>
          </div>
          <p className="description">
            {t(
              '按模拟时刻从地心计算；视直径采用火星平均半径的球形近似，与画面放大比例和上方平均日距无关。',
            )}
          </p>
        </>
      )}
      {ringTilt !== null && (
        <>
          <div className="facts">
            <div>
              <span>{t('地心星环张开角')}</span>
              <strong>
                {formatSaturnRingTilt(ringTilt, locale)}{' '}
                <small>°</small>
              </strong>
            </div>
          </div>
          <p className="description">
            {t(
              '地心视线与土星环面的夹角；正负表示所见环面的一侧，接近零度时近乎侧向。这是历表近似，与自由相机视角和显示比例无关，也不保证当地可见。',
            )}
          </p>
        </>
      )}
      {body.id === 'earth' && (
        <SunriseSunset
          time={time ?? J2000_MS}
          location={timedObserverLocation}
          locationSource={observerLocationSource}
          onLocationChange={updateObserverLocation}
        />
      )}
      <CuriosityCard
        id={body.id}
        index={curiosityPicks[body.id]}
        name={t(body.name)}
        showSource={false}
      />
      <PhysicalFacts body={body} />
      <MoonGuide
        bodyId={body.id}
        onSelect={(id) => {
          select(id);
          setSystemView(true);
        }}
      />
      <CuriositySource
        id={body.id}
        index={curiosityPicks[body.id]}
        omitSource={
          body.id === 'sun' ? 'https://science.nasa.gov/sun/facts/' : undefined
        }
      />
      <a className="source" href={bodyDetailsPath(locale, body.id)}>
        {t('阅读{{name}}的完整资料', { name: t(body.name) })}
      </a>
      <a
        className="source"
        href={`https://science.nasa.gov/${body.source}/`}
        target="_blank"
        rel="noreferrer"
      >
        {t('在 NASA 继续探索')}
        <ArrowUpRight className="external-arrow" aria-hidden="true" />
      </a>
    </>
  ) : (
    <>
      <div className="eyebrow">{t('我们的宇宙坐标')}</div>
      <h2 className="overview-title">
        {t('太阳系')}
        <span>THE SOLAR SYSTEM</span>
      </h2>
      <p className="description">
        {t('一颗恒星，八颗行星，和无数等待探索的世界。')}
        <br />
        {t('从这里，认识我们的宇宙家园。')}
      </p>
      <div className="overview-stats">
        <div>
          <strong>
            4.6<small> {t('十亿年')}</small>
          </strong>
          <span>{t('约形成于')}</span>
        </div>
        <div>
          <strong>
            8<small> {t('颗')}</small>
          </strong>
          <span>{t('行星')}</span>
        </div>
      </div>
      <div className="did-you-know">
        <span>
          <Orbit size={15} /> {t('引力，让一切相连')}
        </span>
        <p>
          {t(
            '越靠近太阳，行星公转越快。调快时间，观察水星与海王星截然不同的节奏。',
          )}
        </p>
      </div>
      <button className="primary-action" onClick={() => select('earth')}>
        {t('从地球出发')}
        <ArrowUpRight size={17} />
      </button>
      <div className="little-note">
        {t('点击天体或选择名称，即可抵近观察。')}
      </div>
    </>
  );
  const eclipse = useEclipseProgress(time);
  const moonCard =
    tab !== 'sandbox' &&
    !inspecting &&
    !ground &&
    selected === 'moon-moon' &&
    time !== null &&
    (usesDetailsSheet || !eclipse.event) ? (
      <MoonPhaseCard
        time={time}
        location={timedObserverLocation}
        preview={usesDetailsSheet}
        onOpen={() => (usesDetailsSheet ? setDetails(true) : setLunar(true))}
      />
    ) : null;
  const bodyPreview =
    !mercuryLessonOpen &&
    !inspecting &&
    previewEntry &&
    (moonCard ?? (
      <BodyPreviewCard entry={previewEntry} onOpen={() => setDetails(true)} />
    ));
  const mercuryLesson = mercuryLessonOpen && time !== null && (
    <MercurySolarDay
      start={mercuryStart}
      time={time}
      compact={usesDetailsSheet}
      onSeek={seekTime}
      onExit={closeMercuryLesson}
    />
  );
  const sandboxBodyEditor = sandboxEditing && (
    <>
      <SandboxBodyEditor
        run={sandboxRun}
        selected={selected}
        onChange={(field, value) => editSandboxBody(selected, field, value)}
        onReset={() => resetSandboxBody(selected)}
      />
      {selected === 'mercury' && (
        <p className="model-note">
          {t('水星太阳日演示需要标准历表和自转模型，沙盘使用独立的动力学模型。')}
        </p>
      )}
    </>
  );
  const interiorGuide = interior && layers && body && (
    <BodyInterior
      name={selectedMoon?.name ?? body.name}
      layers={layers}
      view={interior}
      panel={interiorPanel}
      compact={usesDetailsSheet}
      onChange={setInterior}
      onExit={() => setInterior(null)}
    />
  );
  const eclipseCard = !!eclipse.event || (eclipse.error && eclipseView);
  // Hiding a label must not take the name away from a screen reader, so the
  // text stays in the button and only leaves the picture.
  const actionLabel = actionLabels ? undefined : 'sr-only';
  return (
    <section
      className="observatory"
      aria-label={t('3D太阳系模拟器')}
      data-interior={inspecting}
      data-eclipse-active={!inspecting && !mercuryLessonOpen && !!eclipse.event}
      data-sandbox={tab === 'sandbox'}
      data-moon-card={!!moonCard && !usesDetailsSheet}
      data-action-labels={actionLabels}
      data-ground={ground}
      data-structure={structure}
    >
      <SolarScene
        onGroundDirection={setGroundDirection}
        onSelectStar={setSelectedStar}
        state={{
          locale,
          speed: speeds[speed],
          paused,
          interior:
            interior && layers
              ? {
                  ...interior,
                  layers,
                  panel: interiorPanel,
                  compact: usesDetailsSheet,
                  select: (index) =>
                    setInterior({ ...interior, selected: index }),
                }
              : null,
          orbits,
          orbitLineWidth,
          labels,
          belts: belts || structure,
          region: structure ? activeRegion.id : null,
          scale: displayScale,
          selected,
          view,
          reset,
          top,
          sandbox: sandboxRun
            ? {
                run: sandboxRun,
                speed: sandboxRate,
                paused: sandboxPaused,
                baseline: sandboxBaseline,
                trails: sandboxTrails,
              }
            : null,
          ground,
          attitude: sensor.attitude,
          cometId: isComet ? cometId : null,
          cometClose,
          epoch,
          textureQuality,
          shadows,
          shadowGuides,
          eclipseView,
          planetEventView,
          activeEclipse: eclipse.event,
          galaxy,
          stars,
          constellations,
          solarActivity,
          cometTails,
          realSizes,
          realSurface,
          realTerrain,
          systemView,
          observerLocation,
          observerView,
          observerLocationReady:
            observerLocationSource !== 'pending' &&
            observerLocationSource !== 'fallback',
          cameraPose,
        }}
        onSelect={select}
        onTime={reportTime}
        onAssetStatus={setNotice}
        onBodyTextureChange={setBodyTexture}
        sceneRef={scene}
      />
      <div className="vignette" />
      {ground && (
        <GroundControls
          direction={groundDirection}
          onPointAt={(id) => scene.current?.pointAtGroundBody(id)}
          time={
            sandboxRun
              ? sandboxRun.scenario.epoch + sandboxRun.shownDays * DAY_MS
              : (time ?? epoch ?? J2000_MS)
          }
          location={timedObserverLocation}
          source={observerLocationSource}
          onChange={updateObserverLocation}
          sensor={sensor}
          live={!sandboxRun && !paused && speed === 0 && nearNow}
          sandbox={!!sandboxRun}
          nightVision={nightVision}
          onNightVisionChange={setNightVision}
        />
      )}
      {!inspecting && !mercuryLessonOpen && !ground && eclipse.event && time !== null && (
        <EclipseProgressPanel
          key={eclipse.event.id}
          event={eclipse.event}
          time={time}
          onSeek={seekTime}
          onObserve={() => {
            select(eclipse.event!.type === 'solar' ? 'earth' : 'moon-moon');
            setShadows(true);
            setShadowGuides(true);
            setEclipseView(true);
          }}
        />
      )}
      {!inspecting && !mercuryLessonOpen && eclipse.error && eclipseView && (
        <button className="eclipse-retry panel" onClick={eclipse.retry}>
          {t('天象进度计算失败，点击重试')}
        </button>
      )}
      <header className="topbar">
        <button
          className="brand"
          onClick={home}
          aria-label={t('ORBIT 返回太阳系总览')}
        >
          <Orbit strokeWidth={1.3} />
          <span className="follow-status">
            ORBIT<i>{t('太阳系漫游')}</i>
          </span>
        </button>
        <Tabs
          value={tab}
          onValueChange={(v) => {
            setInterior(null);
            setTab(String(v));
            if (v === 'structure') goRegion(region);
            else if (v === 'explore') home();
            else {
              setGround(false);
              setObserverView(null);
              locationTicket.current++;
            }
          }}
        >
          <TabsList className="view-tabs segmented-tabs">
            <TabsTrigger value="explore">
              <Globe2 />
              {t('自由探索')}
            </TabsTrigger>
            <TabsTrigger value="structure">
              <Layers3 />
              {t('太阳系结构')}
            </TabsTrigger>
            <TabsTrigger value="sandbox">
              <FlaskConical />
              {t('沙盘')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="header-actions">
          <span className="live">
            <i />
            {!running
              ? t('模拟暂停')
              : sandboxRun
                ? t('沙盘演算中')
                : t('按日期演算')}
          </span>
          <div className="observation-actions">
            {tab !== 'sandbox' && !ground && (
              <div className="astronomy-actions">
                <button
                  className="icon-button header-events-button"
                  aria-label={t('近期天象')}
                  title={t('近期天象')}
                  onClick={() => {
                    setPlannerStart(null);
                    setAstronomy(true);
                  }}
                >
                  <CalendarDays size={18} />
                  <span className={actionLabel}>{t('近期天象')}</span>
                </button>
              </div>
            )}
            <button
              className="icon-button header-share-button"
              aria-label={t('分享此刻所见')}
              title={sandboxScenario ? t('分享这个沙盘') : t('分享此刻所见')}
              hidden={ground}
              onClick={openShare}
            >
              <Share2 />
            </button>
          </div>
          <a
            className="icon-button header-app-store-link"
            href={appStoreUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={t('在 App Store 下载')}
            title={t('在 App Store 下载')}
          >
            <Download aria-hidden="true" />
          </a>
          <LanguagePicker />
          <button
            className="icon-button"
            aria-label={t('显示设置')}
            title={t('显示设置')}
            onClick={() => setSettings(true)}
          >
            <SlidersHorizontal />
          </button>
          <button
            className="icon-button"
            aria-label={t('导航帮助')}
            title={t('导航帮助')}
            onClick={() => setHelp(true)}
          >
            <HelpCircle />
          </button>
          <button
            className="icon-button fullscreen"
            aria-label={fullscreen ? t('退出全屏') : t('进入全屏')}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </header>
      <div className="scene-caption">
        <p>
          {tab === 'structure'
            ? t('从恒星，到星际空间。')
            : t('在宇宙中，找到我们。')}
        </p>
      </div>
      {dawnStep !== null && tab === 'explore' && !ground && (
        <section className="dawn-tour glass" aria-label={t('沿黎明号任务探索')}>
          <div className="eyebrow">{t('沿黎明号任务探索')} · {dawnStep + 1}/2</div>
          <h2>{t(dawnTour[dawnStep].id === 'vesta' ? '灶神星' : '谷神星')} <small>{dawnTour[dawnStep].period}</small></h2>
          <p>{t(dawnTour[dawnStep].fact)}</p>
          <p className="dawn-tour-note">{t('历史年月仅为任务事实；当前模型为二体近似示意，导览不改变模拟时间。')}</p>
          <a href={bodyDetailsPath(locale, dawnTour[dawnStep].id)}>{t('查看完整资料')}</a>
          <div className="dawn-tour-actions">
            <button type="button" disabled={dawnStep === 0} onClick={() => { setDawnStep(0); select(dawnTour[0].id); }}>
              {t('上一站')}
            </button>
            <button type="button" disabled={dawnStep === 1} onClick={() => { setDawnStep(1); select(dawnTour[1].id); }}>
              {t('下一站')}
            </button>
            <button type="button" onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete('tour');
              window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
              setDawnStep(null);
            }}>
              {t('退出')}
            </button>
          </div>
        </section>
      )}
      <div className="side-rail rail-start">
        <section
          ref={regionList}
          className={`catalog glass ${
            tab === 'explore'
              ? 'catalog-body'
              : tab === 'sandbox'
                ? 'catalog-sandbox'
                : 'catalog-regions'
          }`}
          aria-label={
            tab === 'explore'
              ? t('选择天体')
              : tab === 'sandbox'
                ? t('沙盘模式')
                : t('选择太阳系区域')
          }
        >
          <h2 className="sr-only">
            {tab === 'explore'
              ? t('天体导航')
              : tab === 'sandbox'
                ? t('沙盘模式')
                : t('太阳系结构')}
          </h2>
          <div className="catalog-title">
            {tab === 'explore'
              ? t('天体导航')
              : tab === 'sandbox'
                ? t('沙盘模式')
                : t('由内向外')}
            <span>
              {tab === 'explore'
                ? `01 — ${bodies.length + comets.length + asteroids.length}`
                : tab === 'sandbox'
                  ? t('牛顿引力')
                  : '01 — 07'}
            </span>
          </div>
          {tab === 'sandbox' ? (
            <SandboxPanel
              run={sandboxRun}
              selected={selected}
              baseline={sandboxBaseline}
              trails={sandboxTrails}
              onEnter={enterSandbox}
              onLeave={leaveSandbox}
              onRestart={startSandboxOver}
              onSelect={select}
              onRemove={removeSandboxBody}
              onAdd={addSandboxBody}
              onBaselineChange={setSandboxBaseline}
              onTrailsChange={setSandboxTrails}
              moons={!!sandboxScenario?.moons}
              onMoonsChange={setSandboxMoons}
              editor={
                sandboxEditing ? (
                  <SandboxBodyEditor
                    compact
                    run={sandboxRun}
                    selected={selected}
                    onChange={(field, value) =>
                      editSandboxBody(selected, field, value)
                    }
                    onReset={() => resetSandboxBody(selected)}
                    onBack={deselect}
                    onMore={() => setDetails(true)}
                  />
                ) : undefined
              }
            />
          ) : tab === 'explore' ? (
            <BodyNavigation
              selected={selected}
              onSelect={select}
              label={followLabel}
            />
          ) : (
            regions.map((r, i) => (
              <button
                key={r.id}
                aria-pressed={region === r.id}
                className={`region-option ${region === r.id ? 'active' : ''}`}
                onClick={() => goRegion(r.id)}
              >
                <span className="body-number">0{i + 1}</span>
                <span>
                  {t(r.name)}
                  <small>{t(r.range)}</small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))
          )}
          <div className="catalog-footer">
            <span className="tiny-cross">+</span>
            {tab === 'explore'
              ? t('点击天体，开启近距离观察')
              : tab === 'sandbox'
                ? t('点质量近似 · 地球以地月质心参与计算')
                : t('距离单位 AU ≈ 1.496 亿公里')}
          </div>
        </section>
        {!mercuryLessonOpen && !inspecting && !bodyPreview && (
          <button
            className="mobile-info glass phone-body-info"
            title={structure ? t(activeRegion.name) : t('天体信息')}
            onClick={() => setDetails(true)}
          >
            <Info size={16} />
            <span className={actionLabel}>
              {structure ? t(activeRegion.name) : t('天体信息')}
            </span>
            {structure && <small>{t(activeRegion.range)}</small>}
          </button>
        )}
      </div>
      {tab !== 'sandbox' && (
        <a
          className="astronomy-button desktop-event-guide"
          href={eventsIndexPath(locale)}
          onClick={openEventGuide}
          title={t('天象百科')}
        >
          <Sparkles size={18} />
          <span className={actionLabel}>{t('天象百科')}</span>
        </a>
      )}
      {!usesDetailsSheet && moonCard}
      {eclipseCard && bodyPreview && (
        <div className="body-preview beside-eclipse">{bodyPreview}</div>
      )}
      {mercuryLessonOpen ? (
        !usesDetailsSheet && mercuryLesson
      ) : inspecting ? (
        !usesDetailsSheet && interiorGuide
      ) : (
        <aside className="info-panel glass">
          {/* While a run is on, this column edits the selected body instead of
            reciting catalogue figures the simulation has already left behind. */}
          {sandboxEditing ? (
            sandboxBodyEditor
          ) : tab === 'structure' && !body ? (
            <>
              <div className="eyebrow">
                {t('结构档案 /')}
                {activeRegion.en}
              </div>
              <div className="detail-heading region-detail-heading">
                <h2 className="region-heading">{t(activeRegion.name)}</h2>
                <ConceptHint
                  label={t(
                    '区域边界为示意，并非硬边界；奥尔特云为推测结构。尘埃粒子数量与密度经过艺术化处理。',
                  )}
                />
              </div>
              <StructureDossier region={activeRegion} locale={locale} t={t} />
            </>
          ) : (
            readout
          )}
        </aside>
      )}
      <div className="side-rail rail-end">
        {!mercuryLessonOpen && !inspecting && !bodyPreview && (
          <button
            className="mobile-info glass"
            title={t('天体信息')}
            onClick={() => setDetails(true)}
          >
            <Info size={16} />
            <span className={actionLabel}>{t('天体信息')}</span>
          </button>
        )}
        <div className="view-tools glass">
          <button
            className="icon-button"
            aria-label={t('定位并查看地球')}
            title={t(
              sandboxEarthAvailable
                ? '定位并查看地球'
                : '沙盘中没有地球，无法查看定位。',
            )}
            disabled={!sandboxEarthAvailable}
            onClick={locateEarth}
          >
            <LocateFixed />
          </button>
          <button
            className={`icon-button ${top && !ground ? 'active' : ''}`}
            aria-label={t('切换俯视角度')}
            title={t('俯视轨道')}
            onClick={() => {
              setGround(false);
              setObserverView(null);
              locationTicket.current++;
              setInterior(null);
              setTop((v) => !v);
            }}
          >
            <Layers3 />
          </button>
          <button
            className={`icon-button ${ground ? 'active' : ''}`}
            aria-label={t('地表观星')}
            title={t(
              sandboxEarthAvailable
                ? '地表观星'
                : '沙盘中没有地球，无法进入地表视角。',
            )}
            disabled={!sandboxEarthAvailable}
            aria-pressed={ground}
            onClick={() => enterGround()}
          >
            <Telescope />
          </button>
        </div>
      </div>
      <div className="bottom-area">
        {usesDetailsSheet && (mercuryLesson || interiorGuide)}
        {!eclipseCard && bodyPreview && (
          <div className="body-preview">{bodyPreview}</div>
        )}
        {ground && (
          <NamedStarCard
            star={stars ? selectedStar : null}
            onDismiss={() => setSelectedStar(null)}
          />
        )}
        <div className="scene-meta">
          <span className="follow-status">
            <i />
            <span className="follow-name">
              {ground
                ? t('地表观星')
                : isComet
                  ? t('{{v0}} · {{v1}}', {
                      v0: t(cometClose ? '正在跟随' : '轨道全景'),
                      v1: followLabel,
                    })
                  : followLabel
                    ? t('正在跟随 · {{v0}}', { v0: followLabel })
                    : tab === 'structure'
                      ? t(activeRegion.name)
                      : t('太阳系全景')}
            </span>
            {!ground && motion && (
              <span className="follow-motion" title={motionFrame}>
                {motionReadout}
              </span>
            )}
          </span>
          <span className="scale-status">
            {ground
              ? t(
                  realSizes
                    ? '实际视角大小 · 方位准确'
                    : '天体放大演示 · 方位准确',
                )
              : sandboxScenario?.moons && !realSizes
                ? t('卫星间距示意 · 天体已放大')
                : realSizes
                  ? displayScale === 'distance'
                    ? t('大小与距离采用同一比例')
                    : t('天体大小按真实比例 · 距离示意')
                  : displayScale === 'distance'
                    ? t('距离按比例 · 天体已放大')
                    : t('演示比例 · 距离与天体大小已调整')}
          </span>
        </div>
        <section className="timeline glass" aria-label={t('时间控制')}>
          <div className="playback">
            <button
              className="play-button"
              aria-label={running ? t('暂停运行') : t('开始运行')}
              onClick={() =>
                sandboxRun ? setSandboxPaused((v) => !v) : setPaused((v) => !v)
              }
            >
              {running ? (
                <Pause size={20} fill="currentColor" />
              ) : (
                <Play size={20} fill="currentColor" />
              )}
            </button>
            <div>
              <span>{t('时间流速')}</span>
              <strong>{speedLabel(clockSpeeds[clockSpeed], t)}</strong>
            </div>
          </div>
          <div className="speed-control">
            <Slider
              aria-label={t('时间流速')}
              min={0}
              max={clockSpeeds.length - 1}
              step={1}
              value={[clockSpeed]}
              onValueChange={(v) => {
                const next = Array.isArray(v) ? v[0] : v;
                if (sandboxRun) setSandboxSpeed(next);
                else setSpeed(next);
              }}
            />
            <div className="speed-markers" aria-hidden="true">
              {clockSpeeds.map((value, index) => (
                <span
                  key={`${value}-${index}`}
                  className={`speed-marker${speedMarkerModifier(value, clockSpeeds)}`}
                  data-speed-index={index}
                  style={
                    {
                      '--speed-position': `${
                        (index / (clockSpeeds.length - 1)) * 100
                      }%`,
                    } as CSSProperties
                  }
                >
                  {speedLabel(value, t)}
                </span>
              ))}
            </div>
          </div>
          {sandboxRun ? (
            <>
              <div
                className="simulation-clock sandbox-clock"
                aria-label={`${t('沙盘已运行的模拟时间')}: ${elapsedLabel(sandboxRun.shownDays, t)}; ${t('自 {{date}} 分叉', { date: utcMinuteLabel(sandboxScenario!.epoch) })}`}
              >
                <span>{t('已运行')}</span>
                <strong>{elapsedLabel(sandboxRun.shownDays, t)}</strong>
                <small>
                  <time
                    dateTime={new Date(sandboxScenario!.epoch).toISOString()}
                  >
                    {t('自 {{date}} 分叉', {
                      date: utcMinuteLabel(sandboxScenario!.epoch),
                    })}
                  </time>
                </small>
              </div>
              <button
                className="now-button"
                aria-label={t('回到分叉时刻，保留所有改动')}
                title={t('回到分叉时刻，保留所有改动')}
                onClick={rewindSandbox}
              >
                <RotateCcw size={16} />
                <span>{t('重置')}</span>
              </button>
            </>
          ) : (
            <>
              <div
                className="simulation-clock"
                aria-label={t('观测地当地时间 · {{zone}}', { zone: clockZone })}
                title={observerLocation.timeZone ?? clockZone}
              >
                <span>
                  {t('当地时间')} · {clockZone}
                </span>
                <strong>
                  {clockLabel ? clockLabel.slice(0, 10) : t('正在同步')}
                </strong>
                <small data-zone={clockZone}>
                  {clockLabel ? clockLabel.slice(11) : '—'}
                </small>
              </div>
              <button
                className="jump-button"
                aria-label={t('跳到指定时间')}
                title={t('跳到指定时间')}
                onClick={() => setTimeJump(true)}
              >
                <CalendarClock size={16} />
              </button>
              <button
                className="now-button"
                aria-label={t('回到当前时间并实时运行')}
                title={t('回到当前时间并实时运行')}
                onClick={() => {
                  seekTime(Date.now(), true);
                }}
              >
                <RotateCcw size={16} />
                <span>{t('现在')}</span>
              </button>
            </>
          )}
        </section>
        <footer className="footer">
          <div className="footer-hints">
            <span>{t(ground ? '拖动转向' : '拖动旋转')}</span>
            <b>·</b>
            <span>{t('滚轮 / 双指缩放')}</span>
            <b>·</b>
            <span>{t(ground ? '方向键转向' : 'W A S D 平移')}</span>
            <b>·</b>
            <span>{t('空格暂停')}</span>
          </div>
          <div className="footer-links">
            <a
              className="footer-app-store-link"
              href={appStoreUrl}
              target="_blank"
              rel="noreferrer"
            >
              {t('在 App Store 下载')}
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <button onClick={() => setHelp(true)}>
              {t('模型说明与来源')}
              <ArrowUpRight size={12} />
            </button>
            <GitHubLink label={t('在 GitHub 查看源代码')} />
          </div>
        </footer>
      </div>
      {notice && (
        <output className="notice">
          {t(notice)}
          <button onClick={() => setNotice('')} aria-label={t('关闭提示')}>
            <X size={16} />
          </button>
        </output>
      )}
      {shareView && (
        <ShareDialog
          open={share}
          onOpenChange={setShare}
          view={shareView}
          capture={capture}
        />
      )}
      <TimeJump
        open={timeJump}
        onOpenChange={setTimeJump}
        time={time ?? J2000_MS}
        clock={timedObserverLocation}
        onSeek={seekTime}
      />
      <AstronomyPanel
        open={astronomy}
        onOpenChange={(open) => {
          setAstronomy(open);
          if (!open) {
            setPlannerStart(null);
            setPlannerSite(undefined);
          }
        }}
        tab={astronomyKind}
        onGuide={openEventGuide}
        onTabChange={setAstronomyKind}
        onEarthEvent={(ms) => { seekTime(ms); select('earth'); setTop(false); }}
        time={plannerStart ?? time ?? J2000_MS}
        location={
          plannerSite ? solarEclipse2027SiteLocation(plannerSite) : timedObserverLocation
        }
        referenceSite={plannerSite?.name}
        onPlanetEvent={(ms, body, kind) => {
          seekTime(ms);
          select(body);
          setTop(false);
          if (kind) setPlanetEventView({ body, kind });
        }}
        onEclipse={(ms, kind) => {
          seekTime(ms);
          select(kind === 'solar' ? 'earth' : 'moon-moon');
          setShadows(true);
          setShadowGuides(true);
          setEclipseView(true);
          setSpeed(1);
        }}
      />
      <LunarPanel
        open={lunar && tab !== 'sandbox'}
        onOpenChange={setLunar}
        onSeek={(ms) => {
          seekTime(ms);
          select('moon-moon');
        }}
        time={time ?? J2000_MS}
        location={timedObserverLocation}
      />
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent
          closeLabel={t('Close')}
          className="orbit-dialog settings-dialog"
        >
          <PanelTitle onDismiss={() => setSettings(false)}>{t('观测设置')}</PanelTitle>
          <DialogDescription>{t('调整你的太空观测视图。')}</DialogDescription>
          <Tabs
            value={settingsTab}
            onValueChange={(value) => setSettingsTab(String(value))}
            className="settings-tabs"
          >
            <TabsList
              variant="line"
              className="settings-tabs-list"
              aria-label={t('设置分类')}
            >
              <TabsTrigger value="layout">{t('布局')}</TabsTrigger>
              <TabsTrigger value="environment">{t('环境')}</TabsTrigger>
              <TabsTrigger value="phenomena">{t('天象')}</TabsTrigger>
              <TabsTrigger value="textures">{t('材质')}</TabsTrigger>
              <TabsTrigger value="layers">{t('图层')}</TabsTrigger>
            </TabsList>
            <TabsContent
              value="layout"
              className="settings-tab-panel layout-tab-panel"
            >
              <LayoutSettings
                realSizes={realSizes}
                scale={displayScale}
                distanceLocked={!ground && (isComet || tab === 'structure')}
                ground={ground}
                actionLabels={actionLabels}
                onRealSizesChange={(value) => {
                  setInterior(null);
                  setRealSizes(value);
                }}
                onScaleChange={(value) => {
                  setInterior(null);
                  setScale(value);
                }}
                onActionLabelsChange={setActionLabels}
              />
            </TabsContent>
            <TabsContent value="environment" className="settings-tab-panel">
              <SettingRow icon={Telescope}>
                <label htmlFor="galaxy">{t('银河背景')}</label>
                <Switch
                  id="galaxy"
                  checked={galaxy}
                  onCheckedChange={setGalaxy}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '低亮度银河全景，按银道坐标对齐到真实天区，保留暗色太空背景，避免掩盖天体。',
                )}
              </p>
              <SettingRow icon={Star}>
                <label htmlFor="stars">{t('真实星空')}</label>
                <Switch
                  id="stars"
                  checked={stars}
                  onCheckedChange={(enabled) => {
                    setStars(enabled);
                    if (!enabled) setSelectedStar(null);
                  }}
                />
              </SettingRow>
              <SettingRow icon={Waypoints}>
                <label htmlFor="constellations">{t('星座连线')}</label>
                <Switch
                  id="constellations"
                  checked={constellations}
                  onCheckedChange={setConstellations}
                  disabled={!stars}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '《耶鲁亮星星表》9,096 颗肉眼可见恒星，按 J2000 赤道坐标定位，亮度与颜色来自实测星等与 B−V 色指数，并按自行推算到当前模拟年份。星座连线为国际天文学联合会 88 星座的传统连线；打开「标签」后显示星座名称。',
                )}
              </p>
              <SettingRow icon={Sun}>
                <label htmlFor="solar-activity">{t('太阳活动效果')}</label>
                <Switch
                  id="solar-activity"
                  checked={solarActivity}
                  onCheckedChange={setSolarActivity}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '日冕、日珥与黑子跟随模拟时间；暂停时冻结。实时变化缓慢，调至「1 天 / 秒」可观察生长、消散和自转。按典型时间尺度生成的科普示意，不代表该日期实测活动。',
                )}
              </p>
            </TabsContent>
            <TabsContent value="phenomena" className="settings-tab-panel">
              <SettingRow icon={Sparkles}>
                <label htmlFor="comet-tails">{t('彗发与彗尾')}</label>
                <Switch
                  id="comet-tails"
                  checked={cometTails}
                  onCheckedChange={setCometTails}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '柔和彗发、蓝色离子尾与弯曲尘埃尾，随模拟时间和日距变化。形态与大小为科普示意；关闭可减少绘制开销。',
                )}
              </p>
              <SettingRow icon={Eclipse}>
                <label htmlFor="shadows">{t('动态食影')}</label>
                <Switch
                  id="shadows"
                  checked={shadows}
                  onCheckedChange={setShadows}
                />
              </SettingRow>
              <SettingRow icon={ScanLine}>
                <label htmlFor="shadow-guides">{t('食影轮廓与轨迹')}</label>
                <Switch
                  id="shadow-guides"
                  checked={shadowGuides}
                  onCheckedChange={setShadowGuides}
                  disabled={!shadows}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '按物理距离和半径计算表面食影；蓝色为本影边界，金色为半影，紫色为伪本影。可从“近期天象”跳到食甚，再以 1 分钟/秒慢放。没有遮挡时不会出现食影。',
                )}
              </p>
              <div className="shadow-legend" aria-label={t('食影图例')}>
                <span className="umbra-key">{t('本影')}</span>
                <span className="penumbra-key">{t('半影')}</span>
                <span className="antumbra-key">{t('伪本影（环食）')}</span>
                <span>
                  {t('日食：完整食带与中心线；其他食影：过去 90 分钟轨迹')}
                </span>
              </div>
            </TabsContent>
            <TabsContent value="textures" className="settings-tab-panel">
              <SettingRow icon={ImageIcon}>
                <span id="texture-quality-label">{t('贴图质量')}</span>
                <Select
                  value={textureQuality}
                  onValueChange={(value) => {
                    if (isTextureQuality(value)) setTextureQuality(value);
                  }}
                >
                  <SelectTrigger aria-labelledby="texture-quality-label">
                    <SelectValue>
                      {t(textureQualityLabels[textureQuality])}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(textureQualityLabels).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {t(label)}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </SettingRow>
              <SettingRow icon={Sunrise}>
                <label htmlFor="real-surface">{t('真实地形光照')}</label>
                <Switch
                  id="real-surface"
                  checked={realSurface}
                  onCheckedChange={setRealSurface}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '依据真实高程呈现山脊与坑洼的精细明暗，单独开启不改变轮廓，也不计算山体投影。与几何开关可独立使用；仅为正在跟随的类地行星或月球加载。',
                )}
              </p>
              <SettingRow icon={Mountain}>
                <label htmlFor="real-terrain">{t('真实地形几何')}</label>
                <Switch
                  id="real-terrain"
                  checked={realTerrain}
                  onCheckedChange={setRealTerrain}
                />
              </SettingRow>
              <p className="model-note">
                {t(
                  '根据真实高程改变地表和轮廓，起伏做 6 倍视觉增强，近看更明显。仅为正在跟随的水星、金星、地球、火星或月球加载，增加内存与渲染开销。',
                )}
              </p>
              <p className="model-note">
                {t(
                  '高清按需加载到正在跟随的天体和银河背景，切换目标会释放旧高清材质。自动模式在手机或省流量环境使用 2K。超清更耗显存与流量。',
                )}
              </p>
              <p className="model-note">
                {t(
                  '地球海平面以下按海面显示。金星保留云层贴图，叠加地形仅用于示意。巨行星采用观测扁率和大气外观，没有固体地形。',
                )}
              </p>
              <p className="model-note">
                {t(
                  '实际最高：地球、月球、水星、火星和银河 8K；太阳、木星、土星、金星云层 4K；天王星 4K、海王星 2K；冥王星使用 2K 的 NASA/JPL 科普示意图。',
                )}
              </p>
            </TabsContent>
            <TabsContent value="layers" className="settings-tab-panel">
              <SettingRow icon={Orbit}>
                <label htmlFor="orbits">{t('公转轨道')}</label>
                <Switch
                  id="orbits"
                  checked={orbits}
                  onCheckedChange={setOrbits}
                />
              </SettingRow>
              <div className="setting-row orbit-line-width-setting">
                <span id="orbit-line-width-label">{t('轨道线粗细')}</span>
                <Slider
                  aria-labelledby="orbit-line-width-label"
                  aria-valuetext={t('{{width}} 像素', {
                    width: orbitLineWidth,
                  })}
                  className="orbit-line-width-slider"
                  max={MAX_ORBIT_LINE_WIDTH}
                  min={MIN_ORBIT_LINE_WIDTH}
                  onValueChange={(value) =>
                    setOrbitLineWidth(
                      typeof value === 'number'
                        ? value
                        : (value[0] ?? DEFAULT_ORBIT_LINE_WIDTH),
                    )
                  }
                  step={ORBIT_LINE_WIDTH_STEP}
                  value={[orbitLineWidth]}
                />
                <output>
                  {t('{{width}} 像素', { width: orbitLineWidth })}
                </output>
              </div>
              <SettingRow icon={Tags}>
                <label htmlFor="labels">{t('天体名称')}</label>
                <Switch
                  id="labels"
                  checked={labels}
                  onCheckedChange={setLabels}
                />
              </SettingRow>
              <SettingRow icon={CircleDotDashed}>
                <label htmlFor="belts">{t('小天体与外围结构')}</label>
                <Switch id="belts" checked={belts} onCheckedChange={setBelts} />
              </SettingRow>
            </TabsContent>
          </Tabs>
          <p className="settings-persistence">
            <span aria-hidden="true">✓</span> {t('设置会保存在此设备')}
          </p>
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent
          closeLabel={t('Close')}
          className="orbit-dialog help-dialog"
        >
          <PanelTitle onDismiss={() => setHelp(false)}>{t('开始你的太空漫游')}</PanelTitle>
          <DialogDescription>
            {t('选中一个天体，镜头会靠近并跟随它。')}
          </DialogDescription>
          <Tabs
            value={helpTab}
            onValueChange={(value) => setHelpTab(String(value))}
            className="settings-tabs"
          >
            <TabsList
              variant="line"
              className="settings-tabs-list"
              aria-label={t('帮助分类')}
            >
              <TabsTrigger value="operation">{t('操作')}</TabsTrigger>
              <TabsTrigger value="model">{t('模型')}</TabsTrigger>
              <TabsTrigger value="sources">{t('来源')}</TabsTrigger>
            </TabsList>
            <TabsContent value="operation" className="settings-tab-panel">
              <div className="help-grid">
                <div>
                  <strong>
                    <Mouse aria-hidden="true" size={19} />
                    {t('鼠标')}
                  </strong>
                  <p>
                    {t('左键拖动旋转')}
                    <br />
                    {t('滚轮缩放')}
                    <br />
                    {t('右键拖动平移')}
                  </p>
                </div>
                <div>
                  <strong>
                    <Hand aria-hidden="true" size={19} />
                    {t('触屏')}
                  </strong>
                  <p>
                    {t('单指拖动旋转')}
                    <br />
                    {t('双指捏合缩放')}
                    <br />
                    {t('双指拖动平移')}
                  </p>
                </div>
                <div>
                  <strong>
                    <Keyboard aria-hidden="true" size={19} />
                    {t('键盘')}
                  </strong>
                  <p>
                    {t('WASD / 方向键平移')}
                    <br />
                    {t('+ / − 缩放 · 空格暂停')}
                    <br />
                    {t('R 返回总览 · Esc 解除跟随')}
                  </p>
                </div>
              </div>
              <div className="help-callouts">
                <p>
                  <strong>{t('天体导航')}</strong>
                  {t(
                    '在天体导航中展开卫星目录，可以单独跟随每颗卫星并阅读其介绍。使用底部控件调速或暂停。',
                  )}
                </p>
                <p>
                  <strong>{t('观测地点')}</strong>
                  {t(
                    '观测地点在地球的天体信息中设置，用于日出日落与日月食的当地可见性。',
                  )}
                </p>
              </div>
            </TabsContent>
            <TabsContent value="model" className="settings-tab-panel">
              <ModelHelp t={t} />
            </TabsContent>
            <TabsContent value="sources" className="settings-tab-panel">
              <div className="model-explainer source-list">
                <h3>{t('知识来源：')}</h3>
                <p>
                  <a
                    href="https://science.nasa.gov/solar-system/planets/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('NASA 行星')}
                  </a>
                  {' · '}
                  <a
                    href="https://science.nasa.gov/solar-system/kuiper-belt/facts/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('柯伊伯带')}
                  </a>
                  {' · '}
                  <a
                    href="https://science.nasa.gov/solar-system/oort-cloud/facts/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('奥尔特云')}
                  </a>
                </p>
                <h3>{t('参数参考：')}</h3>
                <p>
                  <a
                    href="https://ssd.jpl.nasa.gov/planets/phys_par.html"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('JPL 行星参数')}
                  </a>
                  、{' '}
                  <a
                    href="https://github.com/cosinekitty/astronomy"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Astronomy Engine
                  </a>
                </p>
                <h3>{t('纹理：')}</h3>
                <p>
                  <a
                    href="https://www.solarsystemscope.com/textures/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Solar System Scope
                  </a>
                  ，{' '}
                  <a
                    href="https://creativecommons.org/licenses/by/4.0/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    CC BY 4.0
                  </a>
                  。{t('纹理含增强色彩及未测绘区域的示意填充。')}
                </p>
                <p>
                  <a
                    href="/textures/satellites/CREDITS.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('卫星与冥王星的表面来源（冥王星和冥卫一南部缺测，海卫二为均匀灰色示意）')}
                  </a>
                  {
                    ' · USGS · NASA/JPL-Caltech/Space Science Institute · New Horizons (NASA/JHUAPL/SwRI/LPI)'
                  }
                </p>
                <h3>{t('真实地形：')}</h3>
                <p>
                  <a
                    href="https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('USGS MESSENGER 水星 DEM')}
                  </a>
                  {' · '}
                  <a
                    href="https://planetarymaps.usgs.gov/mosaic/Venus_Magellan_Topography_Global_4641m_v02.tif"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('USGS Magellan 金星地形')}
                  </a>
                  {' · '}
                  <a
                    href="https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2/ETOPO2v2-2006/ETOPO2v2g/raw_binary/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('NOAA ETOPO2 全球地形')}
                  </a>
                  {' · '}
                  <a
                    href="https://pds-geosciences.wustl.edu/missions/mgs/megdr.html"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('NASA PDS MOLA 火星地形')}
                  </a>
                  {' · '}
                  <a
                    href="https://pgda.gsfc.nasa.gov/products/95"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('NASA Goddard LOLA 月球地形')}
                  </a>
                  。
                  {t('本地高程图仅在开启几何开关并跟随支持地形的天体时加载。')}
                </p>
                <h3>{t('法律信息：')}</h3>
                <p>
                  <a href={privacyPath(locale)}>{t('隐私政策')}</a>
                  {' · '}
                  <a href={aboutPath(locale)}>{t('关于与联系')}</a>
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
      <Sheet open={details} onOpenChange={setDetails}>
        <SheetContent
          closeLabel={t('Close')}
          side="bottom"
          className="mobile-details"
        >
          <PanelTitle sheet onDismiss={() => setDetails(false)}>
            {sandboxEditing
              ? t(sandboxRun.liveSpec(selected)?.name ?? '沙盘模式')
              : structure
                ? t(activeRegion.name)
                : t(
                    (isComet ? activeComet.name : undefined) ??
                      selectedAsteroid?.name ??
                      selectedMoon?.name ??
                      body?.name ??
                      '太阳系知识',
                  )}
          </PanelTitle>
          <SheetDescription>
            {t(
              sandboxEditing
                ? '调整这颗天体的参数，观察它如何改变轨迹。'
                : structure
                  ? structureEncyclopedia
                  : '探索天体的特征与运行规律。',
            )}
          </SheetDescription>
          <div className="sheet-body">
            {selected === 'moon-moon' && tab !== 'sandbox' && (
              <button
                className="secondary-action"
                onClick={() => {
                  setDetails(false);
                  setLunar(true);
                }}
              >
                {t('月相与观月')}
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
            {previewEntry && <BodyPortrait id={previewEntry.data.id} />}
            {/* A phone has no information column, so the sandbox editor reaches
                it through the same sheet the catalogue entries use. */}
            {sandboxEditing ? (
              sandboxBodyEditor
            ) : structure ? (
              <StructureDossier region={activeRegion} locale={locale} t={t} />
            ) : (
              readout
            )}
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
}

export default function Home({
  initialLocale,
  initialMessages,
}: {
  initialLocale?: Locale;
  initialMessages?: Record<string, string>;
}) {
  return (
    <I18nProvider
      initialLocale={initialLocale}
      initialMessages={initialMessages}
    >
      <main className="observatory-page">
        <ObservatoryView />
        <HomeOverview />
      </main>
    </I18nProvider>
  );
}
