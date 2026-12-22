import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * What a Citadel does to `unit`, a unit of a player at war with its owner beside it (`[unit, citadel, owner]`), at the
 *  start of the owner's turn: each unit at most once a turn, however many Citadels are near, and never one in a city.
 *  Civilization II's glue does it a hit point of damage (`citadelDamage`), Civilization's, which has no hit points, has
 *  it lose its fortifying (`citadelUnfortify`).
 */
export declare class CitadelEffect extends Rule<
  [Unit, TileImprovement, Player],
  void
> {}
export default CitadelEffect;
