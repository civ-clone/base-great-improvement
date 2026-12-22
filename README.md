# base-great-improvement

Great tile improvements for [civ-clone](https://civ.one), as Civilization V's, for great people to build. Importing it
registers nothing.

- **The improvements** (`Improvements`): the `Academy` (a Great Scientist's), `Manufactory` (a Great Engineer's),
  `CustomsHouse` (a Great Merchant's), `Landmark` (a Great Artist's) and `Citadel` (a Great General's). The Citadel is a
  base-tile-improvement-fortress `Fortress`, so every set's Fortress rules apply to it: its defence, and a stack in it not
  dying together. `greatImprovements` lists them, and `isGreatImprovement` tells one.
- **Where:** `mayBuildGreatImprovement(player, tile, game)`: a land tile in the player's territory (`inTerritory`), not a
  city's own, with no great improvement on it yet. With territory (core-territory, as Culture has it) that is a tile
  they hold; without, a tile one of their cities can work that no other player's city is working.
- **Building one:** `buildGreatImprovement(Improvement, tile, player, game)` builds it at once, through the set's own
  `Built` rules, and saves its owner.
- **`registerGreatImprovements(game, { prefix, improvements, replaces })`:**
  - their classes, and each improvement's owner, saved as a state extension (`base-great-improvement:owners`);
  - a great improvement takes the place of the farming and mining on its tile (`replaces`: Irrigation, Farmland and
    Mines), of another great improvement, and of the plain improvement it is a kind of (a Citadel a Fortress). Roads,
    Railroads and other routes stay. Any of those built on its tile afterwards is taken off again, for a set whose
    workers can still be told to build them;
  - workers working of their own accord (base-strategy-terrain-work's `TerrainWorkSite`) keep to routes and cleaning up
    on its tile;
  - one under a city, or that a city is founded on, is taken off;
  - each can be pillaged (base-unit-action-pillage's `Pillageable`), before the routes (`PillageTarget`), and its owner
    is forgotten once it is pillaged or taken off;
  - what a tile yields to each player is forgotten as one is built, pillaged or taken off;
  - its owner changes to whoever takes a city that can work its tile, or is handed it (`Transferred`: a deal, a civil
    war, an incited revolt), unless another of the old owner's cities can still work it;
  - in a game with territory (core-territory, as Culture has it), its owner is whoever holds its tile as borders move;
    one whose tile no one holds any more, its city destroyed, stays its owner's until someone does.
- **`greatImprovementVetoes(RuleType, game, options)`:** rules of base-unit-action-rules' `CanImprove` type that keep a
  worker from being offered what a great improvement took the place of on its tile, or a Fortress on a Citadel. A set
  asks them once it has that version of base-unit-action-rules; until then, what is built there is taken off again.
- **`greatImprovementYields(game, [[Improvement, Yield, value], …])`:** what each adds to its tile, for whichever city
  works it, as tile `Yield` rules with descriptions for the Civilopedia. The yield types and numbers are the glue's.
- **The Citadel:**
  - `CitadelEffect` (`[Unit, Citadel, owner]`): what it does to a unit beside it of a player at war with its owner
    (`atWarWith`: the barbarians, and any player its owner has met with no peace or ceasefire between them);
  - `citadelRules(game)`: at the start of the owner's turn, before the set's own (`High`), the `CitadelEffect` rules for
    each such unit, not in a city, each once however many Citadels are near (`citadelTargets`): ships beside one too, as
    in Civilization V, but not the units they carry. So a unit it
    unfortifies can't fortify again before the owner attacks;
  - `citadelDamage({ damage })`: damage to each, never killing it (it leaves 1 hit point), as Civilization II's;
  - `citadelUnfortify(game)`: each loses its fortifying, finished or under way, as Civilization's has no hit points.

## Building and testing

```bash
pnpm install --ignore-scripts
npm run build
npm test
```
