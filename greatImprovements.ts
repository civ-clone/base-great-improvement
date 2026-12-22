import { Citadel, greatImprovements, isGreatImprovement } from './Improvements';
import Dependencies from '@civ-clone/base-diplomacy/lib/Dependencies';
import { atWar } from '@civ-clone/base-diplomacy/lib/standing';
import BusyFortified from '@civ-clone/base-unit-action-fortify/Rules/Fortified';
import Captured from '@civ-clone/core-city/Rules/Captured';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import CitadelEffect from './Rules/CitadelEffect';
import City from '@civ-clone/core-city/City';
import CityCreated from '@civ-clone/core-city/Rules/Created';
import Criterion from '@civ-clone/core-rule/Criterion';
import Description from '@civ-clone/core-rule/Description';
import Effect from '@civ-clone/core-rule/Effect';
import Farmland from '@civ-clone/base-tile-improvement-farmland/Farmland';
import Fortified from '@civ-clone/base-unit-improvement-fortified/UnitImprovements/Fortified';
import Fortifying from '@civ-clone/base-unit-action-fortify/Rules/Fortifying';
import Game from '@civ-clone/core-game/Game';
import GreatImprovementOwner, {
  greatImprovementOwners,
} from './GreatImprovementOwner';
import { High, Low } from '@civ-clone/core-rule/Priorities';
import Irrigation from '@civ-clone/base-tile-improvement-irrigation/Irrigation';
import { Land } from '@civ-clone/core-terrain/Types';
import Mine from '@civ-clone/base-tile-improvement-mine/Mine';
import PillageTarget from '@civ-clone/base-unit-action-pillage/Rules/PillageTarget';
import Pillageable from '@civ-clone/base-unit-action-pillage/Rules/Pillageable';
import Pillaged from '@civ-clone/core-tile-improvement/Rules/Pillaged';
import Player from '@civ-clone/core-player/Player';
import Removed from '@civ-clone/core-tile-improvement/Rules/Removed';
import Rule from '@civ-clone/core-rule/Rule';
import TerrainWorkSite, {
  isRouteJob,
} from '@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite';
import Tile from '@civ-clone/core-world/Tile';
import TileBuilt from '@civ-clone/core-tile-improvement/Rules/Built';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import TileYield from '@civ-clone/core-world/Rules/Yield';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import UnitImprovement from '@civ-clone/core-unit-improvement/UnitImprovement';
import Yield from '@civ-clone/core-yield/Yield';
import { heldBy, holderOf } from '@civ-clone/core-territory/TileOwner';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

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
export const clearYields = (tile: Tile, game: Pick<Game, 'players'>): void => {
  tile.clearYieldCache(null);
  game.players
    .entries()
    .forEach((player: Player): void => tile.clearYieldCache(player));
};

/** What the improvements on `tile` are of the great ones, in the order they were built. */
export const greatImprovementsOn = (
  tile: Tile,
  game: Pick<Game, 'tileImprovements'>
): TileImprovement[] =>
  game.tileImprovements.getByTile(tile).filter(isGreatImprovement);

/** Who `improvement`, a great one, belongs to: `null` for any other. */
export const ownerOf = (
  improvement: TileImprovement,
  game: Pick<Game, 'extension'>
): Player | null => game.extension(greatImprovementOwners).ownerOf(improvement);

/**
 * Whether `tile` is in `player`'s territory, for a great improvement: in a game with territory (core-territory, as
 *  Culture has it), a tile they hold; without, a tile one of their cities can work that no other player's city is
 *  working.
 */
export const inTerritory = (
  player: Player,
  tile: Tile,
  game: Pick<Game, 'cities' | 'workedTiles'>
): boolean => {
  const holder = holderOf(tile),
    cities = game.cities.getByPlayer(player);

  if (holder !== null) {
    return holder === player;
  }

  // A game with territory has every city hold its own tile at least, so a tile none holds is no one's.
  if (cities.some((city: City): boolean => heldBy(city) !== null)) {
    return false;
  }

  const worker = game.workedTiles.getByTile(tile)?.city() ?? null;

  return (
    (worker === null || worker.player() === player) &&
    cities.some((city: City): boolean => city.tiles().includes(tile))
  );
};

/**
 * Whether `player`'s great person may build a great improvement on `tile`: a land tile in their territory
 *  (`inTerritory`), not a city's own, with no great improvement on it yet.
 */
export const mayBuildGreatImprovement = (
  player: Player,
  tile: Tile,
  game: Pick<Game, 'cities' | 'tileImprovements' | 'workedTiles'>
): boolean =>
  tile.isLand() &&
  game.cities.getByTile(tile) === null &&
  greatImprovementsOn(tile, game).length === 0 &&
  inTerritory(player, tile, game);

/**
 * Builds `Improvement` on `tile` at once, for `player`, who owns it from then on. It is built as any improvement is:
 *  the set's `Built` rules put it on the tile, and `registerGreatImprovements`' take the farming and mining off. Returns
 *  the improvement, which has no owner where the set's rules didn't put it on the tile.
 */
export const buildGreatImprovement = (
  Improvement: typeof TileImprovement,
  tile: Tile,
  player: Player,
  game: Pick<Game, 'extension' | 'rules' | 'tileImprovements'>
): TileImprovement => {
  const improvement = new Improvement(tile, game.rules);

  // Only one the set's rules put on the tile has an owner.
  if (game.tileImprovements.includes(improvement)) {
    game.extension(greatImprovementOwners).setOwner(improvement, player);
  }

  return improvement;
};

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

const isOneOf = (
  improvement: TileImprovement,
  Types: (typeof TileImprovement)[]
): boolean =>
  Types.some(
    (Type: typeof TileImprovement): boolean => improvement instanceof Type
  );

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
export const registerGreatImprovements = (
  game: Pick<Game, 'engine'> & GreatImprovementGame,
  {
    prefix = 'base-great-improvement',
    improvements = greatImprovements,
    replaces = [Irrigation, Farmland, Mine],
  }: GreatImprovementOptions = {}
): void => {
  const owners = game.extension(greatImprovementOwners),
    isOurs = (improvement: TileImprovement): boolean =>
      isOneOf(improvement, improvements),
    oursOn = (tile: Tile): TileImprovement[] =>
      game.tileImprovements.getByTile(tile).filter(isOurs),
    // A plain improvement a great one is a kind of: a Fortress, for a Citadel.
    isKindOfOurs = (improvement: TileImprovement, tile: Tile): boolean =>
      !isOurs(improvement) &&
      oursOn(tile).some(
        (ours: TileImprovement): boolean =>
          ours instanceof (improvement.constructor as typeof TileImprovement)
      ),
    takeOff = (tile: Tile, improvement: TileImprovement): void => {
      // Through the rules, so that the map is told. A set without any has it taken off here.
      game.rules.process(Removed, tile, improvement);

      if (game.tileImprovements.includes(improvement)) {
        game.tileImprovements.unregister(improvement);
      }

      clearYields(tile, game);
    },
    takeOffAll = (
      tile: Tile,
      which: (improvement: TileImprovement) => boolean
    ): void =>
      game.tileImprovements
        .getByTile(tile)
        .filter(which)
        .forEach((improvement) => takeOff(tile, improvement)),
    // An owned great improvement on `tile`, in a game with territory, belongs to whoever holds the tile. One whose tile
    //  no one holds any more (its city destroyed) stays its owner's until someone does.
    followHolder = (tile: Tile): void => {
      const holder = holderOf(tile);

      if (holder === null) {
        return;
      }

      oursOn(tile)
        .filter((improvement: TileImprovement): boolean => {
          const owner = owners.ownerOf(improvement);

          // One with no owner yet (as while a save is loaded, before the owners are) is left alone.
          return owner !== null && owner !== holder;
        })
        .forEach((improvement: TileImprovement): void =>
          owners.setOwner(improvement, holder)
        );
    },
    // `city` is `player`'s now, taken or handed over. With territory, the tiles it holds go with it; without, the great
    //  improvements it can work go with it, unless another of the old owner's cities can still work them.
    changedHands = (city: City, player: Player, previous: Player): void => {
      const held = heldBy(city);

      if (held !== null) {
        held.forEach(followHolder);

        return;
      }

      city
        .tiles()
        .entries()
        .flatMap(oursOn)
        .filter(
          (improvement: TileImprovement): boolean =>
            owners.ownerOf(improvement) === previous &&
            !game.cities
              .getByPlayer(previous)
              .some(
                (other: City): boolean =>
                  other !== city && other.tiles().includes(improvement.tile())
              )
        )
        .forEach((improvement: TileImprovement): void =>
          owners.setOwner(improvement, player)
        );
    };

  // A tile changing hands as borders move (core-territory's, as Culture's are).
  game.engine.on('territory:changed', followHolder);

  game.classes.register(...improvements, GreatImprovementOwner);
  // As a set's own are, so a save names them and the Civilopedia has a page for each. No `Available` rule offers them,
  //  so no worker builds one.
  game.availableTileImprovements.register(...improvements);

  game.rules.register(
    // What a tile yields to each player changes with one of these on it, and a set's own rules forget only the tile's.
    ...[TileBuilt, Pillaged, Removed].map(
      (RuleType) =>
        new RuleType(
          `${prefix}:tile-improvement/${RuleType.name.toLowerCase()}/clear-yields`,
          new Low(),
          new Criterion((tile: Tile, improvement: TileImprovement): boolean =>
            isOurs(improvement)
          ),
          new Effect((tile: Tile): void => clearYields(tile, game))
        )
    ),
    new TileBuilt(
      `${prefix}:tile-improvement/built/replace`,
      new Low(),
      new Criterion(
        (tile: Tile, improvement: TileImprovement): boolean =>
          isOurs(improvement) && game.cities.getByTile(tile) === null
      ),
      new Effect((tile: Tile, improvement: TileImprovement): void =>
        takeOffAll(
          tile,
          (other: TileImprovement): boolean =>
            other !== improvement &&
            (isOneOf(other, replaces) ||
              isOurs(other) ||
              improvement instanceof
                (other.constructor as typeof TileImprovement))
        )
      )
    ),
    // For a set whose workers can still be told to build them: what a great improvement took the place of is taken off
    //  again, leaving the great one.
    new TileBuilt(
      `${prefix}:tile-improvement/built/replaced`,
      new Low(),
      new Criterion(
        (tile: Tile, improvement: TileImprovement): boolean =>
          !isOurs(improvement) &&
          oursOn(tile).length > 0 &&
          (isOneOf(improvement, replaces) || isKindOfOurs(improvement, tile))
      ),
      new Effect((tile: Tile, improvement: TileImprovement): void =>
        takeOff(tile, improvement)
      )
    ),
    // A city works what's under it already: one founded on a great improvement, or that has one finished under it,
    //  takes it off, as Civilization's does a Fortress.
    new TileBuilt(
      `${prefix}:tile-improvement/built/under-a-city`,
      new Low(),
      new Criterion(
        (tile: Tile, improvement: TileImprovement): boolean =>
          isOurs(improvement) && game.cities.getByTile(tile) !== null
      ),
      new Effect((tile: Tile, improvement: TileImprovement): void =>
        takeOff(tile, improvement)
      )
    ),
    new CityCreated(
      `${prefix}:city/created/take-off-improvements`,
      new Effect((city: City): void => takeOffAll(city.tile(), isOurs))
    ),
    ...[Pillaged, Removed].map(
      (RuleType) =>
        new RuleType(
          `${prefix}:tile-improvement/${RuleType.name.toLowerCase()}/owner`,
          new Low(),
          new Criterion((tile: Tile, improvement: TileImprovement): boolean =>
            isOurs(improvement)
          ),
          new Effect((tile: Tile, improvement: TileImprovement): void =>
            owners.forget(improvement)
          )
        )
    ),
    new Pillageable(
      `${prefix}:tile-improvement/pillageable`,
      new Criterion(isOurs),
      new Effect((): boolean => true)
    ),
    // Before the routes, as a mine goes before them.
    new PillageTarget(
      `${prefix}:unit/pillage-target`,
      new High(),
      new Criterion(
        (unit: Unit, tile: Tile, candidates: TileImprovement[]): boolean =>
          candidates.some(isOurs)
      ),
      new Effect((unit: Unit, tile: Tile, candidates: TileImprovement[]) =>
        candidates.find(isOurs)
      )
    ),
    // Workers of their own accord leave the tile alone, but for its routes and cleaning it up.
    new TerrainWorkSite(
      `${prefix}:terrain-work-site/keep-great-improvements`,
      new Criterion((tile: Tile): boolean => oursOn(tile).length > 0),
      new Effect(
        (tile: Tile, player: Player, job: string): boolean =>
          isRouteJob(job) || job === 'cleanPollution'
      )
    ),
    ...[Captured, Transferred].map(
      (RuleType) =>
        new RuleType(
          `${prefix}:city/${RuleType.name.toLowerCase()}/owners`,
          new Effect((city: City, player: Player, previous: Player): void =>
            changedHands(city, player, previous)
          )
        )
    )
  );
};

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
export const greatImprovementYields = (
  game: Pick<Game, 'tileImprovements'>,
  table: GreatImprovementYield[],
  { prefix = 'base-great-improvement' }: { prefix?: string } = {}
): TileYield[] =>
  table.map(
    ([Improvement, YieldType, value]): TileYield =>
      new TileYield(
        `${prefix}:tile/yield/${Improvement.name}`,
        new Criterion((tile: Tile): boolean =>
          game.tileImprovements
            .getByTile(tile)
            .some(
              (improvement: TileImprovement): boolean =>
                improvement instanceof Improvement
            )
        ),
        new Effect((): Yield => new YieldType(value, Improvement.name)),
        new Description({
          type: 'improvement_yield',
          subject: Land,
          yield: YieldType,
          value,
          improvement: Improvement,
        })
      )
  );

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
export const greatImprovementVetoes = (
  RuleType: VetoRule,
  game: Pick<Game, 'tileImprovements'>,
  {
    prefix = 'base-great-improvement',
    improvements = greatImprovements,
    replaces = [Irrigation, Farmland, Mine],
  }: GreatImprovementOptions = {}
): Rule<[Tile, typeof TileImprovement, Player], boolean>[] => [
  new RuleType(
    `${prefix}:tile-improvement/can-improve/great-improvement`,
    new Criterion(
      (tile: Tile, Improvement: typeof TileImprovement): boolean => {
        const ours = game.tileImprovements
          .getByTile(tile)
          .filter((improvement) => isOneOf(improvement, improvements));

        return (
          ours.length > 0 &&
          (replaces.some(
            (Replaced): boolean =>
              Improvement === Replaced ||
              Improvement.prototype instanceof Replaced
          ) ||
            ours.some(
              (improvement: TileImprovement): boolean =>
                improvement instanceof Improvement
            ))
        );
      }
    ),
    new Effect((): boolean => false)
  ),
];

/**
 * Whether `other`'s units are at war with `player`, for a Citadel: the barbarians', and those of a player they have
 *  met with no peace or ceasefire between them (base-diplomacy's `atWar`). A player they haven't met isn't.
 */
export const atWarWith = (
  player: Player,
  other: Player,
  game: Pick<Game, 'interactions'>
): boolean =>
  other !== player &&
  (isBarbarian(other) ||
    atWar(
      { interactionRegistry: game.interactions } as Dependencies,
      player,
      other
    ));

/**
 * The units a Citadel of `player`'s affects at the start of their turn, each with the first Citadel beside it: units
 *  beside one, of a player at war with them (`atWarWith`), not in a city, each once however many Citadels are near.
 *  Ships beside it are, as in Civilization V, but not the units they carry.
 */
export const citadelTargets = (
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
): [Unit, TileImprovement][] => {
  const targets = new Map<Unit, TileImprovement>();

  game
    .extension(greatImprovementOwners)
    .entries()
    .filter(
      (owner: GreatImprovementOwner): boolean =>
        owner.player() === player &&
        owner.improvement() instanceof Citadel &&
        game.tileImprovements.includes(owner.improvement())
    )
    .forEach((owner: GreatImprovementOwner): void => {
      const citadel = owner.improvement();

      citadel
        .tile()
        .getNeighbours()
        .filter((tile: Tile): boolean => game.cities.getByTile(tile) === null)
        .flatMap((tile: Tile): Unit[] => game.units.getByTile(tile))
        .filter(
          (unit: Unit): boolean =>
            !unit.destroyed() &&
            !targets.has(unit) &&
            !game.transports.hasUnit(unit) &&
            atWarWith(player, unit.player(), game)
        )
        .forEach((unit: Unit): void => {
          targets.set(unit, citadel);
        });
    });

  return [...targets.entries()];
};

/**
 * What a Citadel does, in `game`: at the start of its owner's turn, the `CitadelEffect` rules are processed for each
 *  unit it affects (`citadelTargets`), so a unit it unfortifies can't fortify again before the owner attacks. Before
 *  the set's own turn start rules (`High`), which heal units and reset their moves.
 */
export const citadelRules = (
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
  { prefix = 'base-great-improvement' }: { prefix?: string } = {}
): TurnStart[] => [
  new TurnStart(
    `${prefix}:player/turn-start/citadels`,
    new High(),
    new Effect((player: Player): void =>
      citadelTargets(player, game).forEach(([unit, citadel]): void => {
        game.rules.process(CitadelEffect, unit, citadel, player);
      })
    )
  ),
];

/**
 * Civilization II's Citadel: `damage(unit)` of damage to each unit it affects (1 hit point's worth, as the glue says),
 *  never killing it: it leaves at least 1 hit point.
 */
export const citadelDamage = ({
  prefix = 'base-great-improvement',
  damage,
}: {
  prefix?: string;
  damage: (unit: Unit) => number;
}): CitadelEffect[] => [
  new CitadelEffect(
    `${prefix}:citadel/effect/damage`,
    new Effect((unit: Unit): void => {
      const [, maximum] = unit.hitPoints();

      unit.setDamage(
        Math.max(
          unit.damage(),
          Math.min(unit.damage() + damage(unit), maximum - 1)
        )
      );
    })
  ),
];

/**
 * Civilization's Citadel, as it has no hit points: each unit it affects loses its fortifying, finished or under way
 *  (base-unit-improvement-fortified's `Fortified`, base-unit-action-fortify's busy states), and its defence with it.
 */
export const citadelUnfortify = (
  game: Pick<Game, 'unitImprovements'>,
  { prefix = 'base-great-improvement' }: { prefix?: string } = {}
): CitadelEffect[] => [
  new CitadelEffect(
    `${prefix}:citadel/effect/unfortify`,
    new Effect((unit: Unit): void => {
      game.unitImprovements
        .getByUnit(unit)
        .filter(
          (improvement: UnitImprovement): boolean =>
            improvement instanceof Fortified
        )
        .forEach((improvement: UnitImprovement): void =>
          game.unitImprovements.unregister(improvement)
        );

      const busy = unit.busy();

      if (busy instanceof BusyFortified || busy instanceof Fortifying) {
        unit.setBusy();
      }
    })
  ),
];

export default registerGreatImprovements;
