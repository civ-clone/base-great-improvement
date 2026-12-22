import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
/**
 * Who a great tile improvement belongs to: the player whose great person built it, until a city that can work its
 *  tile is taken. Without territory, a tile otherwise belongs to no one, and the Citadel needs to know whose it is.
 */
export declare class GreatImprovementOwner extends DataObject {
  private _improvement;
  private _player;
  constructor(improvement: TileImprovement, player: Player);
  improvement(): TileImprovement;
  player(): Player;
  setPlayer(player: Player): void;
}
export declare class GreatImprovementOwnerRegistry extends EntityRegistry<GreatImprovementOwner> {
  private _byImprovement;
  constructor();
  /** Who `improvement` belongs to, or `null` for one with no owner (any improvement that isn't a great one). */
  ownerOf(improvement: TileImprovement): Player | null;
  /** Gives `improvement` to `player`, as when it is built or its city is taken. */
  setOwner(improvement: TileImprovement, player: Player): void;
  /** Forgets who `improvement` belonged to, as when it is pillaged or taken off its tile. */
  forget(improvement: TileImprovement): void;
}
/** Each great tile improvement's owner, saved with the game. */
export declare const greatImprovementOwners: import('@civ-clone/core-game/Extension').Extension<GreatImprovementOwnerRegistry>;
export default GreatImprovementOwner;
