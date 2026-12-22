import Fortress from '@civ-clone/base-tile-improvement-fortress/Fortress';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
/** A great tile improvement: research on its tile, built by a Great Scientist, as Civilization V's. */
export declare class Academy extends TileImprovement {}
/** A great tile improvement: shields on its tile, built by a Great Engineer, as Civilization V's. */
export declare class Manufactory extends TileImprovement {}
/** A great tile improvement: trade on its tile, built by a Great Merchant, as Civilization V's. */
export declare class CustomsHouse extends TileImprovement {}
/** A great tile improvement: luxuries on its tile, built by a Great Artist, as Civilization V's Landmark. */
export declare class Landmark extends TileImprovement {}
/**
 * A great tile improvement built by a Great General, as Civilization V's: a `Fortress`, so every set's Fortress rules
 *  apply to it (its defence, and a stack in it not dying together), with what else it does a `CitadelEffect` rule.
 */
export declare class Citadel extends Fortress {}
/** The great tile improvements, in the order of the kinds that build them: Scientist, Engineer, Merchant, Artist, General. */
export declare const greatImprovements: (typeof TileImprovement)[];
/** Whether `improvement` is one of `greatImprovements`. */
export declare const isGreatImprovement: (
  improvement: TileImprovement
) => boolean;
