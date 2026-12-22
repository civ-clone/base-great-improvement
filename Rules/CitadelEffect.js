"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CitadelEffect = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * What a Citadel does to `unit`, a unit of a player at war with its owner beside it (`[unit, citadel, owner]`), at the
 *  start of the owner's turn: each unit at most once a turn, however many Citadels are near, and never one in a city.
 *  Civilization II's glue does it a hit point of damage (`citadelDamage`), Civilization's, which has no hit points, has
 *  it lose its fortifying (`citadelUnfortify`).
 */
class CitadelEffect extends Rule_1.default {
}
exports.CitadelEffect = CitadelEffect;
exports.default = CitadelEffect;
//# sourceMappingURL=CitadelEffect.js.map