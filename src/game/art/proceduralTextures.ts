import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { DECAL_KINDS, decalTextureKey, type DecalKind } from '../maps/decals';
import {
  PROP_SPECS,
  letteredTextureKey,
  litTextureKey,
  propTextureKey,
  type PropKind,
} from '../maps/props';
import { TILESET_IDS, TILESETS, tilesetTextureKey, type TilesetId } from '../maps/tilesets';
import { paintCourtLines, paintLightPool, paintLightShaft, paintLooseBalls } from './clubDecals';
import {
  paintBallBasket,
  paintBallMachine,
  paintBanner,
  paintBench,
  paintBenchWithRacket,
  paintChairs,
  paintClock,
  paintCourtSign,
  paintDoorway,
  paintNet,
  paintNoticeBoard,
  paintPhotoFrame,
  paintPlant,
  paintRacketBag,
  paintReceptionDesk,
  paintScoreboard,
  paintTrophyCase,
  paintVendingMachine,
  paintWaterCooler,
  paintWindow,
} from './clubProps';
import { paintClubTileset } from './clubTileset';
import { paintIceGlare, paintRinkMarkings } from './rinkDecals';
import {
  paintBenchWithSkates,
  paintBleachers,
  paintCocoaStand,
  paintLockers,
  paintPhotoSpot,
  paintRentalCounter,
  paintResurfacer,
  paintRinkSign,
  paintArenaSign,
  paintHockeyBanner,
  paintSkatingBanner,
  paintHockeyScoreboard,
  paintSkateNightSign,
  paintSkateAid,
  paintSkateShelves,
  paintSnowflakeBanner,
  paintSnowman,
  paintStringLights,
  paintWinterTree,
  paintWreath,
} from './rinkProps';
import { paintRinkTileset } from './rinkTileset';
import {
  paintFallenLeaves,
  paintFootbridge,
  paintLilyPads,
  paintWildflowerPatch,
} from './parkDecals';
import {
  paintBirch,
  paintBirdhouse,
  paintBoulder,
  paintFlowerBed,
  paintLampPost,
  paintLog,
  paintMaple,
  paintOak,
  paintParkBench,
  paintPhotoPost,
  paintPicnicTable,
  paintPine,
  paintRailFence,
  paintReeds,
  paintShrub,
  paintStump,
  paintTrailSign,
  paintTrashBin,
  paintViewer,
  paintWildflowers,
} from './parkProps';
import { paintParkTileset } from './parkTileset';
import {
  BIRD_FRAME,
  DUCK_FRAME,
  LEAF_FRAME,
  paintBirdSheet,
  paintDuckSheet,
  paintLeafSheet,
  paintFirefly,
} from './wildlifeArt';
import type { IndicatorIcon } from '../interactions/types';
import {
  EMOTES,
  GLYPHS,
  paintEmote,
  paintExitArrow,
  paintIndicator,
  paintSparkle,
  paintWaterGlint,
  type Emote,
} from './indicatorArt';
import type { PixelBuffer } from './pixelBuffer';
import {
  paintBush,
  paintFence,
  paintMemoryBoard,
  paintRock,
  paintShadow,
  paintSign,
  paintTree,
} from './sandboxObjects';
import { paintSandboxTileset } from './sandboxTileset';
import {
  paintBasketballHoop,
  paintCar,
  paintGarbageBins,
  paintHedge,
  paintHopscotch,
  paintHouse,
  paintHydrant,
  paintMailbox,
  paintManhole,
  paintNeighborhoodSign,
  paintPicketFence,
  paintShop,
  paintStopSign,
  paintStreetGlow,
  paintStreetSign,
  paintTownSign,
} from './suburbProps';
import { paintSuburbTileset } from './suburbTileset';
import { paintZooTileset } from './zooTileset';
import { paintCampusTileset } from './campusTileset';
import { paintCaliforniaTileset } from './californiaTileset';
import {
  NOREN_COLORS,
  paintBbqTable,
  paintBobaStall,
  paintCoffeeStall,
  paintDumplingStall,
  paintGalleryWall,
  paintGardenGate,
  paintHostStand,
  paintKimchiJars,
  paintMarketArch,
  paintMarketTable,
  paintMealCounter,
  paintMenuBoard,
  paintNeonSign,
  paintNoren,
  paintPathLantern,
  paintRamenCounter,
  paintRamenTable,
  paintRedLantern,
  paintShopSign,
  paintShopWindow,
  paintSkewerGrill,
  paintStockPots,
  paintStools,
  paintSushiBelt,
  paintSushiBeltTop,
  paintSweetsStall,
  paintWallMenu,
  paintWallScroll,
} from './marketProps';
import { paintMarketTileset } from './marketTileset';
import {
  paintBooth,
  paintBurgerStand,
  paintBurritoBar,
  paintCheesecakeCase,
  paintDumplingWindow,
  paintFridge,
  paintKitchenCounter,
  paintKitchenSink,
  paintKitchenTable,
  paintKoreanStall,
  paintMangoStall,
  paintMezzeBar,
  paintNameSign,
  paintPhoHouse,
  paintPotRack,
  paintRoundTable,
  paintStove,
  paintTacoStand,
  paintWingShop,
  paintWokHouse,
} from './eateryProps';
import { paintGardenTileset } from './gardenTileset';
import {
  KITTEN_FRAME,
  paintBookStand,
  paintBrightStar,
  paintCarvedTree,
  paintFoldedNote,
  paintHiddenStar,
  paintKittenSheet,
  paintSecretGate,
  paintSocketStar,
  paintStarStair,
  paintStarStep,
  paintStargazingBench,
  paintTelescope,
  paintTuckedPhoto,
} from './secretArt';
import { paintTrailSheet, TRAIL_FRAME } from './trailArt';
import {
  paintBlossomTree,
  paintFairyLights,
  paintFloatingCandles,
  paintGazebo,
  paintGlowFlowers,
  paintHeartPlaza,
  paintKeepsake,
  paintMemoryLine,
  paintRoseArch,
} from './gardenProps';
import { paintSmokePuff, paintSteamPuff } from './dishArt';
import { paintThemeparkTileset } from './themeparkTileset';
import {
  paintBalloonCart,
  paintBermTunnel,
  paintBulbGarland,
  paintCarousel,
  paintCarouselTop,
  paintCastle,
  paintChurroCart,
  paintDrawbridge,
  paintFlagpole,
  paintGasLamp,
  paintIceCreamCart,
  paintPopcornCart,
  paintRideSign,
  paintRocketSpinner,
  paintRocketSpinnerTop,
  paintSnowMountain,
  paintStation,
  paintStorefront,
  paintTeacups,
  paintTeacupsTop,
  paintTicketBooth,
  paintTopiary,
  paintTownHall,
  paintTurnstile,
} from './themeparkProps';
import {
  BALLOON_COLORS,
  RIDER_LOOKS,
  TEACUP_FRAME,
  balloonTextureKey,
  paintBalloon,
  paintRider,
  riderTextureKey,
} from './rideArt';
import { RIDERS, rideTopTextureKey } from '../maps/rides';
import {
  paintCarthayTheatre,
  paintDropTower,
  paintFerrisWheel,
  paintFerrisWheelTop,
  paintGrizzlyPeak,
  paintHauntedMansion,
  paintJungleBoat,
  paintJungleTemple,
  paintParkGate,
  paintPierCoaster,
  paintPiratesHouse,
  paintRedRocks,
  paintRiverRaft,
  paintSpaceMountain,
  paintThunderMountain,
} from './resortProps';
import {
  paintBeachChairs,
  paintBeachCottage,
  paintBeachTowel,
  paintBeachTowelBlue,
  paintBeachUmbrella,
  paintBeachCruisers,
  paintDory,
  paintFishMarket,
  paintFootprints,
  paintPierShack,
  paintSandcastle,
  paintSeashell,
  paintShells,
  paintTowerViewer,
  paintVolleyballNet,
} from './beachProps';
import {
  paintCafe,
  paintCampusBuilding,
  paintCampusSign,
  paintClubTable,
  paintCoastRailing,
  paintCoastSign,
  paintDatePalm,
  paintEucalyptus,
  paintFanPalm,
  paintGeiselLibrary,
  paintJacaranda,
  paintLifeguardTower,
  paintPatioTable,
  paintStudentCenter,
  paintSurfboards,
  paintTrolley,
  paintTrolleyShelter,
} from './californiaProps';
import {
  paintBikeRack,
  paintBuckeye,
  paintBuildingSign,
  paintCampusBench,
  paintCampusGate,
  paintCampusHall,
  paintCampusLamp,
  paintCampusMap,
  paintDirectionSign,
  paintLakeFountain,
  paintLawnBlanket,
  paintOhioStadium,
  paintOrtonHall,
  paintThompsonLibrary,
  paintUniversityHall,
} from './campusProps';
import { SQUIRREL_FRAME, paintSquirrelSheet } from './squirrelArt';
import {
  paintAcacia,
  paintBamboo,
  paintClimbingFrame,
  paintDragonLantern,
  paintFestivalSign,
  paintFoodStall,
  paintGiftShop,
  paintInfoBoard,
  paintLanternGarland,
  paintLanternGate,
  paintLanternPost,
  paintLanternTree,
  paintLanternTunnel,
  paintLionLantern,
  paintLotusLantern,
  paintPandaLantern,
  paintZooArch,
  paintZooFence,
  paintZooSign,
} from './zooProps';
import { paintBallShadow, paintMote, paintRacket, paintTennisBall } from './tennisArt';
import { paintFloatingHeart } from './titleArt';
import { ANIMAL_KINDS } from '../maps/animals';
import { ANIMAL_FRAMES, animalTextureKey, paintAnimalSheet } from './zooAnimals';
import { TextureKeys } from './textureKeys';

export function emoteTextureKey(emote: Emote): string {
  return `emote-${emote}`;
}

export function indicatorTextureKey(icon: IndicatorIcon): string {
  return `indicator-${icon}`;
}

/** Paints each tileset's tiles side by side, in the order listed in maps/tilesets.ts. */
const TILESET_PAINTERS: Readonly<
  Record<TilesetId, (ctx: CanvasRenderingContext2D, tileSize: number) => void>
> = {
  sandbox: paintSandboxTileset,
  club: (ctx, tileSize) => putArt(ctx, paintClubTileset(tileSize)),
  rink: (ctx, tileSize) => putArt(ctx, paintRinkTileset(tileSize)),
  park: (ctx, tileSize) => putArt(ctx, paintParkTileset(tileSize)),
  suburb: (ctx, tileSize) => putArt(ctx, paintSuburbTileset(tileSize)),
  zoo: (ctx, tileSize) => putArt(ctx, paintZooTileset(tileSize)),
  campus: (ctx, tileSize) => putArt(ctx, paintCampusTileset(tileSize)),
  california: (ctx, tileSize) => putArt(ctx, paintCaliforniaTileset(tileSize)),
  themepark: (ctx, tileSize) => putArt(ctx, paintThemeparkTileset(tileSize)),
  market: (ctx, tileSize) => putArt(ctx, paintMarketTileset(tileSize)),
  garden: (ctx, tileSize) => putArt(ctx, paintGardenTileset(tileSize)),
};

/** Painted props of the chapter locations, by kind (sandbox props are listed below). */
export const PROP_PAINTERS: Partial<Record<PropKind, () => PixelBuffer>> = {
  net: paintNet,
  bench: paintBench,
  'bench-racket': paintBenchWithRacket,
  'ball-basket': paintBallBasket,
  'ball-machine': paintBallMachine,
  'racket-bag': paintRacketBag,
  'reception-desk': paintReceptionDesk,
  'trophy-case': paintTrophyCase,
  'vending-machine': paintVendingMachine,
  'water-cooler': paintWaterCooler,
  plant: () => paintPlant(),
  chairs: paintChairs,
  doorway: paintDoorway,
  window: paintWindow,
  banner: paintBanner,
  scoreboard: paintScoreboard,
  clock: paintClock,
  'photo-frame': paintPhotoFrame,
  'court-sign': paintCourtSign,
  'notice-board': paintNoticeBoard,
  'rental-counter': paintRentalCounter,
  'skate-shelves': paintSkateShelves,
  'bench-skates': paintBenchWithSkates,
  lockers: paintLockers,
  'winter-tree': paintWinterTree,
  'photo-spot': paintPhotoSpot,
  'cocoa-stand': paintCocoaStand,
  'skate-aid': paintSkateAid,
  resurfacer: paintResurfacer,
  bleachers: paintBleachers,
  snowman: paintSnowman,
  'rink-sign': paintRinkSign,
  'string-lights': paintStringLights,
  'snowflake-banner': paintSnowflakeBanner,
  wreath: paintWreath,
  'arena-sign': paintArenaSign,
  'hockey-banner': paintHockeyBanner,
  'skating-banner': paintSkatingBanner,
  'hockey-scoreboard': paintHockeyScoreboard,
  'skate-night-sign': paintSkateNightSign,
  oak: paintOak,
  maple: paintMaple,
  birch: paintBirch,
  pine: paintPine,
  shrub: paintShrub,
  'park-bench': paintParkBench,
  'picnic-table': paintPicnicTable,
  'lamp-post': paintLampPost,
  'trash-bin': paintTrashBin,
  'trail-sign': paintTrailSign,
  viewer: paintViewer,
  'rail-fence': paintRailFence,
  'flower-bed': paintFlowerBed,
  wildflowers: paintWildflowers,
  log: paintLog,
  stump: paintStump,
  boulder: paintBoulder,
  birdhouse: paintBirdhouse,
  reeds: paintReeds,
  'photo-post': paintPhotoPost,
  'house-colonial': () => paintHouse('colonial'),
  'house-ranch': () => paintHouse('ranch'),
  'house-cape': () => paintHouse('cape'),
  'house-split': () => paintHouse('split'),
  'car-red': () => paintCar('red'),
  'car-blue': () => paintCar('blue'),
  'car-silver': () => paintCar('silver'),
  'car-green': () => paintCar('green'),
  mailbox: paintMailbox,
  hydrant: paintHydrant,
  'stop-sign': paintStopSign,
  'street-sign': paintStreetSign,
  'picket-fence': paintPicketFence,
  hedge: paintHedge,
  'basketball-hoop': paintBasketballHoop,
  'garbage-bins': paintGarbageBins,
  'zoo-fence': paintZooFence,
  'info-board': paintInfoBoard,
  acacia: paintAcacia,
  bamboo: paintBamboo,
  'climbing-frame': paintClimbingFrame,
  'lion-lantern': paintLionLantern,
  'dragon-lantern': paintDragonLantern,
  'panda-lantern': paintPandaLantern,
  'lotus-lantern': paintLotusLantern,
  'lantern-post': paintLanternPost,
  'lantern-tree': paintLanternTree,
  'lantern-tunnel': paintLanternTunnel,
  'orton-hall': paintOrtonHall,
  'university-hall': paintUniversityHall,
  buckeye: paintBuckeye,
  'campus-lamp': paintCampusLamp,
  'campus-bench': paintCampusBench,
  'bike-rack': paintBikeRack,
  'campus-map': paintCampusMap,
  'lawn-blanket': paintLawnBlanket,
  'lake-fountain': paintLakeFountain,
  'geisel-library': paintGeiselLibrary,
  trolley: paintTrolley,
  'patio-table': paintPatioTable,
  'club-table': paintClubTable,
  eucalyptus: paintEucalyptus,
  'fan-palm': paintFanPalm,
  'date-palm': paintDatePalm,
  jacaranda: paintJacaranda,
  'lifeguard-tower': paintLifeguardTower,
  'coast-railing': paintCoastRailing,
  surfboards: paintSurfboards,
  'fairytale-castle': paintCastle,
  'berm-tunnel': paintBermTunnel,
  'gas-lamp': paintGasLamp,
  flagpole: paintFlagpole,
  turnstile: paintTurnstile,
  topiary: paintTopiary,
  'churro-cart': paintChurroCart,
  'popcorn-cart': paintPopcornCart,
  'ice-cream-cart': paintIceCreamCart,
  'balloon-cart': paintBalloonCart,
  carousel: paintCarousel,
  teacups: paintTeacups,
  'rocket-spinner': paintRocketSpinner,
  'snow-mountain': paintSnowMountain,
  'space-mountain': paintSpaceMountain,
  'thunder-mountain': paintThunderMountain,
  'haunted-mansion': paintHauntedMansion,
  'jungle-temple': paintJungleTemple,
  'jungle-boat': paintJungleBoat,
  'river-raft': paintRiverRaft,
  'grizzly-peak': paintGrizzlyPeak,
  'pier-coaster': paintPierCoaster,
  'ferris-wheel': paintFerrisWheel,
  'red-rocks': paintRedRocks,
  'drop-tower': paintDropTower,
  'beach-umbrella': paintBeachUmbrella,
  'beach-chairs': paintBeachChairs,
  sandcastle: paintSandcastle,
  seashell: paintSeashell,
  dory: paintDory,
  'fish-market': paintFishMarket,
  'volleyball-net': paintVolleyballNet,
  'beach-cruisers': paintBeachCruisers,
  'cottage-blue': () => paintBeachCottage('blue'),
  'cottage-yellow': () => paintBeachCottage('yellow'),
  'cottage-mint': () => paintBeachCottage('mint'),
  'cottage-pink': () => paintBeachCottage('pink'),
  'tower-viewer': paintTowerViewer,
  noren: () => paintNoren(NOREN_COLORS.indigo),
  'noren-red': () => paintNoren(NOREN_COLORS.red),
  'red-lantern': paintRedLantern,
  'shop-window': paintShopWindow,
  'menu-board': paintMenuBoard,
  'wall-menu': paintWallMenu,
  'stock-pots': paintStockPots,
  'ramen-counter': paintRamenCounter,
  stools: paintStools,
  'ramen-table': paintRamenTable,
  'sushi-belt': paintSushiBelt,
  'wall-scroll': paintWallScroll,
  'host-stand': paintHostStand,
  'bbq-table': paintBbqTable,
  'kimchi-jars': paintKimchiJars,
  'skewer-grill': paintSkewerGrill,
  'market-table': () => paintMarketTable('food'),
  'drinks-table': () => paintMarketTable('drinks'),
  'garden-gate': () => paintGardenGate(false),
  'path-lantern': () => paintPathLantern(false),
  'dumpling-window': paintDumplingWindow,
  'round-table': paintRoundTable,
  'cheesecake-case': paintCheesecakeCase,
  booth: paintBooth,
  stove: paintStove,
  'kitchen-counter': paintKitchenCounter,
  'kitchen-sink': paintKitchenSink,
  fridge: paintFridge,
  'pot-rack': paintPotRack,
  'kitchen-table': paintKitchenTable,
  gazebo: () => paintGazebo(false),
  'rose-arch': () => paintRoseArch(false),
  glowbells: () => paintGlowFlowers('glowbells', false),
  'glow-roses': () => paintGlowFlowers('glow-roses', false),
  moonflowers: () => paintGlowFlowers('moonflowers', false),
  'fairy-lights': () => paintFairyLights(false),
  'memory-line': () => paintMemoryLine(false),
  'floating-candles': () => paintFloatingCandles(false),
  'blossom-tree': paintBlossomTree,
  'keepsake-racket': () => paintKeepsake('keepsake-racket'),
  'keepsake-skate': () => paintKeepsake('keepsake-skate'),
  'keepsake-leaf': () => paintKeepsake('keepsake-leaf'),
  'keepsake-house': () => paintKeepsake('keepsake-house'),
  'keepsake-giraffe': () => paintKeepsake('keepsake-giraffe'),
  'keepsake-buckeye': () => paintKeepsake('keepsake-buckeye'),
  'keepsake-palm': () => paintKeepsake('keepsake-palm'),
  'keepsake-castle': () => paintKeepsake('keepsake-castle'),
  'keepsake-shell': () => paintKeepsake('keepsake-shell'),
  'keepsake-boba': () => paintKeepsake('keepsake-boba'),
  'stargazing-bench': paintStargazingBench,
  telescope: paintTelescope,
  'book-stand': paintBookStand,
  'folded-note': paintFoldedNote,
  'tucked-photo': paintTuckedPhoto,
};

/** Way lights once lit (see PropSpec.way), by kind. */
export const LIT_PAINTERS: Partial<Record<PropKind, () => PixelBuffer>> = {
  'garden-gate': () => paintGardenGate(true),
  'path-lantern': () => paintPathLantern(true),
  gazebo: () => paintGazebo(true),
  'rose-arch': () => paintRoseArch(true),
  glowbells: () => paintGlowFlowers('glowbells', true),
  'glow-roses': () => paintGlowFlowers('glow-roses', true),
  moonflowers: () => paintGlowFlowers('moonflowers', true),
  'fairy-lights': () => paintFairyLights(true),
  'memory-line': () => paintMemoryLine(true),
  'floating-candles': () => paintFloatingCandles(true),
};

export const DECAL_PAINTERS: Readonly<Record<DecalKind, () => PixelBuffer>> = {
  'court-lines': paintCourtLines,
  'loose-balls': paintLooseBalls,
  'light-pool': paintLightPool,
  'light-shaft': paintLightShaft,
  'rink-markings': paintRinkMarkings,
  'ice-glare': paintIceGlare,
  footbridge: paintFootbridge,
  'fallen-leaves': paintFallenLeaves,
  'lily-pads': paintLilyPads,
  'wildflower-patch': paintWildflowerPatch,
  'street-glow': paintStreetGlow,
  hopscotch: paintHopscotch,
  manhole: paintManhole,
  'lantern-garland': paintLanternGarland,
  drawbridge: paintDrawbridge,
  'bulb-garland': paintBulbGarland,
  'beach-towel': paintBeachTowel,
  'beach-towel-blue': paintBeachTowelBlue,
  shells: paintShells,
  footprints: paintFootprints,
  'heart-plaza': paintHeartPlaza,
  'star-stair': paintStarStair,
};

const INDICATOR_ICONS = Object.keys(GLYPHS) as IndicatorIcon[];

/** Props with lettering, by kind: each paints whatever its lines say. */
export const LETTERED_PAINTERS: Partial<
  Record<PropKind, (lines: readonly string[]) => PixelBuffer>
> = {
  'carved-tree': paintCarvedTree,
  'shop-red': (lines) => paintShop('red', lines[0] ?? ''),
  'shop-green': (lines) => paintShop('green', lines[0] ?? ''),
  'shop-blue': (lines) => paintShop('blue', lines[0] ?? ''),
  'shop-gold': (lines) => paintShop('gold', lines[0] ?? ''),
  'town-sign': paintTownSign,
  'neighborhood-sign': paintNeighborhoodSign,
  'zoo-sign': paintZooSign,
  'food-stall': paintFoodStall,
  'gift-shop': paintGiftShop,
  'zoo-arch': paintZooArch,
  'lantern-gate': paintLanternGate,
  'festival-sign': paintFestivalSign,
  'thompson-library': paintThompsonLibrary,
  'ohio-stadium': paintOhioStadium,
  'campus-hall': paintCampusHall,
  'building-sign': paintBuildingSign,
  'campus-gate': paintCampusGate,
  'direction-sign': paintDirectionSign,
  'student-center': paintStudentCenter,
  'campus-building': paintCampusBuilding,
  'trolley-shelter': paintTrolleyShelter,
  'cafe-coral': (lines) => paintCafe('coral', lines),
  'cafe-teal': (lines) => paintCafe('teal', lines),
  'cafe-yellow': (lines) => paintCafe('yellow', lines),
  'campus-sign': paintCampusSign,
  'coast-sign': paintCoastSign,
  'storefront-pink': (lines) => paintStorefront('pink', lines),
  'storefront-mint': (lines) => paintStorefront('mint', lines),
  'storefront-blue': (lines) => paintStorefront('blue', lines),
  'storefront-yellow': (lines) => paintStorefront('yellow', lines),
  'town-hall': paintTownHall,
  'train-station': paintStation,
  'ticket-booth': paintTicketBooth,
  'ride-sign': paintRideSign,
  'pirates-house': paintPiratesHouse,
  'park-gate': paintParkGate,
  'carthay-theatre': paintCarthayTheatre,
  'pier-shack': paintPierShack,
  'shop-sign': paintShopSign,
  'neon-sign': paintNeonSign,
  'boba-stall': paintBobaStall,
  'sweets-stall': paintSweetsStall,
  'coffee-stall': paintCoffeeStall,
  'dumpling-stall': paintDumplingStall,
  'meal-counter': paintMealCounter,
  'market-arch': paintMarketArch,
  'gallery-wall': paintGalleryWall,
  'name-sign': paintNameSign,
  'burrito-bar': paintBurritoBar,
  'wing-shop': paintWingShop,
  'burger-stand': paintBurgerStand,
  'mezze-bar': paintMezzeBar,
  'wok-house': paintWokHouse,
  'pho-house': paintPhoHouse,
  'taco-stand': paintTacoStand,
  'korean-stall': paintKoreanStall,
  'mango-stall': paintMangoStall,
};

/** A lettered prop's default art (what it says when the map doesn't choose). */
function defaultLettering(kind: PropKind): PixelBuffer {
  const paint = LETTERED_PAINTERS[kind];
  const lettering = PROP_SPECS[kind].lettering;
  if (!paint || !lettering) throw new Error(`"${kind}" has no lettering.`);
  return paint(lettering.text);
}

/**
 * The texture for a placed prop: its kind's art, or for a lettered prop with its own
 * text, that text painted on (made the first time it is needed).
 */
export function propTexture(
  textures: Phaser.Textures.TextureManager,
  prop: { readonly kind: PropKind; readonly text?: readonly string[] },
): string {
  const spec = PROP_SPECS[prop.kind];
  const paint = LETTERED_PAINTERS[prop.kind];
  if (!prop.text || !paint) return spec.texture;
  const key = letteredTextureKey(prop.kind, prop.text);
  const lines = prop.text;
  const buffer = textures.exists(key) ? undefined : paint(lines);
  if (buffer) {
    createCanvasTexture(textures, key, buffer.width, buffer.height, (ctx) => buffer.draw(ctx));
  }
  return key;
}

/** Paints every procedurally drawn texture into Phaser's texture manager (idempotent). */
export function createProceduralTextures(textures: Phaser.Textures.TextureManager): void {
  const tile = GAME_CONFIG.tileSize;

  for (const id of TILESET_IDS) {
    const width = tile * TILESETS[id].tiles.length;
    createCanvasTexture(textures, tilesetTextureKey(id), width, tile, (ctx) =>
      TILESET_PAINTERS[id](ctx, tile),
    );
  }

  const buffers: ReadonlyArray<[string, () => PixelBuffer]> = [
    [TextureKeys.Tree, () => paintTree()],
    [TextureKeys.Bush, () => paintBush()],
    [TextureKeys.Rock, () => paintRock()],
    [TextureKeys.Fence, () => paintFence()],
    [TextureKeys.Sign, () => paintSign()],
    [TextureKeys.MemoryBoard, () => paintMemoryBoard()],
    [TextureKeys.Sparkle, () => paintSparkle()],
    [TextureKeys.WaterGlint, () => paintWaterGlint()],
    [TextureKeys.ExitArrow, () => paintExitArrow()],
    ...INDICATOR_ICONS.map((icon): [string, () => PixelBuffer] => [
      indicatorTextureKey(icon),
      () => paintIndicator(icon),
    ]),
    ...EMOTES.map((emote): [string, () => PixelBuffer] => [
      emoteTextureKey(emote),
      () => paintEmote(emote),
    ]),
    [TextureKeys.ShadowCharacter, () => paintShadow(12, 4)],
    [TextureKeys.ShadowSmall, () => paintShadow(14, 4)],
    [TextureKeys.ShadowLarge, () => paintShadow(24, 6)],
    [TextureKeys.RacketHer, () => paintRacket('#d9577a', '#b04463')],
    [TextureKeys.RacketHim, () => paintRacket('#3f6f9a', '#2d5275')],
    [TextureKeys.TennisBall, () => paintTennisBall()],
    [TextureKeys.BallShadow, () => paintBallShadow()],
    [TextureKeys.Mote, () => paintMote()],
    [TextureKeys.Heart, () => paintFloatingHeart()],
    [TextureKeys.Firefly, () => paintFirefly()],
    [TextureKeys.Steam, paintSteamPuff],
    [TextureKeys.Smoke, paintSmokePuff],
    [TextureKeys.HiddenStar, paintHiddenStar],
    [TextureKeys.StarStep, paintStarStep],
    [TextureKeys.SocketStar, paintSocketStar],
    [TextureKeys.BrightStar, paintBrightStar],
    [TextureKeys.SecretGate, () => paintSecretGate(false)],
    [TextureKeys.SecretGateOpen, () => paintSecretGate(true)],
    ...Object.entries(PROP_PAINTERS).map(([kind, paint]): [string, () => PixelBuffer] => [
      propTextureKey(kind as PropKind),
      paint,
    ]),
    ...Object.keys(LETTERED_PAINTERS).map((kind): [string, () => PixelBuffer] => [
      propTextureKey(kind as PropKind),
      () => defaultLettering(kind as PropKind),
    ]),
    ...DECAL_KINDS.map((kind): [string, () => PixelBuffer] => [
      decalTextureKey(kind),
      DECAL_PAINTERS[kind],
    ]),
    // The rides' tops, over their riders, and the riders (teacups are a sheet, below).
    [rideTopTextureKey('carousel'), paintCarouselTop],
    [rideTopTextureKey('teacups'), paintTeacupsTop],
    [rideTopTextureKey('rocket-spinner'), paintRocketSpinnerTop],
    [rideTopTextureKey('ferris-wheel'), paintFerrisWheelTop],
    [rideTopTextureKey('sushi-belt'), paintSushiBeltTop],
    ...Object.entries(LIT_PAINTERS).map(([kind, paint]): [string, () => PixelBuffer] => [
      litTextureKey(kind as PropKind),
      paint,
    ]),
    ...RIDERS.filter((kind) => kind !== 'teacup').flatMap((kind) =>
      Array.from({ length: RIDER_LOOKS[kind] }, (_, look): [string, () => PixelBuffer] => [
        riderTextureKey(kind, look),
        () => paintRider(kind, look),
      ]),
    ),
    ...BALLOON_COLORS.map((color, index): [string, () => PixelBuffer] => [
      balloonTextureKey(index),
      () => paintBalloon(color),
    ]),
  ];
  for (const [key, paint] of buffers) {
    if (textures.exists(key)) continue;
    const buffer = paint();
    createCanvasTexture(textures, key, buffer.width, buffer.height, (ctx) => buffer.draw(ctx));
  }
  createCanvasTexture(textures, TextureKeys.LightGlow, 64, 64, paintLightGlow);
  // Sheets of animation frames, numbered left to right, then row by row.
  const sheets: ReadonlyArray<
    [string, () => PixelBuffer, { readonly width: number; readonly height: number }]
  > = [
    [TextureKeys.Birds, paintBirdSheet, BIRD_FRAME],
    [TextureKeys.Ducks, paintDuckSheet, DUCK_FRAME],
    [TextureKeys.Leaf, paintLeafSheet, LEAF_FRAME],
    [TextureKeys.Squirrel, paintSquirrelSheet, SQUIRREL_FRAME],
    [TextureKeys.Kitten, paintKittenSheet, KITTEN_FRAME],
    [TextureKeys.Trail, paintTrailSheet, TRAIL_FRAME],
    ...ANIMAL_KINDS.map((kind): [string, () => PixelBuffer, { width: number; height: number }] => [
      animalTextureKey(kind),
      () => paintAnimalSheet(kind),
      ANIMAL_FRAMES[kind],
    ]),
    ...Array.from(
      { length: RIDER_LOOKS.teacup },
      (_, look): [string, () => PixelBuffer, { width: number; height: number }] => [
        riderTextureKey('teacup', look),
        () => paintRider('teacup', look),
        TEACUP_FRAME,
      ],
    ),
  ];
  for (const [key, paint, frame] of sheets) {
    if (textures.exists(key)) continue;
    const buffer = paint();
    createCanvasTexture(textures, key, buffer.width, buffer.height, (ctx) => buffer.draw(ctx));
    const texture = textures.get(key);
    const columns = buffer.width / frame.width;
    const rows = buffer.height / frame.height;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = column * frame.width;
        const y = row * frame.height;
        texture.add(row * columns + column, 0, x, y, frame.width, frame.height);
      }
    }
  }
}

/**
 * A soft round light, white so it can be tinted: 64 px across, so a scale of r/32 gives
 * radius r. Lanterns' glows at night.
 */
function paintLightGlow(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
}

/** Copies hex-colored art onto a canvas in one go (fast for large art such as tilesets). */
function putArt(ctx: CanvasRenderingContext2D, art: PixelBuffer): void {
  ctx.putImageData(new ImageData(art.toRgba(), art.width, art.height), 0, 0);
}

function createCanvasTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (textures.exists(key)) {
    return;
  }
  const texture = textures.createCanvas(key, width, height);
  if (!texture) {
    throw new Error(`Could not create texture "${key}".`);
  }
  paint(texture.getContext());
  texture.refresh();
}
