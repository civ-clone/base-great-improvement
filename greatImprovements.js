"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.citadelUnfortify = exports.citadelDamage = exports.citadelRules = exports.citadelTargets = exports.atWarWith = exports.greatImprovementVetoes = exports.greatImprovementYields = exports.registerGreatImprovements = exports.buildGreatImprovement = exports.mayBuildGreatImprovement = exports.inTerritory = exports.ownerOf = exports.greatImprovementsOn = exports.clearYields = void 0;
const Improvements_1 = require("./Improvements");
const standing_1 = require("@civ-clone/base-diplomacy/lib/standing");
const Fortified_1 = require("@civ-clone/base-unit-action-fortify/Rules/Fortified");
const Captured_1 = require("@civ-clone/core-city/Rules/Captured");
const Transferred_1 = require("@civ-clone/core-city/Rules/Transferred");
const CitadelEffect_1 = require("./Rules/CitadelEffect");
const Created_1 = require("@civ-clone/core-city/Rules/Created");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Description_1 = require("@civ-clone/core-rule/Description");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Farmland_1 = require("@civ-clone/base-tile-improvement-farmland/Farmland");
const Fortified_2 = require("@civ-clone/base-unit-improvement-fortified/UnitImprovements/Fortified");
const Fortifying_1 = require("@civ-clone/base-unit-action-fortify/Rules/Fortifying");
const GreatImprovementOwner_1 = require("./GreatImprovementOwner");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const Irrigation_1 = require("@civ-clone/base-tile-improvement-irrigation/Irrigation");
const Types_1 = require("@civ-clone/core-terrain/Types");
const Mine_1 = require("@civ-clone/base-tile-improvement-mine/Mine");
const PillageTarget_1 = require("@civ-clone/base-unit-action-pillage/Rules/PillageTarget");
const Pillageable_1 = require("@civ-clone/base-unit-action-pillage/Rules/Pillageable");
const Pillaged_1 = require("@civ-clone/core-tile-improvement/Rules/Pillaged");
const Removed_1 = require("@civ-clone/core-tile-improvement/Rules/Removed");
const TerrainWorkSite_1 = require("@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite");
const Built_1 = require("@civ-clone/core-tile-improvement/Rules/Built");
const Yield_1 = require("@civ-clone/core-world/Rules/Yield");
const TurnStart_1 = require("@civ-clone/core-player/Rules/TurnStart");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
/** Forgets what `tile` yields, to everyone: each player's own yields are kept apart from the tile's. */
const clearYields = (tile, game) => {
    tile.clearYieldCache(null);
    game.players
        .entries()
        .forEach((player) => tile.clearYieldCache(player));
};
exports.clearYields = clearYields;
/** What the improvements on `tile` are of the great ones, in the order they were built. */
const greatImprovementsOn = (tile, game) => game.tileImprovements.getByTile(tile).filter(Improvements_1.isGreatImprovement);
exports.greatImprovementsOn = greatImprovementsOn;
/** Who `improvement`, a great one, belongs to: `null` for any other. */
const ownerOf = (improvement, game) => game.extension(GreatImprovementOwner_1.greatImprovementOwners).ownerOf(improvement);
exports.ownerOf = ownerOf;
/**
 * Whether `tile` is in `player`'s territory, for a great improvement: in a game with territory (core-territory, as
 *  Culture has it), a tile they hold; without, a tile one of their cities can work that no other player's city is
 *  working.
 */
const inTerritory = (player, tile, game) => {
    var _a, _b;
    const holder = (0, TileOwner_1.holderOf)(tile), cities = game.cities.getByPlayer(player);
    if (holder !== null) {
        return holder === player;
    }
    // A game with territory has every city hold its own tile at least, so a tile none holds is no one's.
    if (cities.some((city) => (0, TileOwner_1.heldBy)(city) !== null)) {
        return false;
    }
    const worker = (_b = (_a = game.workedTiles.getByTile(tile)) === null || _a === void 0 ? void 0 : _a.city()) !== null && _b !== void 0 ? _b : null;
    return ((worker === null || worker.player() === player) &&
        cities.some((city) => city.tiles().includes(tile)));
};
exports.inTerritory = inTerritory;
/**
 * Whether `player`'s great person may build a great improvement on `tile`: a land tile in their territory
 *  (`inTerritory`), not a city's own, with no great improvement on it yet.
 */
const mayBuildGreatImprovement = (player, tile, game) => tile.isLand() &&
    game.cities.getByTile(tile) === null &&
    (0, exports.greatImprovementsOn)(tile, game).length === 0 &&
    (0, exports.inTerritory)(player, tile, game);
exports.mayBuildGreatImprovement = mayBuildGreatImprovement;
/**
 * Builds `Improvement` on `tile` at once, for `player`, who owns it from then on. It is built as any improvement is:
 *  the set's `Built` rules put it on the tile, and `registerGreatImprovements`' take the farming and mining off. Returns
 *  the improvement, which has no owner where the set's rules didn't put it on the tile.
 */
const buildGreatImprovement = (Improvement, tile, player, game) => {
    const improvement = new Improvement(tile, game.rules);
    // Only one the set's rules put on the tile has an owner.
    if (game.tileImprovements.includes(improvement)) {
        game.extension(GreatImprovementOwner_1.greatImprovementOwners).setOwner(improvement, player);
    }
    return improvement;
};
exports.buildGreatImprovement = buildGreatImprovement;
const isOneOf = (improvement, Types) => Types.some((Type) => improvement instanceof Type);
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
const registerGreatImprovements = (game, { prefix = 'base-great-improvement', improvements = Improvements_1.greatImprovements, replaces = [Irrigation_1.default, Farmland_1.default, Mine_1.default], } = {}) => {
    const owners = game.extension(GreatImprovementOwner_1.greatImprovementOwners), isOurs = (improvement) => isOneOf(improvement, improvements), oursOn = (tile) => game.tileImprovements.getByTile(tile).filter(isOurs), 
    // A plain improvement a great one is a kind of: a Fortress, for a Citadel.
    isKindOfOurs = (improvement, tile) => !isOurs(improvement) &&
        oursOn(tile).some((ours) => ours instanceof improvement.constructor), takeOff = (tile, improvement) => {
        // Through the rules, so that the map is told. A set without any has it taken off here.
        game.rules.process(Removed_1.default, tile, improvement);
        if (game.tileImprovements.includes(improvement)) {
            game.tileImprovements.unregister(improvement);
        }
        (0, exports.clearYields)(tile, game);
    }, takeOffAll = (tile, which) => game.tileImprovements
        .getByTile(tile)
        .filter(which)
        .forEach((improvement) => takeOff(tile, improvement)), 
    // An owned great improvement on `tile`, in a game with territory, belongs to whoever holds the tile. One whose tile
    //  no one holds any more (its city destroyed) stays its owner's until someone does.
    followHolder = (tile) => {
        const holder = (0, TileOwner_1.holderOf)(tile);
        if (holder === null) {
            return;
        }
        oursOn(tile)
            .filter((improvement) => {
            const owner = owners.ownerOf(improvement);
            // One with no owner yet (as while a save is loaded, before the owners are) is left alone.
            return owner !== null && owner !== holder;
        })
            .forEach((improvement) => owners.setOwner(improvement, holder));
    }, 
    // `city` is `player`'s now, taken or handed over. With territory, the tiles it holds go with it; without, the great
    //  improvements it can work go with it, unless another of the old owner's cities can still work them.
    changedHands = (city, player, previous) => {
        const held = (0, TileOwner_1.heldBy)(city);
        if (held !== null) {
            held.forEach(followHolder);
            return;
        }
        city
            .tiles()
            .entries()
            .flatMap(oursOn)
            .filter((improvement) => owners.ownerOf(improvement) === previous &&
            !game.cities
                .getByPlayer(previous)
                .some((other) => other !== city && other.tiles().includes(improvement.tile())))
            .forEach((improvement) => owners.setOwner(improvement, player));
    };
    // A tile changing hands as borders move (core-territory's, as Culture's are).
    game.engine.on('territory:changed', followHolder);
    game.classes.register(...improvements, GreatImprovementOwner_1.default);
    // As a set's own are, so a save names them and the Civilopedia has a page for each. No `Available` rule offers them,
    //  so no worker builds one.
    game.availableTileImprovements.register(...improvements);
    game.rules.register(
    // What a tile yields to each player changes with one of these on it, and a set's own rules forget only the tile's.
    ...[Built_1.default, Pillaged_1.default, Removed_1.default].map((RuleType) => new RuleType(`${prefix}:tile-improvement/${RuleType.name.toLowerCase()}/clear-yields`, new Priorities_1.Low(), new Criterion_1.default((tile, improvement) => isOurs(improvement)), new Effect_1.default((tile) => (0, exports.clearYields)(tile, game)))), new Built_1.default(`${prefix}:tile-improvement/built/replace`, new Priorities_1.Low(), new Criterion_1.default((tile, improvement) => isOurs(improvement) && game.cities.getByTile(tile) === null), new Effect_1.default((tile, improvement) => takeOffAll(tile, (other) => other !== improvement &&
        (isOneOf(other, replaces) ||
            isOurs(other) ||
            improvement instanceof
                other.constructor)))), 
    // For a set whose workers can still be told to build them: what a great improvement took the place of is taken off
    //  again, leaving the great one.
    new Built_1.default(`${prefix}:tile-improvement/built/replaced`, new Priorities_1.Low(), new Criterion_1.default((tile, improvement) => !isOurs(improvement) &&
        oursOn(tile).length > 0 &&
        (isOneOf(improvement, replaces) || isKindOfOurs(improvement, tile))), new Effect_1.default((tile, improvement) => takeOff(tile, improvement))), 
    // A city works what's under it already: one founded on a great improvement, or that has one finished under it,
    //  takes it off, as Civilization's does a Fortress.
    new Built_1.default(`${prefix}:tile-improvement/built/under-a-city`, new Priorities_1.Low(), new Criterion_1.default((tile, improvement) => isOurs(improvement) && game.cities.getByTile(tile) !== null), new Effect_1.default((tile, improvement) => takeOff(tile, improvement))), new Created_1.default(`${prefix}:city/created/take-off-improvements`, new Effect_1.default((city) => takeOffAll(city.tile(), isOurs))), ...[Pillaged_1.default, Removed_1.default].map((RuleType) => new RuleType(`${prefix}:tile-improvement/${RuleType.name.toLowerCase()}/owner`, new Priorities_1.Low(), new Criterion_1.default((tile, improvement) => isOurs(improvement)), new Effect_1.default((tile, improvement) => owners.forget(improvement)))), new Pillageable_1.default(`${prefix}:tile-improvement/pillageable`, new Criterion_1.default(isOurs), new Effect_1.default(() => true)), 
    // Before the routes, as a mine goes before them.
    new PillageTarget_1.default(`${prefix}:unit/pillage-target`, new Priorities_1.High(), new Criterion_1.default((unit, tile, candidates) => candidates.some(isOurs)), new Effect_1.default((unit, tile, candidates) => candidates.find(isOurs))), 
    // Workers of their own accord leave the tile alone, but for its routes and cleaning it up.
    new TerrainWorkSite_1.default(`${prefix}:terrain-work-site/keep-great-improvements`, new Criterion_1.default((tile) => oursOn(tile).length > 0), new Effect_1.default((tile, player, job) => (0, TerrainWorkSite_1.isRouteJob)(job) || job === 'cleanPollution')), ...[Captured_1.default, Transferred_1.default].map((RuleType) => new RuleType(`${prefix}:city/${RuleType.name.toLowerCase()}/owners`, new Effect_1.default((city, player, previous) => changedHands(city, player, previous)))));
};
exports.registerGreatImprovements = registerGreatImprovements;
/**
 * What each great improvement adds to its tile, for whichever city works it, as a tile `Yield` rule each: `table`'s
 *  rows, each with a `Description` for the Civilopedia. The yield types are the glue's, so each reaches a city under
 *  its set (research on a tile under one, trade under another).
 */
const greatImprovementYields = (game, table, { prefix = 'base-great-improvement' } = {}) => table.map(([Improvement, YieldType, value]) => new Yield_1.default(`${prefix}:tile/yield/${Improvement.name}`, new Criterion_1.default((tile) => game.tileImprovements
    .getByTile(tile)
    .some((improvement) => improvement instanceof Improvement)), new Effect_1.default(() => new YieldType(value, Improvement.name)), new Description_1.default({
    type: 'improvement_yield',
    subject: Types_1.Land,
    yield: YieldType,
    value,
    improvement: Improvement,
})));
exports.greatImprovementYields = greatImprovementYields;
/**
 * Rules of `RuleType` (base-unit-action-rules' `CanImprove`, where a game's sets have it) that keep workers from
 *  building what a great improvement took the place of (`replaces`) on its tile, or the plain improvement it is a kind
 *  of (a Fortress on a Citadel), so the orders aren't offered and automated workers leave the tile alone. Until a set
 *  asks them, `registerGreatImprovements` takes off whatever is built there anyway.
 */
const greatImprovementVetoes = (RuleType, game, { prefix = 'base-great-improvement', improvements = Improvements_1.greatImprovements, replaces = [Irrigation_1.default, Farmland_1.default, Mine_1.default], } = {}) => [
    new RuleType(`${prefix}:tile-improvement/can-improve/great-improvement`, new Criterion_1.default((tile, Improvement) => {
        const ours = game.tileImprovements
            .getByTile(tile)
            .filter((improvement) => isOneOf(improvement, improvements));
        return (ours.length > 0 &&
            (replaces.some((Replaced) => Improvement === Replaced ||
                Improvement.prototype instanceof Replaced) ||
                ours.some((improvement) => improvement instanceof Improvement)));
    }), new Effect_1.default(() => false)),
];
exports.greatImprovementVetoes = greatImprovementVetoes;
/**
 * Whether `other`'s units are at war with `player`, for a Citadel: the barbarians', and those of a player they have
 *  met with no peace or ceasefire between them (base-diplomacy's `atWar`). A player they haven't met isn't.
 */
const atWarWith = (player, other, game) => other !== player &&
    ((0, isBarbarian_1.default)(other) ||
        (0, standing_1.atWar)({ interactionRegistry: game.interactions }, player, other));
exports.atWarWith = atWarWith;
/**
 * The units a Citadel of `player`'s affects at the start of their turn, each with the first Citadel beside it: units
 *  beside one, of a player at war with them (`atWarWith`), not in a city, each once however many Citadels are near.
 *  Ships beside it are, as in Civilization V, but not the units they carry.
 */
const citadelTargets = (player, game) => {
    const targets = new Map();
    game
        .extension(GreatImprovementOwner_1.greatImprovementOwners)
        .entries()
        .filter((owner) => owner.player() === player &&
        owner.improvement() instanceof Improvements_1.Citadel &&
        game.tileImprovements.includes(owner.improvement()))
        .forEach((owner) => {
        const citadel = owner.improvement();
        citadel
            .tile()
            .getNeighbours()
            .filter((tile) => game.cities.getByTile(tile) === null)
            .flatMap((tile) => game.units.getByTile(tile))
            .filter((unit) => !unit.destroyed() &&
            !targets.has(unit) &&
            !game.transports.hasUnit(unit) &&
            (0, exports.atWarWith)(player, unit.player(), game))
            .forEach((unit) => {
            targets.set(unit, citadel);
        });
    });
    return [...targets.entries()];
};
exports.citadelTargets = citadelTargets;
/**
 * What a Citadel does, in `game`: at the start of its owner's turn, the `CitadelEffect` rules are processed for each
 *  unit it affects (`citadelTargets`), so a unit it unfortifies can't fortify again before the owner attacks. Before
 *  the set's own turn start rules (`High`), which heal units and reset their moves.
 */
const citadelRules = (game, { prefix = 'base-great-improvement' } = {}) => [
    new TurnStart_1.default(`${prefix}:player/turn-start/citadels`, new Priorities_1.High(), new Effect_1.default((player) => (0, exports.citadelTargets)(player, game).forEach(([unit, citadel]) => {
        game.rules.process(CitadelEffect_1.default, unit, citadel, player);
    }))),
];
exports.citadelRules = citadelRules;
/**
 * Civilization II's Citadel: `damage(unit)` of damage to each unit it affects (1 hit point's worth, as the glue says),
 *  never killing it: it leaves at least 1 hit point.
 */
const citadelDamage = ({ prefix = 'base-great-improvement', damage, }) => [
    new CitadelEffect_1.default(`${prefix}:citadel/effect/damage`, new Effect_1.default((unit) => {
        const [, maximum] = unit.hitPoints();
        unit.setDamage(Math.max(unit.damage(), Math.min(unit.damage() + damage(unit), maximum - 1)));
    })),
];
exports.citadelDamage = citadelDamage;
/**
 * Civilization's Citadel, as it has no hit points: each unit it affects loses its fortifying, finished or under way
 *  (base-unit-improvement-fortified's `Fortified`, base-unit-action-fortify's busy states), and its defence with it.
 */
const citadelUnfortify = (game, { prefix = 'base-great-improvement' } = {}) => [
    new CitadelEffect_1.default(`${prefix}:citadel/effect/unfortify`, new Effect_1.default((unit) => {
        game.unitImprovements
            .getByUnit(unit)
            .filter((improvement) => improvement instanceof Fortified_2.default)
            .forEach((improvement) => game.unitImprovements.unregister(improvement));
        const busy = unit.busy();
        if (busy instanceof Fortified_1.default || busy instanceof Fortifying_1.default) {
            unit.setBusy();
        }
    })),
];
exports.citadelUnfortify = citadelUnfortify;
exports.default = exports.registerGreatImprovements;
//# sourceMappingURL=greatImprovements.js.map