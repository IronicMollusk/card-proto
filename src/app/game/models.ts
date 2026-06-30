// ============================================================================
// HOLLOWREACH — core type model (v0.2)
// Inspired by Star Wars: Unlimited's Leader + Base structure, adapted so the
// player's CHARACTER is a persistent combatant in the fight (not just a life
// total). The engine is built for N players / teams and a threat (aggro) table
// so a future AI opponent can be dropped in; for now it runs 1v1 pass-and-play.
// ============================================================================

export type PlayerId = number; // 0,1,... — supports >2 for future coop
export type TeamId = number;

/** The four schools of "gesture-magic" used to command the ancient Sphere. */
export type Aspect = 'tide' | 'forge' | 'wild' | 'gate' | 'neutral';

export type CardType = 'companion' | 'gear' | 'event';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

/**
 * Combat keywords. Small on purpose — readable by players, deterministic for AI.
 *  - guard:  enemies must attack guards before anything else (hard wall / Sentinel).
 *  - swift:  may attack the turn it arrives (no summoning rest).
 *  - pierce: excess combat damage to a blocker spills onto the enemy Base.
 *  - ward:   the first time it would take damage, prevent it.
 *  - siphon: combat damage it deals also heals its controller's Base.
 *  - taunt:  generates extra Threat — pulls AI aggro onto this combatant.
 */
export type Keyword = 'guard' | 'swift' | 'pierce' | 'ward' | 'siphon' | 'taunt';

export const ALL_KEYWORDS: Keyword[] = ['guard', 'swift', 'pierce', 'ward', 'siphon', 'taunt'];

// ---------------------------------------------------------------------------
// Effect DSL — cards are DATA, not code. The engine interprets these ops.
// ---------------------------------------------------------------------------

export type TargetKind =
  | 'none'
  | 'self'
  | 'friendlyBase'
  | 'enemyBase'
  | 'friendlyUnits' // all friendly combatants (incl. character)
  | 'enemyUnits' // all enemy combatants (incl. character)
  | 'allUnits'
  | 'randomEnemyUnit'
  | 'chosenEnemyUnit' // an enemy combatant (construct or character), not Base
  | 'chosenFriendlyUnit' // a friendly combatant, not Base
  | 'chosenAnyUnit'
  | 'chosenEnemyChar' // an enemy combatant OR the enemy Base
  | 'chosenAnyChar'; // any combatant OR any Base

export type ChosenTarget = 'chosenEnemyUnit' | 'chosenFriendlyUnit' | 'chosenAnyUnit' | 'chosenEnemyChar' | 'chosenAnyChar';

export type EffectOpKind =
  | 'damage'
  | 'heal'
  | 'buff'
  | 'draw'
  | 'summon'
  | 'armor' // armor to friendly Base
  | 'grantKeyword'
  | 'destroy'
  | 'recall'
  | 'rampAttunement'
  | 'tempAttunement';

export interface EffectOp {
  op: EffectOpKind;
  target?: TargetKind;
  amount?: number;
  might?: number;
  resolve?: number;
  keyword?: Keyword;
  token?: string;
  count?: number;
}

export type AbilityTrigger = 'arrival' | 'echo' | 'event';

export interface Ability {
  trigger: AbilityTrigger;
  ops: EffectOp[];
}

export interface SurgeDef {
  cost: number;
  text: string;
  ops?: EffectOp[];
  might?: number;
  resolve?: number;
  keywords?: Keyword[];
}

export interface GearDef {
  might?: number;
  resolve?: number;
  keywords?: Keyword[];
}

export interface CardDef {
  id: string;
  name: string;
  aspect: Aspect;
  type: CardType;
  cost: number;
  rarity: Rarity;
  text: string;
  flavor?: string;
  might?: number;
  resolve?: number;
  keywords?: Keyword[];
  gear?: GearDef;
  abilities?: Ability[];
  surge?: SurgeDef;
  target?: ChosenTarget;
  token?: boolean;
}

/** A once-per-turn ability that belongs to a deployed Character. */
export interface LeaderAbility {
  name: string;
  cost: number;
  text: string;
  ops: EffectOp[];
  target?: ChosenTarget;
}

/**
 * A Leader == a playable Character class. Defines a deck's identity. The full
 * lore-driven class list will be authored later; the engine just needs these.
 */
export interface LeaderDef {
  id: string;
  name: string;
  className: string;
  title: string;
  aspects: Aspect[];
  flavor: string;
  might: number; // character's Power
  hp: number; // character's HP (its own, separate from the Base)
  baseHp: number; // this deck's Base (life total)
  keywords?: Keyword[];
  ability: LeaderAbility;
}

// ---------------------------------------------------------------------------
// Runtime instances
// ---------------------------------------------------------------------------

export interface UnitInst {
  uid: number;
  defId: string;
  owner: PlayerId;
  isCharacter: boolean; // the player's Character lives in `board` with this flag
  might: number;
  resolve: number;
  maxResolve: number;
  keywords: Keyword[];
  ward: boolean;
  ready: boolean;
  enteredOn: number;
  gear: string[];
}

export interface BaseState {
  hp: number;
  maxHp: number;
  armor: number;
}

export interface CardInst {
  uid: number;
  defId: string;
}

export interface PlayerState {
  id: PlayerId;
  team: TeamId;
  name: string;
  leaderId: string;
  base: BaseState;
  board: UnitInst[]; // constructs/allies + the Character (isCharacter)
  characterDowned: boolean; // true while the Character is defeated (redeploys next turn)
  classAbilityUsed: boolean;
  deck: string[];
  hand: CardInst[];
  discard: string[];
  attunement: number;
  maxAttunement: number;
  fatigue: number;
}

export type Phase = 'main' | 'targeting' | 'gameover';

export interface CharRef {
  kind: 'unit' | 'base';
  player: PlayerId;
  uid?: number; // for units (incl. character)
}

export type PendingAction =
  | { type: 'play'; handUid: number; surge: boolean }
  | { type: 'gear'; handUid: number }
  | { type: 'classAbility' }
  | { type: 'attack'; attackerUid: number };

export interface Pending {
  action: PendingAction;
  prompt: string;
  validTargets: CharRef[];
}

export interface LogEntry {
  turn: number;
  player: PlayerId | null;
  text: string;
  kind: 'info' | 'play' | 'attack' | 'damage' | 'death' | 'turn' | 'win';
}

export interface GameState {
  players: PlayerState[];
  active: PlayerId;
  turn: number;
  phase: Phase;
  pending: Pending | null;
  log: LogEntry[];
  winner: PlayerId | null; // the surviving player (1v1); team logic generalizes later
  nextUid: number;
}
