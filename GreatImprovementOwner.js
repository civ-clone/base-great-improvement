"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.greatImprovementOwners = exports.GreatImprovementOwnerRegistry = exports.GreatImprovementOwner = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/**
 * Who a great tile improvement belongs to: the player whose great person built it, until a city that can work its
 *  tile is taken. Without territory, a tile otherwise belongs to no one, and the Citadel needs to know whose it is.
 */
class GreatImprovementOwner extends DataObject_1.DataObject {
    constructor(improvement, player) {
        super();
        this._improvement = improvement;
        this._player = player;
        this.addKey('improvement', 'player');
    }
    improvement() {
        return this._improvement;
    }
    player() {
        return this._player;
    }
    setPlayer(player) {
        this._player = player;
    }
}
exports.GreatImprovementOwner = GreatImprovementOwner;
class GreatImprovementOwnerRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(GreatImprovementOwner);
        // An entry's improvement never changes, so nothing needs re-filing; its player does, so that isn't indexed.
        this._byImprovement = this.index((owner) => owner.improvement());
    }
    /** Who `improvement` belongs to, or `null` for one with no owner (any improvement that isn't a great one). */
    ownerOf(improvement) {
        var _a, _b;
        return (_b = (_a = this._byImprovement.get(improvement)[0]) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null;
    }
    /** Gives `improvement` to `player`, as when it is built or its city is taken. */
    setOwner(improvement, player) {
        const [existing] = this._byImprovement.get(improvement);
        if (existing !== undefined) {
            existing.setPlayer(player);
            return;
        }
        this.register(new GreatImprovementOwner(improvement, player));
    }
    /** Forgets who `improvement` belonged to, as when it is pillaged or taken off its tile. */
    forget(improvement) {
        this._byImprovement
            .get(improvement)
            .forEach((owner) => this.unregister(owner));
    }
}
exports.GreatImprovementOwnerRegistry = GreatImprovementOwnerRegistry;
/** Each great tile improvement's owner, saved with the game. */
exports.greatImprovementOwners = (0, Extension_1.defineExtension)('base-great-improvement:owners', {
    create: () => new GreatImprovementOwnerRegistry(),
    disposition: 'state',
});
exports.default = GreatImprovementOwner;
//# sourceMappingURL=GreatImprovementOwner.js.map