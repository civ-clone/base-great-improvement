import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import { defineExtension } from '@civ-clone/core-game/Extension';

/**
 * Who a great tile improvement belongs to: the player whose great person built it, until a city that can work its
 *  tile is taken. Without territory, a tile otherwise belongs to no one, and the Citadel needs to know whose it is.
 */
export class GreatImprovementOwner extends DataObject {
  private _improvement: TileImprovement;
  private _player: Player;

  constructor(improvement: TileImprovement, player: Player) {
    super();

    this._improvement = improvement;
    this._player = player;

    this.addKey('improvement', 'player');
  }

  improvement(): TileImprovement {
    return this._improvement;
  }

  player(): Player {
    return this._player;
  }

  setPlayer(player: Player): void {
    this._player = player;
  }
}

export class GreatImprovementOwnerRegistry extends EntityRegistry<GreatImprovementOwner> {
  // An entry's improvement never changes, so nothing needs re-filing; its player does, so that isn't indexed.
  private _byImprovement = this.index(
    (owner: GreatImprovementOwner): TileImprovement => owner.improvement()
  );

  constructor() {
    super(GreatImprovementOwner);
  }

  /** Who `improvement` belongs to, or `null` for one with no owner (any improvement that isn't a great one). */
  ownerOf(improvement: TileImprovement): Player | null {
    return this._byImprovement.get(improvement)[0]?.player() ?? null;
  }

  /** Gives `improvement` to `player`, as when it is built or its city is taken. */
  setOwner(improvement: TileImprovement, player: Player): void {
    const [existing] = this._byImprovement.get(improvement);

    if (existing !== undefined) {
      existing.setPlayer(player);

      return;
    }

    this.register(new GreatImprovementOwner(improvement, player));
  }

  /** Forgets who `improvement` belonged to, as when it is pillaged or taken off its tile. */
  forget(improvement: TileImprovement): void {
    this._byImprovement
      .get(improvement)
      .forEach((owner: GreatImprovementOwner): void => this.unregister(owner));
  }
}

/** Each great tile improvement's owner, saved with the game. */
export const greatImprovementOwners = defineExtension(
  'base-great-improvement:owners',
  {
    create: () => new GreatImprovementOwnerRegistry(),
    disposition: 'state',
  }
);

export default GreatImprovementOwner;
