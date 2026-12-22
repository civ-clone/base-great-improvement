import {
  builtRules,
  pillagedRules,
  removedRules,
} from '@civ-clone/base-tile-improvement/lib/lifecycle';
import City from '@civ-clone/core-city/City';
import Civilization from '@civ-clone/core-civilization/Civilization';
import CityTiles from '@civ-clone/core-city/Rules/Tiles';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { HitPoints } from '@civ-clone/core-unit/Yields';
import { Land } from '@civ-clone/core-terrain/Types';
import LandUnit from '@civ-clone/base-unit-type-land/Land';
import Player from '@civ-clone/core-player/Player';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Tileset from '@civ-clone/core-world/Tileset';
import UnitCreated from '@civ-clone/core-unit/Rules/Created';
import UnitYield from '@civ-clone/core-unit/Rules/Yield';
import Unit from '@civ-clone/core-unit/Unit';
import World from '@civ-clone/core-world/World';
import Yield from '@civ-clone/core-yield/Yield';
import registerGreatImprovements, {
  GreatImprovementOptions,
} from '../../greatImprovements';

export class Plains extends Land {}

export class Warrior extends LandUnit {}

export class Testers extends Civilization {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

/**
 * A game with great improvements, a set's tile improvement rules (base-tile-improvement's: registered once built, taken
 *  off when pillaged or removed) and two players, each with a city working the tiles 1 away (`City` at 3, 3 and
 *  `Rival` at 7, 3, so the tiles at 5, 3 can be worked by both). Units have 10 hit points. `setRules` registers rules
 *  ahead of the package's own, as a set's glue does.
 */
export const setUp = async (
  setRules: (game: Game) => void = (): void => {},
  options: GreatImprovementOptions = {}
) => {
  const game = new Game();

  game.rules.register(
    ...builtRules([], game.tileImprovements, game.engine),
    ...pillagedRules(game.tileImprovements, game.engine),
    ...removedRules('test:tile-improvement/removed', game.tileImprovements),
    new CityTiles(
      new Effect(
        (city: City): Tileset =>
          Tileset.from(...city.tile().getSurroundingArea(2).entries())
      )
    ),
    new UnitCreated(
      new Effect((unit: Unit): void => game.units.register(unit))
    ),
    new UnitYield(
      new Effect((unit: Unit, unitYield: Yield): void => {
        if (unitYield instanceof HitPoints) {
          unitYield.set(10);
        }
      })
    )
  );
  setRules(game);
  registerGreatImprovements(game, options);

  const world = await new World(
      new PlainsGenerator(12, 8),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    rival = new Player(game.rules),
    city = new City(
      player,
      world.get(3, 3),
      'City',
      game.rules,
      game.workedTiles
    ),
    rivalCity = new City(
      rival,
      world.get(7, 3),
      'Rival',
      game.rules,
      game.workedTiles
    ),
    unitAt = (owner: Player, tile: Tile): Unit =>
      new Warrior(null, owner, tile, game.rules);

  player.setCivilization(new Testers());
  rival.setCivilization(new Testers());
  game.players.register(player, rival);
  game.cities.register(city, rivalCity);

  return { city, game, player, rival, rivalCity, unitAt, world };
};

export default setUp;
