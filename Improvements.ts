import Fortress from '@civ-clone/base-tile-improvement-fortress/Fortress';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';

/** A great tile improvement: research on its tile, built by a Great Scientist, as Civilization V's. */
export class Academy extends TileImprovement {}

/** A great tile improvement: shields on its tile, built by a Great Engineer, as Civilization V's. */
export class Manufactory extends TileImprovement {}

/** A great tile improvement: trade on its tile, built by a Great Merchant, as Civilization V's. */
export class CustomsHouse extends TileImprovement {}

/** A great tile improvement: luxuries on its tile, built by a Great Artist, as Civilization V's Landmark. */
export class Landmark extends TileImprovement {}

/**
 * A great tile improvement built by a Great General, as Civilization V's: a `Fortress`, so every set's Fortress rules
 *  apply to it (its defence, and a stack in it not dying together), with what else it does a `CitadelEffect` rule.
 */
export class Citadel extends Fortress {}

/** The great tile improvements, in the order of the kinds that build them: Scientist, Engineer, Merchant, Artist, General. */
export const greatImprovements: (typeof TileImprovement)[] = [
  Academy,
  Manufactory,
  CustomsHouse,
  Landmark,
  Citadel,
];

/** Whether `improvement` is one of `greatImprovements`. */
export const isGreatImprovement = (improvement: TileImprovement): boolean =>
  greatImprovements.some(
    (Improvement: typeof TileImprovement): boolean =>
      improvement instanceof Improvement
  );
