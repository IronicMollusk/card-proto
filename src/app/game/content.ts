// ============================================================================
// HOLLOWREACH — card content (the ~100-card test set), tokens & heroes.
// Cards are pure data interpreted by the engine.
// ============================================================================
import {
  Ability,
  CardDef,
  EffectOp,
  Keyword,
  LeaderDef,
  TargetKind,
} from './models';

// --- authoring helpers ------------------------------------------------------

function comp(
  id: string,
  name: string,
  aspect: CardDef['aspect'],
  cost: number,
  rarity: CardDef['rarity'],
  might: number,
  resolve: number,
  text: string,
  extra: Partial<CardDef> = {},
): CardDef {
  return { id, name, aspect, type: 'companion', cost, rarity, might, resolve, text, ...extra };
}
function event(
  id: string,
  name: string,
  aspect: CardDef['aspect'],
  cost: number,
  rarity: CardDef['rarity'],
  text: string,
  extra: Partial<CardDef> = {},
): CardDef {
  return { id, name, aspect, type: 'event', cost, rarity, text, ...extra };
}
function gear(
  id: string,
  name: string,
  aspect: CardDef['aspect'],
  cost: number,
  rarity: CardDef['rarity'],
  text: string,
  gearDef: CardDef['gear'],
): CardDef {
  return { id, name, aspect, type: 'gear', cost, rarity, text, gear: gearDef, target: 'chosenFriendlyUnit' };
}

const arrival = (...ops: EffectOp[]): Ability => ({ trigger: 'arrival', ops });
const echo = (...ops: EffectOp[]): Ability => ({ trigger: 'echo', ops });
const ev = (...ops: EffectOp[]): Ability => ({ trigger: 'event', ops });

const dmg = (amount: number, target: TargetKind): EffectOp => ({ op: 'damage', amount, target });
const heal = (amount: number, target: TargetKind): EffectOp => ({ op: 'heal', amount, target });
const buff = (might: number, resolve: number, target: TargetKind): EffectOp => ({ op: 'buff', might, resolve, target });
const draw = (amount: number): EffectOp => ({ op: 'draw', amount });
const summon = (token: string, count = 1): EffectOp => ({ op: 'summon', token, count });
const armorOp = (amount: number): EffectOp => ({ op: 'armor', amount });
const grant = (keyword: Keyword, target: TargetKind): EffectOp => ({ op: 'grantKeyword', keyword, target });
const recall = (target: TargetKind): EffectOp => ({ op: 'recall', target });
const ramp = (amount = 1): EffectOp => ({ op: 'rampAttunement', count: amount });

// ===========================================================================
// TOKENS (generated, not in deck lists)
// ===========================================================================
const TOKENS: CardDef[] = [
  comp('tok_turret', 'Forge Turret', 'forge', 0, 'common', 0, 3, 'Guard.', { keywords: ['guard'], token: true }),
  comp('tok_sporeling', 'Sporeling', 'wild', 0, 'common', 1, 1, '', { token: true }),
  comp('tok_reefpup', 'Reef Pup', 'wild', 0, 'common', 2, 1, 'Swift.', { keywords: ['swift'], token: true }),
  comp('tok_echo', 'Echo of Self', 'gate', 0, 'common', 2, 2, 'Swift.', { keywords: ['swift'], token: true }),
  comp('tok_wisp', 'Tide Wisp', 'tide', 0, 'common', 1, 1, 'Ward.', { keywords: ['ward'], token: true }),
  comp('tok_runner', 'Gate Runner', 'gate', 0, 'common', 1, 1, 'Swift.', { keywords: ['swift'], token: true }),
];

// ===========================================================================
// TIDE — control, healing, bounce, ward (the world-ocean)
// ===========================================================================
const TIDE: CardDef[] = [
  comp('tide_tideling', 'Tideling', 'tide', 1, 'common', 1, 3, 'Guard.', { keywords: ['guard'] }),
  comp('tide_adept', 'Current Adept', 'tide', 2, 'common', 2, 2, 'Arrival: Draw a card.', { abilities: [arrival(draw(1))] }),
  comp('tide_mistdancer', 'Mistdancer', 'tide', 2, 'common', 2, 2, 'Ward.', { keywords: ['ward'] }),
  comp('tide_warden', 'Reef Warden', 'tide', 3, 'common', 2, 5, 'Guard.', { keywords: ['guard'] }),
  comp('tide_tidecaller', 'Tidecaller', 'tide', 3, 'uncommon', 3, 3, 'Arrival: Restore 3 Vitality to your hero.', {
    abilities: [arrival(heal(3, 'friendlyBase'))],
  }),
  comp('tide_mystic', 'Coral Mystic', 'tide', 4, 'uncommon', 3, 3, 'Arrival: Give a friendly companion Ward.', {
    target: 'chosenFriendlyUnit',
    abilities: [arrival(grant('ward', 'chosenFriendlyUnit'))],
  }),
  comp('tide_siren', 'Deepwatch Siren', 'tide', 4, 'rare', 3, 4, 'Arrival: Return an enemy companion to its owner’s hand.', {
    target: 'chosenEnemyUnit',
    abilities: [arrival(recall('chosenEnemyUnit'))],
  }),
  comp('tide_guardian', 'Pearl Guardian', 'tide', 5, 'common', 4, 7, 'Guard.', { keywords: ['guard'] }),
  comp('tide_calf', 'Leviathan Calf', 'tide', 6, 'uncommon', 6, 6, 'Siphon.', { keywords: ['siphon'] }),
  comp('tide_abyssal', 'Abyssal Warden', 'tide', 7, 'rare', 6, 8, 'Guard, Ward.', { keywords: ['guard', 'ward'] }),
  comp('tide_oracle', 'Brine Oracle', 'tide', 5, 'rare', 3, 5, 'Arrival: Restore 4 Vitality and draw a card.', {
    abilities: [arrival(heal(4, 'friendlyBase'), draw(1))],
  }),

  event('tide_ripple', 'Ripple', 'tide', 1, 'common', 'Deal 2 damage to a character. Surge (2): deal 4 instead.', {
    target: 'chosenEnemyChar',
    abilities: [ev(dmg(2, 'chosenEnemyChar'))],
    surge: { cost: 2, text: 'Deal 4 instead.', ops: [dmg(2, 'chosenEnemyChar')] },
  }),
  event('tide_crash', 'Crashing Wave', 'tide', 3, 'uncommon', 'Deal 3 to an enemy character. Surge (2): also deal 3 to the enemy hero.', {
    target: 'chosenEnemyChar',
    abilities: [ev(dmg(3, 'chosenEnemyChar'))],
    surge: { cost: 2, text: 'Also deal 3 to the enemy hero.', ops: [dmg(3, 'enemyBase')] },
  }),
  event('tide_undertow', 'Undertow', 'tide', 2, 'common', 'Return a companion to its owner’s hand.', {
    target: 'chosenAnyUnit',
    abilities: [ev(recall('chosenAnyUnit'))],
  }),
  event('tide_spring', 'Healing Spring', 'tide', 2, 'common', 'Restore 6 Vitality to your hero.', { abilities: [ev(heal(6, 'friendlyBase'))] }),
  event('tide_mist', 'Soothing Mist', 'tide', 1, 'common', 'Restore 4 Vitality to a friendly character.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(heal(4, 'chosenFriendlyUnit'))],
  }),
  event('tide_surge', 'Tidal Surge', 'tide', 4, 'uncommon', 'Deal 2 to all enemy companions. Surge (2): deal 3 instead.', {
    abilities: [ev(dmg(2, 'enemyUnits'))],
    surge: { cost: 2, text: 'Deal 3 instead.', ops: [dmg(1, 'enemyUnits')] },
  }),
  event('tide_maelstrom', 'Maelstrom', 'tide', 6, 'rare', 'Deal 4 to all enemy companions.', { abilities: [ev(dmg(4, 'enemyUnits'))] }),
  event('tide_study', 'Study the Currents', 'tide', 2, 'common', 'Draw 2 cards.', { abilities: [ev(draw(2))] }),

  gear('tide_charm', 'Coral Charm', 'tide', 1, 'common', 'Friendly companion gets +0/+2 and Ward.', { resolve: 2, keywords: ['ward'] }),
  gear('tide_blade', 'Tidesteel Blade', 'tide', 2, 'uncommon', 'Friendly companion gets +2/+1 and Siphon.', { might: 2, resolve: 1, keywords: ['siphon'] }),
];

// ===========================================================================
// FORGE — armor, big bodies, gear, ramp, guard (dwarven Sphere-craft)
// ===========================================================================
const FORGE: CardDef[] = [
  comp('forge_apprentice', 'Forge Apprentice', 'forge', 1, 'common', 1, 2, 'Arrival: Gain 2 Armor.', { abilities: [arrival(armorOp(2))] }),
  comp('forge_sentinel', 'Stoneward Sentinel', 'forge', 2, 'common', 1, 4, 'Guard.', { keywords: ['guard'] }),
  comp('forge_smith', 'Gearsmith', 'forge', 2, 'common', 2, 2, 'Arrival: Gain 3 Armor.', { abilities: [arrival(armorOp(3))] }),
  comp('forge_engineer', 'Cog Engineer', 'forge', 3, 'uncommon', 2, 3, 'Arrival: Summon a Forge Turret (0/3, Guard).', {
    abilities: [arrival(summon('tok_turret'))],
  }),
  comp('forge_golem', 'Anvil Golem', 'forge', 3, 'common', 3, 5, 'Guard.', { keywords: ['guard'] }),
  comp('forge_delver', 'Deepdelver', 'forge', 3, 'uncommon', 2, 4, 'Arrival: Gain +1 maximum Attunement.', { abilities: [arrival(ramp(1))] }),
  comp('forge_knight', 'Runeforged Knight', 'forge', 4, 'common', 4, 5, '', {}),
  comp('forge_engine', 'Tunnel Engine', 'forge', 4, 'uncommon', 3, 4, 'Arrival: Gain +1 maximum Attunement and 2 Armor.', {
    abilities: [arrival(ramp(1), armorOp(2))],
  }),
  comp('forge_mountain', 'Mountainheart', 'forge', 5, 'common', 4, 7, 'Guard.', { keywords: ['guard'] }),
  comp('forge_colossus', 'Magma Colossus', 'forge', 6, 'uncommon', 7, 6, 'Pierce.', { keywords: ['pierce'] }),
  comp('forge_bulwark', 'Ancient Bulwark', 'forge', 7, 'rare', 6, 9, 'Guard, Ward.', { keywords: ['guard', 'ward'] }),
  comp('forge_warden', 'Vault Warden', 'forge', 5, 'rare', 4, 6, 'Guard. Arrival: Gain 4 Armor.', { keywords: ['guard'], abilities: [arrival(armorOp(4))] }),

  event('forge_reinforce', 'Reinforce', 'forge', 1, 'common', 'Gain 5 Armor.', { abilities: [ev(armorOp(5))] }),
  event('forge_hammer', 'Forge Hammer', 'forge', 2, 'common', 'Deal 3 damage to an enemy companion.', {
    target: 'chosenEnemyUnit',
    abilities: [ev(dmg(3, 'chosenEnemyUnit'))],
  }),
  event('forge_pour', 'Molten Pour', 'forge', 4, 'uncommon', 'Deal 5 damage to an enemy character.', {
    target: 'chosenEnemyChar',
    abilities: [ev(dmg(5, 'chosenEnemyChar'))],
  }),
  event('forge_fortify', 'Fortify', 'forge', 2, 'common', 'Give a friendly companion +0/+3 and Guard.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(buff(0, 3, 'chosenFriendlyUnit'), grant('guard', 'chosenFriendlyUnit'))],
  }),
  event('forge_slam', 'Seismic Slam', 'forge', 5, 'uncommon', 'Deal 3 to all enemy companions and gain 3 Armor.', {
    abilities: [ev(dmg(3, 'enemyUnits'), armorOp(3))],
  }),
  event('forge_charter', 'Quarry Charter', 'forge', 2, 'uncommon', 'Gain +1 maximum Attunement and draw a card.', {
    abilities: [ev(ramp(1), draw(1))],
  }),

  gear('forge_plate', 'Dwarven Plate', 'forge', 2, 'common', 'Friendly companion gets +0/+3 and Guard.', { resolve: 3, keywords: ['guard'] }),
  gear('forge_axe', 'Runic Axe', 'forge', 3, 'common', 'Friendly companion gets +3/+1.', { might: 3, resolve: 1 }),
  gear('forge_arm', 'Cogwork Arm', 'forge', 1, 'common', 'Friendly companion gets +1/+1.', { might: 1, resolve: 1 }),
  gear('forge_aegis', 'Aegis Shield', 'forge', 4, 'uncommon', 'Friendly companion gets +1/+4, Guard and Ward.', {
    might: 1,
    resolve: 4,
    keywords: ['guard', 'ward'],
  }),
];

// ===========================================================================
// WILD — cheap aggressive bodies, swarm, buffs, swift, pierce (habitat fauna)
// ===========================================================================
const WILD: CardDef[] = [
  comp('wild_pup', 'Reef Pup', 'wild', 1, 'common', 2, 1, 'Swift.', { keywords: ['swift'] }),
  comp('wild_thornling', 'Thornling', 'wild', 1, 'common', 1, 2, 'Pierce.', { keywords: ['pierce'] }),
  comp('wild_falcon', 'Hunting Falcon', 'wild', 1, 'uncommon', 1, 1, 'Swift. Arrival: Deal 1 to an enemy character.', {
    keywords: ['swift'],
    target: 'chosenEnemyChar',
    abilities: [arrival(dmg(1, 'chosenEnemyChar'))],
  }),
  comp('wild_runner', 'Pack Runner', 'wild', 2, 'common', 3, 1, 'Swift.', { keywords: ['swift'] }),
  comp('wild_bramble', 'Bramble Beast', 'wild', 2, 'common', 2, 3, '', {}),
  comp('wild_lasher', 'Vine Lasher', 'wild', 2, 'common', 1, 4, 'Guard.', { keywords: ['guard'] }),
  comp('wild_spore', 'Spore Mother', 'wild', 3, 'uncommon', 2, 3, 'Arrival: Summon two Sporelings (1/1).', { abilities: [arrival(summon('tok_sporeling', 2))] }),
  comp('wild_razor', 'Razorback', 'wild', 3, 'common', 4, 2, 'Pierce.', { keywords: ['pierce'] }),
  comp('wild_grove', 'Grovekeeper', 'wild', 4, 'rare', 3, 5, 'Arrival: Give your other companions +1/+1.', {
    abilities: [arrival(buff(1, 1, 'friendlyUnits'))],
  }),
  comp('wild_alpha', 'Alpha Stalker', 'wild', 5, 'uncommon', 5, 4, 'Swift.', { keywords: ['swift'] }),
  comp('wild_tangler', 'Ancient Tangler', 'wild', 6, 'common', 5, 7, 'Guard.', { keywords: ['guard'] }),
  comp('wild_wyrm', 'Apex Wyrm', 'wild', 7, 'rare', 8, 6, 'Pierce.', { keywords: ['pierce'] }),

  event('wild_growth', 'Wild Growth', 'wild', 1, 'common', 'Give a friendly companion +2/+2.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(buff(2, 2, 'chosenFriendlyUnit'))],
  }),
  event('wild_charge', 'Feral Charge', 'wild', 1, 'common', 'Give a friendly companion +2/+0 and Swift.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(buff(2, 0, 'chosenFriendlyUnit'), grant('swift', 'chosenFriendlyUnit'))],
  }),
  event('wild_venom', 'Venom Spit', 'wild', 1, 'common', 'Deal 1 to an enemy character. Surge (2): deal 3 instead.', {
    target: 'chosenEnemyChar',
    abilities: [ev(dmg(1, 'chosenEnemyChar'))],
    surge: { cost: 2, text: 'Deal 3 instead.', ops: [dmg(2, 'chosenEnemyChar')] },
  }),
  event('wild_tactics', 'Pack Tactics', 'wild', 2, 'common', 'Give your companions +1/+1.', { abilities: [ev(buff(1, 1, 'friendlyUnits'))] }),
  event('wild_thornburst', 'Thornburst', 'wild', 3, 'uncommon', 'Deal 2 to all enemy companions.', { abilities: [ev(dmg(2, 'enemyUnits'))] }),
  event('wild_overrun', 'Overrun', 'wild', 4, 'rare', 'Give your companions +1/+0 and Pierce.', {
    abilities: [ev(buff(1, 0, 'friendlyUnits'), grant('pierce', 'friendlyUnits'))],
  }),
  event('wild_stampede', 'Stampede', 'wild', 5, 'uncommon', 'Give your companions +2/+1.', { abilities: [ev(buff(2, 1, 'friendlyUnits'))] }),

  gear('wild_claws', 'Bone Claws', 'wild', 2, 'common', 'Friendly companion gets +2/+0 and Pierce.', { might: 2, keywords: ['pierce'] }),
  gear('wild_hide', 'Hide Barding', 'wild', 1, 'common', 'Friendly companion gets +0/+2.', { resolve: 2 }),
  gear('wild_antler', 'Antler Crown', 'wild', 3, 'uncommon', 'Friendly companion gets +2/+2 and Swift.', { might: 2, resolve: 2, keywords: ['swift'] }),
];

// ===========================================================================
// GATE — tempo, draw, blink/recall, burst (portal magic)
// ===========================================================================
const GATE: CardDef[] = [
  comp('gate_runner', 'Gate Runner', 'gate', 1, 'common', 1, 1, 'Swift. Arrival: Draw a card.', { keywords: ['swift'], abilities: [arrival(draw(1))] }),
  comp('gate_scout', 'Blink Scout', 'gate', 2, 'uncommon', 2, 2, 'Arrival: Return a friendly companion to your hand.', {
    target: 'chosenFriendlyUnit',
    abilities: [arrival(recall('chosenFriendlyUnit'))],
  }),
  comp('gate_sentry', 'Warp Sentry', 'gate', 2, 'common', 2, 3, '', {}),
  comp('gate_adept', 'Portal Adept', 'gate', 3, 'common', 2, 3, 'Arrival: Draw a card.', { abilities: [arrival(draw(1))] }),
  comp('gate_phase', 'Phase Stalker', 'gate', 3, 'common', 4, 2, 'Swift.', { keywords: ['swift'] }),
  comp('gate_flicker', 'Flicker Mage', 'gate', 3, 'uncommon', 2, 2, 'Arrival: Give a friendly companion Ward.', {
    target: 'chosenFriendlyUnit',
    abilities: [arrival(grant('ward', 'chosenFriendlyUnit'))],
  }),
  comp('gate_riftcaller', 'Riftcaller', 'gate', 4, 'uncommon', 3, 4, 'Arrival: Deal 2 to an enemy character.', {
    target: 'chosenEnemyChar',
    abilities: [arrival(dmg(2, 'chosenEnemyChar'))],
  }),
  comp('gate_twin', 'Echo Twin', 'gate', 4, 'rare', 3, 3, 'Arrival: Summon an Echo of Self (2/2, Swift).', { abilities: [arrival(summon('tok_echo'))] }),
  comp('gate_keeper', 'Gatekeeper', 'gate', 5, 'common', 4, 5, 'Guard.', { keywords: ['guard'] }),
  comp('gate_harbinger', 'Void Harbinger', 'gate', 6, 'rare', 5, 5, 'Arrival: Deal 3 to an enemy character and draw a card.', {
    target: 'chosenEnemyChar',
    abilities: [arrival(dmg(3, 'chosenEnemyChar'), draw(1))],
  }),
  comp('gate_leviathan', 'Astral Leviathan', 'gate', 7, 'legendary', 6, 6, 'Swift.', { keywords: ['swift'] }),

  event('gate_warpstrike', 'Warp Strike', 'gate', 1, 'common', 'Deal 2 to the enemy hero. Surge (2): deal 4 instead.', {
    abilities: [ev(dmg(2, 'enemyBase'))],
    surge: { cost: 2, text: 'Deal 4 instead.', ops: [dmg(2, 'enemyBase')] },
  }),
  event('gate_blink', 'Blink', 'gate', 1, 'common', 'Return a friendly companion to your hand, then draw a card.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(recall('chosenFriendlyUnit'), draw(1))],
  }),
  event('gate_insight', 'Arcane Insight', 'gate', 2, 'common', 'Draw 2 cards.', { abilities: [ev(draw(2))] }),
  event('gate_displace', 'Displacement', 'gate', 2, 'common', 'Return a companion to its owner’s hand.', {
    target: 'chosenAnyUnit',
    abilities: [ev(recall('chosenAnyUnit'))],
  }),
  event('gate_riftbolt', 'Rift Bolt', 'gate', 3, 'uncommon', 'Deal 4 to an enemy character.', {
    target: 'chosenEnemyChar',
    abilities: [ev(dmg(4, 'chosenEnemyChar'))],
  }),
  event('gate_ambush', 'Teleport Ambush', 'gate', 3, 'uncommon', 'Summon two Gate Runners (1/1, Swift).', { abilities: [ev(summon('tok_runner', 2))] }),
  event('gate_power', 'Surge of Power', 'gate', 4, 'rare', 'Draw 3 cards.', { abilities: [ev(draw(3))] }),
  event('gate_cataclysm', 'Cataclysm Gate', 'gate', 7, 'legendary', 'Return all enemy companions to their owner’s hand.', {
    abilities: [ev(recall('enemyUnits'))],
  }),

  gear('gate_lens', 'Scrying Lens', 'gate', 2, 'common', 'Friendly companion gets +1/+1 and Swift.', { might: 1, resolve: 1, keywords: ['swift'] }),
];

// ===========================================================================
// NEUTRAL — flexible cards usable in any deck
// ===========================================================================
const NEUTRAL: CardDef[] = [
  comp('neu_stranger', 'Wayworn Stranger', 'neutral', 2, 'common', 2, 2, '', {}),
  comp('neu_merchant', 'Wandering Merchant', 'neutral', 3, 'common', 3, 3, 'Arrival: Draw a card.', { abilities: [arrival(draw(1))] }),
  comp('neu_merc', 'Hired Blade', 'neutral', 4, 'common', 5, 4, '', {}),
  comp('neu_sellsword', 'Veteran Sellsword', 'neutral', 5, 'uncommon', 5, 5, '', {}),
  event('neu_rations', 'Traveler’s Rations', 'neutral', 1, 'common', 'Restore 4 Vitality to your hero.', { abilities: [ev(heal(4, 'friendlyBase'))] }),
  event('neu_relic', 'Sphere Relic', 'neutral', 3, 'uncommon', 'Gain +2 maximum Attunement.', { abilities: [ev(ramp(2))] }),
  gear('neu_map', 'Old Star-Map', 'neutral', 1, 'common', 'Friendly companion gets +1/+1.', { might: 1, resolve: 1 }),
];

// ===========================================================================
// SUPPLEMENT — extra cards rounding the set toward ~100 and deepening decks
// ===========================================================================
const SUPPLEMENT: CardDef[] = [
  comp('tide_eel', 'Razorfin Eel', 'tide', 4, 'common', 4, 3, 'Pierce.', { keywords: ['pierce'] }),
  comp('tide_herald', 'Tide Herald', 'tide', 6, 'rare', 5, 6, 'Arrival: Restore 5 Vitality to your hero.', { abilities: [arrival(heal(5, 'friendlyBase'))] }),
  comp('forge_sapper', 'Tunnel Sapper', 'forge', 2, 'common', 2, 2, 'Arrival: Deal 2 to an enemy companion.', {
    target: 'chosenEnemyUnit',
    abilities: [arrival(dmg(2, 'chosenEnemyUnit'))],
  }),
  comp('forge_ram', 'Siege Ram', 'forge', 4, 'common', 4, 4, 'Pierce.', { keywords: ['pierce'] }),
  comp('wild_hatchling', 'Wyrm Hatchling', 'wild', 2, 'common', 2, 2, 'Arrival: Summon a Sporeling (1/1).', { abilities: [arrival(summon('tok_sporeling'))] }),
  comp('gate_courier', 'Rift Courier', 'gate', 5, 'uncommon', 4, 4, 'Arrival: Draw 2 cards.', { abilities: [arrival(draw(2))] }),
  comp('gate_threshold', 'Threshold Warden', 'gate', 4, 'common', 3, 5, 'Guard.', { keywords: ['guard'] }),
  event('gate_sidestep', 'Sidestep', 'gate', 1, 'common', 'Give a friendly companion Ward.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(grant('ward', 'chosenFriendlyUnit'))],
  }),
  comp('neu_giant', 'Vagrant Giant', 'neutral', 6, 'common', 6, 6, '', {}),

  // --- personal weapons / gear / "moves" — equip or empower YOUR character ---
  gear('neu_saber', 'Sphere-Forged Saber', 'neutral', 2, 'common', 'Equip to a friendly combatant: +2/+0. (Great on your character.)', { might: 2 }),
  gear('forge_gauntlets', 'Runic Gauntlets', 'forge', 3, 'uncommon', 'Equip: +1/+2 and Guard.', { might: 1, resolve: 2, keywords: ['guard'] }),
  gear('gate_cloak', 'Phase Cloak', 'gate', 2, 'common', 'Equip: +0/+1 and Ward.', { resolve: 1, keywords: ['ward'] }),
  event('wild_warcry', 'War Cry', 'wild', 2, 'common', 'Give a friendly combatant +2/+2 and Taunt (it draws enemy aggro).', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(buff(2, 2, 'chosenFriendlyUnit'), grant('taunt', 'chosenFriendlyUnit'))],
  }),
  event('neu_secondwind', 'Second Wind', 'neutral', 2, 'common', 'Restore 5 health to a friendly combatant.', {
    target: 'chosenFriendlyUnit',
    abilities: [ev(heal(5, 'chosenFriendlyUnit'))],
  }),
];

// ===========================================================================
// Registry
// ===========================================================================
export const ALL_CARDS: CardDef[] = [...TIDE, ...FORGE, ...WILD, ...GATE, ...NEUTRAL, ...SUPPLEMENT];
export const CARD_DB: Record<string, CardDef> = {};
for (const c of [...ALL_CARDS, ...TOKENS]) CARD_DB[c.id] = c;

export function def(id: string): CardDef {
  const d = CARD_DB[id];
  if (!d) throw new Error(`Unknown card id: ${id}`);
  return d;
}

// ===========================================================================
// LEADERS (Character classes) — each is a persistent combatant on the board
// with Power/HP, a once-per-turn ability, and a Base (life total). The full
// lore-driven class roster will be authored later from the design doc; these
// two exist so the prototype is playable. Adding a class is pure data.
// ===========================================================================
export const LEADERS: LeaderDef[] = [
  {
    id: 'lead_tideforge',
    name: 'Maren of the Deepworks',
    className: 'Bulwark Warden',
    title: 'Tideforge Warden',
    aspects: ['tide', 'forge'],
    flavor: 'A dwarven hydromancer who reads the ancient tides like the Builders once did.',
    might: 3,
    hp: 20,
    baseHp: 30,
    keywords: ['guard'], // a frontline tank who naturally soaks attacks
    ability: { name: 'Bulwark', cost: 2, text: 'Gain 3 Armor on your Base.', ops: [armorOp(3)] },
  },
  {
    id: 'lead_wildgate',
    name: 'Sef the Untethered',
    className: 'Gate Raider',
    title: 'Wildgate Raider',
    aspects: ['wild', 'gate'],
    flavor: 'A gate-runner who hunts across a dozen continents before the Sphere’s false dawn.',
    might: 4,
    hp: 16,
    baseHp: 30,
    keywords: ['swift'],
    ability: { name: 'Quick Strike', cost: 2, text: 'Deal 1 damage to any target.', ops: [dmg(1, 'chosenAnyChar')], target: 'chosenAnyChar' },
  },
];

export const LEADER_DB: Record<string, LeaderDef> = {};
for (const l of LEADERS) LEADER_DB[l.id] = l;

// Register a CardDef for each Leader so the Character renders like any card and
// def(leaderId) works in the engine/UI.
for (const l of LEADERS) {
  CARD_DB[l.id] = {
    id: l.id,
    name: l.name,
    aspect: l.aspects[0],
    type: 'companion',
    cost: 0,
    rarity: 'legendary',
    text: `${l.className} — ${l.ability.name}: ${l.ability.text}`,
    might: l.might,
    resolve: l.hp,
    keywords: l.keywords ?? [],
    token: true, // never enters a deck/discard; it is the Character
  };
}
