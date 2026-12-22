import {
  Academy,
  Citadel,
  CustomsHouse,
  Landmark,
  Manufactory,
  greatImprovements,
} from '../Improvements';
import {
  atWarWith,
  buildGreatImprovement,
  citadelDamage,
  citadelRules,
  citadelTargets,
  citadelUnfortify,
  greatImprovementVetoes,
  greatImprovementYields,
  greatImprovementsOn,
  inTerritory,
  mayBuildGreatImprovement,
  ownerOf,
} from '../greatImprovements';
import GreatImprovementOwner, {
  greatImprovementOwners,
} from '../GreatImprovementOwner';
import setUp, { Plains, Testers, Warrior } from './lib/setUp';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import TransportManifest from '@civ-clone/core-unit-transport/TransportManifest';
import BusyFortified from '@civ-clone/base-unit-action-fortify/Rules/Fortified';
import CitadelEffect from '../Rules/CitadelEffect';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Farmland from '@civ-clone/base-tile-improvement-farmland/Farmland';
import Fortified from '@civ-clone/base-unit-improvement-fortified/UnitImprovements/Fortified';
import Fortress from '@civ-clone/base-tile-improvement-fortress/Fortress';
import Irrigation from '@civ-clone/base-tile-improvement-irrigation/Irrigation';
import Mine from '@civ-clone/base-tile-improvement-mine/Mine';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PillageTarget from '@civ-clone/base-unit-action-pillage/Rules/PillageTarget';
import Pillageable from '@civ-clone/base-unit-action-pillage/Rules/Pillageable';
import Pillaged from '@civ-clone/core-tile-improvement/Rules/Pillaged';
import Player from '@civ-clone/core-player/Player';
import Road from '@civ-clone/base-tile-improvement-road/Road';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
import TileYieldRule from '@civ-clone/core-world/Rules/Yield';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import {
  TileOwnerRegistry,
  tileOwners,
} from '@civ-clone/core-territory/TileOwner';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import WorkedTile from '@civ-clone/core-city/WorkedTile';
import Yield from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { mayWorkTerrain } from '@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';

/** A rule type such as base-unit-action-rules' `CanImprove`. */
class CanImprove extends Rule<
  [Tile, typeof TileImprovement, Player],
  boolean
> {}

class Research extends Yield {}

const canImprove = (
  rules: Rule[],
  tile: Tile,
  Improvement: typeof TileImprovement,
  player: Player
): boolean =>
  rules.every(
    (rule: Rule): boolean =>
      !rule.validate(tile, Improvement, player) ||
      rule.process(tile, Improvement, player) !== false
  );

describe('where a great improvement may be built', (): void => {
  it("should be a tile one of the player's cities can work, without territory", async (): Promise<void> => {
    const { city, game, player, rival, world } = await setUp();

    expect(inTerritory(player, world.get(4, 4), game)).to.equal(true);
    expect(inTerritory(player, world.get(1, 1), game)).to.equal(true);
    // Too far from either city.
    expect(inTerritory(player, world.get(3, 7), game)).to.equal(false);
    expect(inTerritory(rival, world.get(4, 4), game)).to.equal(false);
    expect(city.tiles().includes(world.get(5, 3))).to.equal(true);
  });

  it("should not be a tile another player's city is working", async (): Promise<void> => {
    const { city, game, player, rival, rivalCity, world } = await setUp(),
      shared = world.get(5, 3);

    game.workedTiles.register(new WorkedTile(shared, rivalCity));

    expect(inTerritory(player, shared, game)).to.equal(false);
    expect(inTerritory(rival, shared, game)).to.equal(true);

    game.workedTiles.unregisterByTile(shared);
    game.workedTiles.register(new WorkedTile(shared, city));

    expect(inTerritory(player, shared, game)).to.equal(true);
  });

  it('should be a tile the player holds, in a game with territory', async (): Promise<void> => {
    const { city, game, player, rival, rivalCity, world } = await setUp(),
      territory = new TileOwnerRegistry();

    territory.claim(city.tile(), city);
    territory.claim(world.get(4, 3), city);
    territory.claim(rivalCity.tile(), rivalCity);
    territory.claim(world.get(5, 3), rivalCity);

    expect(inTerritory(player, world.get(4, 3), game)).to.equal(true);
    expect(inTerritory(player, world.get(5, 3), game)).to.equal(false);
    expect(inTerritory(rival, world.get(5, 3), game)).to.equal(true);
    // A tile the city could work, which no one holds.
    expect(inTerritory(player, world.get(2, 2), game)).to.equal(false);
  });

  it("should not be a city's tile, nor one with a great improvement already", async (): Promise<void> => {
    const { city, game, player, world } = await setUp(),
      tile = world.get(4, 4);

    expect(mayBuildGreatImprovement(player, city.tile(), game)).to.equal(false);
    expect(mayBuildGreatImprovement(player, tile, game)).to.equal(true);

    buildGreatImprovement(Academy, tile, player, game);

    expect(mayBuildGreatImprovement(player, tile, game)).to.equal(false);
  });
});

describe('building a great improvement', (): void => {
  it('should put it on the tile at once, owned by its builder, in place of the farming and mining but not the roads', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4),
      road = new Road(tile, game.rules),
      irrigation = new Irrigation(tile, game.rules),
      farmland = new Farmland(tile, game.rules),
      manufactory = buildGreatImprovement(Manufactory, tile, player, game);

    expect(game.tileImprovements.getByTile(tile)).to.eql([road, manufactory]);
    expect(game.tileImprovements.includes(irrigation)).to.equal(false);
    expect(game.tileImprovements.includes(farmland)).to.equal(false);
    expect(ownerOf(manufactory, game)).to.equal(player);
    expect(ownerOf(road, game)).to.equal(null);

    const mine = new Mine(world.get(2, 2), game.rules),
      landmark = buildGreatImprovement(Landmark, world.get(2, 2), player, game);

    expect(game.tileImprovements.getByTile(world.get(2, 2))).to.eql([landmark]);
    expect(game.tileImprovements.includes(mine)).to.equal(false);
  });

  it('should take the place of a Fortress with a Citadel, which is a Fortress itself', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4),
      fortress = new Fortress(tile, game.rules),
      citadel = buildGreatImprovement(Citadel, tile, player, game);

    expect(citadel).to.be.instanceOf(Fortress);
    expect(game.tileImprovements.getByTile(tile)).to.eql([citadel]);
    expect(game.tileImprovements.includes(fortress)).to.equal(false);
  });

  it('should take off again what it took the place of, built afterwards, leaving roads and other improvements', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4),
      academy = buildGreatImprovement(Academy, tile, player, game);

    new Irrigation(tile, game.rules);
    new Mine(tile, game.rules);
    new Farmland(tile, game.rules);

    const road = new Road(tile, game.rules);

    expect(game.tileImprovements.getByTile(tile)).to.eql([academy, road]);

    const citadel = buildGreatImprovement(
      Citadel,
      world.get(2, 2),
      player,
      game
    );

    new Fortress(world.get(2, 2), game.rules);

    expect(game.tileImprovements.getByTile(world.get(2, 2))).to.eql([citadel]);
  });

  it('should take one built under a city off, and one a city is founded on', async (): Promise<void> => {
    const { city, game, player, world } = await setUp(),
      underCity = buildGreatImprovement(Academy, city.tile(), player, game);

    expect(game.tileImprovements.includes(underCity)).to.equal(false);
    expect(ownerOf(underCity, game)).to.equal(null);

    const tile = world.get(10, 6),
      far = new Player(game.rules);

    game.cities.register(new City(far, world.get(10, 3), 'Far', game.rules));

    const academy = buildGreatImprovement(Academy, tile, far, game);

    expect(game.tileImprovements.includes(academy)).to.equal(true);

    game.cities.register(new City(far, tile, 'On it', game.rules));

    expect(game.tileImprovements.includes(academy)).to.equal(false);
    expect(ownerOf(academy, game)).to.equal(null);
  });

  it('should know which are great improvements', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4);

    new Road(tile, game.rules);

    const customsHouse = buildGreatImprovement(
      CustomsHouse,
      tile,
      player,
      game
    );

    expect(greatImprovementsOn(tile, game)).to.eql([customsHouse]);
    expect(greatImprovements).to.have.length(5);
    expect(game.availableTileImprovements.includes(Citadel)).to.equal(true);
  });
});

describe('pillaging', (): void => {
  it('should be allowed, the great improvement first, and forget its owner', async (): Promise<void> => {
    const { game, player, rival, unitAt, world } = await setUp(),
      tile = world.get(4, 4),
      road = new Road(tile, game.rules),
      landmark = buildGreatImprovement(Landmark, tile, player, game),
      pillager = unitAt(rival, tile);

    expect(game.rules.process(Pillageable, landmark)).to.eql([true]);
    expect(game.rules.process(Pillageable, road)).to.eql([]);
    expect(
      game.rules.process(PillageTarget, pillager, tile, [road, landmark])
    ).to.eql([landmark]);

    game.rules.process(Pillaged, tile, landmark);

    expect(game.tileImprovements.getByTile(tile)).to.eql([road]);
    expect(ownerOf(landmark, game)).to.equal(null);
  });
});

describe("workers' jobs", (): void => {
  it('should keep workers of their own accord to routes and cleaning up on a great improvement', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4);

    buildGreatImprovement(Academy, tile, player, game);

    expect(mayWorkTerrain(game.rules, tile, player, 'irrigation')).to.equal(
      false
    );
    expect(mayWorkTerrain(game.rules, tile, player, 'mine')).to.equal(false);
    expect(mayWorkTerrain(game.rules, tile, player, 'road')).to.equal(true);
    expect(mayWorkTerrain(game.rules, tile, player, 'cleanPollution')).to.equal(
      true
    );
    expect(
      mayWorkTerrain(game.rules, world.get(2, 2), player, 'irrigation')
    ).to.equal(true);
  });

  it('should veto what it took the place of with a CanImprove rule type, and the plain kind of it', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      vetoes = greatImprovementVetoes(CanImprove, game),
      academyTile = world.get(4, 4),
      citadelTile = world.get(2, 2),
      plain = world.get(1, 1);

    buildGreatImprovement(Academy, academyTile, player, game);
    buildGreatImprovement(Citadel, citadelTile, player, game);

    expect(vetoes[0]).to.be.instanceOf(CanImprove);
    [Irrigation, Farmland, Mine].forEach((Improvement) => {
      expect(canImprove(vetoes, academyTile, Improvement, player)).to.equal(
        false
      );
      expect(canImprove(vetoes, plain, Improvement, player)).to.equal(true);
    });
    expect(canImprove(vetoes, academyTile, Road, player)).to.equal(true);
    expect(canImprove(vetoes, academyTile, Fortress, player)).to.equal(true);
    expect(canImprove(vetoes, citadelTile, Fortress, player)).to.equal(false);
    expect(canImprove(vetoes, citadelTile, Road, player)).to.equal(true);
  });
});

describe('what a great improvement yields', (): void => {
  it('should add its yield to its tile, as the glue says, with a description', async (): Promise<void> => {
    const { game, player, world } = await setUp((game) =>
        game.rules.register(
          ...greatImprovementYields(game, [[Academy, Research, 3]])
        )
      ),
      tile = world.get(4, 4);

    expect(tile.yields(player)).to.eql([]);

    buildGreatImprovement(Academy, tile, player, game);

    const [research, ...rest] = tile.yields(player);

    expect(rest).to.eql([]);
    expect(research).to.be.instanceOf(Research);
    expect(research.value()).to.equal(3);
    expect(
      game.rules
        .get(TileYieldRule)
        .some((rule) => rule.descriptions().length > 0)
    ).to.equal(true);
  });
});

describe('owners', (): void => {
  it('should pass to whoever takes a city that can work the tile', async (): Promise<void> => {
    const { city, game, player, rival, world } = await setUp(),
      academy = buildGreatImprovement(Academy, world.get(4, 4), player, game),
      far = buildGreatImprovement(Landmark, world.get(10, 7), player, game);

    city.capture(rival);

    expect(ownerOf(academy, game)).to.equal(rival);
    // Not one the city can't work.
    expect(ownerOf(far, game)).to.equal(player);
  });

  it("should stay with its owner while another of their cities can still work the tile, and not pass from another player's", async (): Promise<void> => {
    const { city, game, player, rival, world } = await setUp(),
      other = new City(player, world.get(3, 6), 'Other', game.rules),
      third = new Player(game.rules),
      shared = buildGreatImprovement(Academy, world.get(3, 5), player, game),
      alone = buildGreatImprovement(Academy, world.get(2, 1), player, game),
      rivals = buildGreatImprovement(Manufactory, world.get(5, 3), rival, game);

    game.cities.register(other);
    city.capture(third);

    expect(ownerOf(shared, game)).to.equal(player);
    expect(ownerOf(alone, game)).to.equal(third);
    expect(ownerOf(rivals, game)).to.equal(rival);
  });

  it('should pass to whoever a city is handed over to, as by a deal or a civil war', async (): Promise<void> => {
    const { city, game, player, rival, world } = await setUp(),
      academy = buildGreatImprovement(Academy, world.get(4, 4), player, game),
      far = buildGreatImprovement(Landmark, world.get(10, 7), player, game);

    city.transfer(rival);

    expect(ownerOf(academy, game)).to.equal(rival);
    expect(ownerOf(far, game)).to.equal(player);
  });

  it('should follow whoever holds the tile as borders move, in a game with territory', async (): Promise<void> => {
    const { city, game, player, rival, rivalCity, world } = await setUp(),
      territory = game.extension(tileOwners),
      tile = world.get(5, 3);

    territory.claim(city.tile(), city);
    territory.claim(tile, city);
    territory.claim(rivalCity.tile(), rivalCity);

    const academy = buildGreatImprovement(Academy, tile, player, game);

    territory.release(tile);

    // No one holds it: it stays its owner's.
    expect(ownerOf(academy, game)).to.equal(player);

    territory.claim(tile, rivalCity);

    expect(ownerOf(academy, game)).to.equal(rival);
  });

  it("should stay its owner's when the city holding its tile is destroyed, until another holds it", async (): Promise<void> => {
    const { city, game, player, rival, rivalCity, world } = await setUp(),
      territory = game.extension(tileOwners),
      tile = world.get(4, 3);

    territory.claim(city.tile(), city);
    territory.claim(tile, city);
    territory.claim(rivalCity.tile(), rivalCity);

    const academy = buildGreatImprovement(Academy, tile, player, game);

    territory.releaseCity(city);

    expect(ownerOf(academy, game)).to.equal(player);

    territory.claim(tile, rivalCity);

    expect(ownerOf(academy, game)).to.equal(rival);
  });

  it('should go with the tiles a city holds when it is taken, in a game with territory', async (): Promise<void> => {
    const { city, game, player, rival, rivalCity, world } = await setUp(),
      territory = game.extension(tileOwners),
      held = world.get(4, 3),
      // One the city can work, but another of the player's cities holds.
      other = new City(player, world.get(3, 6), 'Other', game.rules),
      notHeld = world.get(3, 5);

    game.cities.register(other);
    territory.claim(city.tile(), city);
    territory.claim(held, city);
    territory.claim(other.tile(), other);
    territory.claim(notHeld, other);
    territory.claim(rivalCity.tile(), rivalCity);

    const academy = buildGreatImprovement(Academy, held, player, game),
      landmark = buildGreatImprovement(Landmark, notHeld, player, game);

    city.capture(rival);

    expect(ownerOf(academy, game)).to.equal(rival);
    expect(ownerOf(landmark, game)).to.equal(player);
  });

  it('should be saved, and loaded', async (): Promise<void> => {
    const { game, player, world } = await setUp(),
      tile = world.get(4, 4);

    game.engine.registerPlugins({
      '@civ-clone/base-great-improvement': 'test',
    });
    registerClasses(game);
    game.classes.register(Plains, Testers, Warrior);
    buildGreatImprovement(Citadel, tile, player, game);

    const file = save(game, { name: 'test', createdAt: 0 }),
      loaded = gameForLoad(game);

    expect(file.registries['base-great-improvement:owners']).to.have.length(1);

    hydrate(file, loaded);

    const [owner] = loaded.extension(greatImprovementOwners).entries(),
      [improvement] = loaded.tileImprovements.entries();

    expect(owner).to.be.instanceOf(GreatImprovementOwner);
    expect(owner.improvement()).to.equal(improvement);
    expect(improvement).to.be.instanceOf(Citadel);
    expect(ownerOf(improvement, loaded)).to.equal(owner.player());
    expect(loaded.players.entries()).to.include(owner.player());
  });
});

describe('the Citadel', (): void => {
  const citadelGame = async () => {
    const effects: [Unit, TileImprovement, Player][] = [],
      set = await setUp((game) =>
        game.rules.register(
          ...citadelRules(game),
          new CitadelEffect(
            new Effect(
              (unit: Unit, citadel: TileImprovement, owner: Player): void => {
                effects.push([unit, citadel, owner]);
              }
            )
          )
        )
      ),
      citadel = buildGreatImprovement(
        Citadel,
        set.world.get(4, 4),
        set.player,
        set.game
      );

    // The two have met: a Citadel affects no one its owner hasn't.
    set.game.interactions.register(
      new Contact(set.player, set.rival, set.game.rules, set.game.turn)
    );

    return { ...set, citadel, effects };
  };

  it('should affect units of a player at war with its owner beside it, at the start of the owner’s turn', async (): Promise<void> => {
    const { citadel, effects, game, player, rival, unitAt, world } =
        await citadelGame(),
      enemy = unitAt(rival, world.get(5, 5)),
      far = unitAt(rival, world.get(4, 7));

    unitAt(player, world.get(4, 5));
    game.rules.process(TurnStart, rival);

    expect(effects).to.eql([]);

    game.rules.process(TurnStart, player);

    expect(effects).to.eql([[enemy, citadel, player]]);
    expect(far.destroyed()).to.equal(false);
  });

  it('should leave units of a player at peace alone, and those in a city', async (): Promise<void> => {
    const { city, game, player, rival, unitAt, world } = await citadelGame(),
      inCity = unitAt(rival, city.tile());

    game.interactions.register(new Peace(player, rival, game.rules, game.turn));
    unitAt(rival, world.get(5, 5));

    expect(citadelTargets(player, game)).to.eql([]);

    buildGreatImprovement(Citadel, world.get(2, 3), player, game);
    game.interactions.entries().forEach((peace) => {
      game.interactions.unregister(peace);
    });

    expect(citadelTargets(player, game).map(([unit]) => unit)).to.not.include(
      inCity
    );
  });

  it("should leave units of a player its owner hasn't met alone", async (): Promise<void> => {
    const { game, player, unitAt, world } = await citadelGame(),
      stranger = new Player(game.rules);

    stranger.setCivilization(new Testers());
    game.players.register(stranger);
    unitAt(stranger, world.get(5, 5));

    expect(atWarWith(player, stranger, game)).to.equal(false);
    expect(citadelTargets(player, game)).to.eql([]);

    game.interactions.register(
      new Contact(player, stranger, game.rules, game.turn)
    );

    expect(atWarWith(player, stranger, game)).to.equal(true);
    expect(citadelTargets(player, game)).to.have.length(1);
  });

  it('should affect a unit carrying others, but not those it carries', async (): Promise<void> => {
    const { citadel, game, player, rival, unitAt, world } = await citadelGame(),
      tile = world.get(5, 5),
      carrier = unitAt(rival, tile),
      cargo = unitAt(rival, tile);

    game.transports.register(
      new TransportManifest(carrier as never, cargo, tile)
    );

    expect(citadelTargets(player, game)).to.eql([[carrier, citadel]]);
  });

  it('should affect each unit once, however many Citadels are near, and barbarians', async (): Promise<void> => {
    const { citadel, game, player, unitAt, world } = await citadelGame(),
      barbarians = new Player(game.rules);

    barbarians.setCivilization(new Barbarian());

    buildGreatImprovement(Citadel, world.get(4, 2), player, game);

    const raider = unitAt(barbarians, world.get(4, 3));

    expect(atWarWith(player, barbarians, game)).to.equal(true);
    expect(atWarWith(player, player, game)).to.equal(false);
    expect(citadelTargets(player, game)).to.eql([[raider, citadel]]);
  });

  it('should affect no one once it has been pillaged, or once it is another player’s', async (): Promise<void> => {
    const { city, citadel, game, player, rival, unitAt, world } =
      await citadelGame();

    unitAt(rival, world.get(5, 5));
    city.capture(rival);

    expect(citadelTargets(player, game)).to.eql([]);

    city.capture(player);
    game.rules.process(Pillaged, citadel.tile(), citadel);

    expect(citadelTargets(player, game)).to.eql([]);
  });

  it("should do a unit damage, as Civilization II's, never killing it", async (): Promise<void> => {
    const { game, player, rival, unitAt, world } = await setUp(),
      [damage] = citadelDamage({ damage: (): number => 3 }),
      unit = unitAt(rival, world.get(5, 5)),
      site = buildGreatImprovement(Citadel, world.get(4, 4), player, game);

    damage.process(unit, site, player);

    expect(unit.hitPoints()).to.eql([7, 10]);

    unit.setDamage(8);
    damage.process(unit, site, player);

    expect(unit.hitPoints()).to.eql([1, 10]);

    damage.process(unit, site, player);

    expect(unit.hitPoints()).to.eql([1, 10]);
    expect(unit.destroyed()).to.equal(false);
  });

  it("should have a unit lose its fortifying, as Civilization's", async (): Promise<void> => {
    const { game, player, rival, unitAt, world } = await setUp(),
      [unfortify] = citadelUnfortify(game),
      unit = unitAt(rival, world.get(5, 5)),
      site = buildGreatImprovement(Citadel, world.get(4, 4), player, game);

    game.unitImprovements.register(new Fortified(unit));
    unit.setBusy(new BusyFortified(new Criterion((): boolean => false)));
    unfortify.process(unit, site, player);

    expect(game.unitImprovements.getByUnit(unit)).to.eql([]);
    expect(unit.busy()).to.equal(null);
  });
});
