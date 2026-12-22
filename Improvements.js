"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isGreatImprovement = exports.greatImprovements = exports.Citadel = exports.Landmark = exports.CustomsHouse = exports.Manufactory = exports.Academy = void 0;
const Fortress_1 = require("@civ-clone/base-tile-improvement-fortress/Fortress");
const TileImprovement_1 = require("@civ-clone/core-tile-improvement/TileImprovement");
/** A great tile improvement: research on its tile, built by a Great Scientist, as Civilization V's. */
class Academy extends TileImprovement_1.default {
}
exports.Academy = Academy;
/** A great tile improvement: shields on its tile, built by a Great Engineer, as Civilization V's. */
class Manufactory extends TileImprovement_1.default {
}
exports.Manufactory = Manufactory;
/** A great tile improvement: trade on its tile, built by a Great Merchant, as Civilization V's. */
class CustomsHouse extends TileImprovement_1.default {
}
exports.CustomsHouse = CustomsHouse;
/** A great tile improvement: luxuries on its tile, built by a Great Artist, as Civilization V's Landmark. */
class Landmark extends TileImprovement_1.default {
}
exports.Landmark = Landmark;
/**
 * A great tile improvement built by a Great General, as Civilization V's: a `Fortress`, so every set's Fortress rules
 *  apply to it (its defence, and a stack in it not dying together), with what else it does a `CitadelEffect` rule.
 */
class Citadel extends Fortress_1.default {
}
exports.Citadel = Citadel;
/** The great tile improvements, in the order of the kinds that build them: Scientist, Engineer, Merchant, Artist, General. */
exports.greatImprovements = [
    Academy,
    Manufactory,
    CustomsHouse,
    Landmark,
    Citadel,
];
/** Whether `improvement` is one of `greatImprovements`. */
const isGreatImprovement = (improvement) => exports.greatImprovements.some((Improvement) => improvement instanceof Improvement);
exports.isGreatImprovement = isGreatImprovement;
//# sourceMappingURL=Improvements.js.map