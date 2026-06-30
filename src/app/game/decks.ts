// ============================================================================
// Prebuilt decks for the default duel. Two contrasting archetypes so the first
// playtest immediately shows off strategy: a grindy control deck vs a fast
// tempo/aggro deck.
// ============================================================================

export interface DeckDef {
  id: string;
  name: string;
  leaderId: string;
  blurb: string;
  /** [count, cardId] pairs, expanded into a 30-card list. */
  list: [number, string][];
}

function expand(list: [number, string][]): string[] {
  const out: string[] = [];
  for (const [n, id] of list) for (let i = 0; i < n; i++) out.push(id);
  return out;
}

export const DECKS: DeckDef[] = [
  {
    id: 'deck_tideforge',
    name: 'Tideforge Bulwark',
    leaderId: 'lead_tideforge',
    blurb: 'Stall behind Guards and Armor, answer threats with removal, win late with big bodies and Maelstrom.',
    list: [
      [2, 'forge_apprentice'],
      [2, 'tide_tideling'],
      [2, 'tide_ripple'],
      [1, 'forge_reinforce'],
      [2, 'forge_sentinel'],
      [1, 'forge_smith'],
      [2, 'tide_study'],
      [2, 'forge_hammer'],
      [1, 'forge_plate'],
      [2, 'forge_golem'],
      [1, 'forge_delver'],
      [1, 'tide_warden'],
      [1, 'tide_crash'],
      [1, 'forge_engine'],
      [1, 'tide_mystic'],
      [1, 'tide_siren'],
      [1, 'forge_pour'],
      [1, 'forge_mountain'],
      [1, 'tide_guardian'],
      [1, 'forge_slam'],
      [1, 'tide_maelstrom'],
      [1, 'forge_colossus'],
      [1, 'forge_bulwark'],
    ],
  },
  {
    id: 'deck_wildgate',
    name: 'Wildgate Raiders',
    leaderId: 'lead_wildgate',
    blurb: 'Flood the board with cheap Swift attackers, pump them with buffs, and close with Warp Strikes to the face.',
    list: [
      [2, 'wild_pup'],
      [2, 'wild_thornling'],
      [2, 'gate_runner'],
      [1, 'wild_falcon'],
      [2, 'gate_warpstrike'],
      [1, 'wild_charge'],
      [2, 'wild_runner'],
      [2, 'wild_razor'],
      [2, 'gate_phase'],
      [1, 'gate_scout'],
      [2, 'wild_growth'],
      [1, 'gate_insight'],
      [1, 'wild_spore'],
      [1, 'gate_riftcaller'],
      [1, 'wild_alpha'],
      [1, 'gate_twin'],
      [1, 'wild_tactics'],
      [1, 'gate_riftbolt'],
      [1, 'wild_overrun'],
      [1, 'gate_courier'],
      [1, 'wild_wyrm'],
      [1, 'wild_claws'],
    ],
  },
];

export function deckCards(deck: DeckDef): string[] {
  return expand(deck.list);
}
