import CitadelEffect from './Rules/CitadelEffect';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import TileYield from '@civ-clone/core-world/Rules/Yield';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-yield/Yield';
/** What great tile improvements read of a game. */
export type GreatImprovementGame = Pick<
  Game,
  | 'availableTileImprovements'
  | 'cities'
  | 'classes'
  | 'extension'
  | 'interactions'
  | 'players'
  | 'rules'
  | 'tileImprovements'
  | 'unitImprovements'
  | 'units'
  | 'workedTiles'
>;
/** Forgets what `tile` yields, to everyone: each player's own yields are kept apart from the tile's. */
export declare const clearYields: (
  tile: Tile,
  game: Pick<Game, 'players'>
) => void;
/** What the improvements on `tile` are of the great ones, in the order they were built. */
export declare const greatImprovementsOn: (
  tile: Tile,
  game: Pick<Game, 'tileImprovements'>
) => TileImprovement[];
/** Who `improvement`, a great one, belongs to: `null` for any other. */
export declare const ownerOf: (
  improvement: TileImprovement,
  game: Pick<Game, 'extension'>
) => Player | null;
/**
 * Whether `tile` is in `player`'s territory, for a great improvement: in a game with territory (core-territory, as
 *  Culture has it), a tile they hold; without, a tile one of their cities can work that no other player's city is
 *  working.
 */
export declare const inTerritory: (
  player: Player,
  tile: Tile,
  game: Pick<Game, 'cities' | 'workedTiles'>
) => boolean;
/**
 * Whether `player`'s great person may build a great improvement on `tile`: a land tile in their territory
 *  (`inTerritory`), not a city's own, with no great improvement on it yet.
 */
export declare const mayBuildGreatImprovement: (
  player: Player,
  tile: Tile,
  game: Pick<Game, 'cities' | 'tileImprovements' | 'workedTiles'>
) => boolean;
/**
 * Builds `Improvement` on `tile` at once, for `player`, who owns it from then on. It is built as any improvement is:
 *  the set's `Built` rules put it on the tile, and `registerGreatImprovements`' take the farming and mining off. Returns
 *  the improvement, which has no owner where the set's rules didn't put it on the tile.
 */
export declare const buildGreatImprovement: (
  Improvement: typeof TileImprovement,
  tile: Tile,
  player: Player,
  game: Pick<Game, 'extension' | 'rules' | 'tileImprovements'>
) => TileImprovement;
/** Options for `registerGreatImprovements`. */
export interface GreatImprovementOptions {
  /** The rules' ids start `<prefix>:`. `base-great-improvement` without. */
  prefix?: string;
  /** The great improvements the game has: this package's five without. */
  improvements?: (typeof TileImprovement)[];
  /**
   * What a great improvement takes the place of on its tile, as Civilization V's do a farm or a mine: base Irrigation,
   *  Farmland and Mines without. Roads, Railroads and other routes stay.
   */
  replaces?: (typeof TileImprovement)[];
}
/**
 * Great tile improvements in `game`: their classes and the owners' record, saved; a great improvement taking the
 *  place of the farming and mining on its tile (`replaces`), and of the plain improvement it is a kind of (a Citadel a
 *  Fortress); any of those built on its tile afterwards taken off again, for a set whose workers aren't kept from
 *  building them (`greatImprovementVetoes`); computer players' and automated workers' jobs on its tile kept to routes
 *  and cleaning up (`TerrainWorkSite`); none on a city's tile; each one pillageable, before the routes; its owner
 *  forgotten when it is pillaged or taken off; and its owner changed to whoever takes a city that can work its tile,
 *  unless another of the old owner's cities can still work it.
 *
 * What each yields is the glue's (`greatImprovementYields`), and so is what a Citadel does (`citadelRules` and a
 *  `CitadelEffect`). Importing this package registers nothing.
 */
export declare const registerGreatImprovements: (
  game: Pick<Game, 'engine'> & GreatImprovementGame,
  { prefix, improvements, replaces }?: GreatImprovementOptions
) => void;
/** A row of `greatImprovementYields`: an improvement, the yield it adds to its tile, and how much. */
export type GreatImprovementYield = [
  typeof TileImprovement,
  typeof Yield,
  number
];
/**
 * What each great improvement adds to its tile, for whichever city works it, as a tile `Yield` rule each: `table`'s
 *  rows, each with a `Description` for the Civilopedia. The yield types are the glue's, so each reaches a city under
 *  its set (research on a tile under one, trade under another).
 */
export declare const greatImprovementYields: (
  game: Pick<Game, 'tileImprovements'>,
  table: GreatImprovementYield[],
  {
    prefix,
  }?: {
    prefix?: string | undefined;
  }
) => TileYield[];
/** A rule type that, like base-unit-action-rules' `CanImprove`, vetoes an improvement on a tile with one `false`. */
export type VetoRule = new (
  id: string,
  ...parts: (Criterion | Effect)[]
) => Rule<[Tile, typeof TileImprovement, Player], boolean>;
/**
 * Rules of `RuleType` (base-unit-action-rules' `CanImprove`, where a game's sets have it) that keep workers from
 *  building what a great improvement took the place of (`replaces`) on its tile, or the plain improvement it is a kind
 *  of (a Fortress on a Citadel), so the orders aren't offered and automated workers leave the tile alone. Until a set
 *  asks them, `registerGreatImprovements` takes off whatever is built there anyway.
 */
export declare const greatImprovementVetoes: (
  RuleType: VetoRule,
  game: Pick<Game, 'tileImprovements'>,
  { prefix, improvements, replaces }?: GreatImprovementOptions
) => Rule<[Tile, typeof TileImprovement, Player], boolean>[];
/**
 * Whether `other`'s units are at war with `player`, for a Citadel: the barbarians', and those of a player they have
 *  met with no peace or ceasefire between them (base-diplomacy's `atWar`). A player they haven't met isn't.
 */
export declare const atWarWith: (
  player: Player,
  other: Player,
  game: Pick<Game, 'interactions'>
) => boolean;
/**
 * The units a Citadel of `player`'s affects at the start of their turn, each with the first Citadel beside it: units
 *  beside one, of a player at war with them (`atWarWith`), not in a city, each once however many Citadels are near.
 *  Ships beside it are, as in Civilization V, but not the units they carry.
 */
export declare const citadelTargets: (
  player: Player,
  game: Pick<
    Game,
    | 'cities'
    | 'extension'
    | 'interactions'
    | 'tileImprovements'
    | 'transports'
    | 'units'
  >
) => [Unit, TileImprovement][];
/**
 * What a Citadel does, in `game`: at the start of its owner's turn, the `CitadelEffect` rules are processed for each
 *  unit it affects (`citadelTargets`), so a unit it unfortifies can't fortify again before the owner attacks. Before
 *  the set's own turn start rules (`High`), which heal units and reset their moves.
 */
export declare const citadelRules: (
  game: Pick<
    Game,
    | 'cities'
    | 'extension'
    | 'interactions'
    | 'rules'
    | 'tileImprovements'
    | 'transports'
    | 'units'
  >,
  {
    prefix,
  }?: {
    prefix?: string | undefined;
  }
) => TurnStart[];
/**
 * Civilization II's Citadel: `damage(unit)` of damage to each unit it affects (1 hit point's worth, as the glue says),
 *  never killing it: it leaves at least 1 hit point.
 */
export declare const citadelDamage: ({
  prefix,
  damage,
}: {
  prefix?: string | undefined;
  damage: (unit: Unit) => number;
}) => CitadelEffect[];
/**
 * Civilization's Citadel, as it has no hit points: each unit it affects loses its fortifying, finished or under way
 *  (base-unit-improvement-fortified's `Fortified`, base-unit-action-fortify's busy states), and its defence with it.
 */
export declare const citadelUnfortify: (
  game: Pick<Game, 'unitImprovements'>,
  {
    prefix,
  }?: {
    prefix?: string | undefined;
  }
) => CitadelEffect[];
export default registerGreatImprovements;
