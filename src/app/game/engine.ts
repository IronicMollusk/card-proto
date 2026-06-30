import { Injectable, computed, signal } from '@angular/core';
import {
  BaseState,
  CardDef,
  CharRef,
  EffectOp,
  GameState,
  Keyword,
  LeaderDef,
  LogEntry,
  PlayerId,
  PlayerState,
  TargetKind,
  UnitInst,
} from './models';
import { LEADER_DB, def } from './content';
import { DECKS, deckCards } from './decks';

const BOARD_LIMIT = 7; // constructs/allies, not counting the Character
const HAND_LIMIT = 10;
const MAX_ATTUNEMENT = 10;

export function refKey(r: CharRef): string {
  return `${r.kind}:${r.player}:${r.uid ?? 'b'}`;
}

@Injectable({ providedIn: 'root' })
export class GameEngine {
  private readonly _state = signal<GameState>(this.createGame());
  readonly state = this._state.asReadonly();

  readonly active = computed(() => this._state().players[this._state().active]);
  readonly opponent = computed(() => this._state().players[this.enemyOf(this._state(), this._state().active)]);
  readonly pending = computed(() => this._state().pending);
  readonly winner = computed(() => this._state().winner);
  readonly log = computed(() => this._state().log);

  readonly targetable = computed(() => {
    const p = this._state().pending;
    const set = new Set<string>();
    if (p) for (const t of p.validTargets) set.add(refKey(t));
    return set;
  });

  // =========================================================================
  // Setup
  // =========================================================================
  newGame(): void {
    this._state.set(this.createGame());
  }

  private createGame(): GameState {
    const s: GameState = {
      players: [],
      active: 0,
      turn: 0,
      phase: 'main',
      pending: null,
      log: [],
      winner: null,
      nextUid: 1,
    };

    const mkPlayer = (id: PlayerId, deckIndex: number): PlayerState => {
      const deck = DECKS[deckIndex];
      const leader = LEADER_DB[deck.leaderId];
      const base: BaseState = { hp: leader.baseHp, maxHp: leader.baseHp, armor: 0 };
      return {
        id,
        team: id, // 1v1: each player is their own team
        name: deck.name,
        leaderId: leader.id,
        base,
        board: [],
        characterDowned: false,
        classAbilityUsed: false,
        deck: this.shuffle(deckCards(deck)),
        hand: [],
        discard: [],
        attunement: 0,
        maxAttunement: 0,
        fatigue: 0,
      };
    };

    s.players = [mkPlayer(0, 0), mkPlayer(1, 1)];
    // deploy each Character onto the board
    for (const p of s.players) p.board.push(this.makeCharacter(s, LEADER_DB[p.leaderId], p.id));

    this.drawN(s, 0, 3);
    this.drawN(s, 1, 4); // going-second card
    this.pushLog(s, null, 'turn', 'Two Wayfarers meet in conflict on the Inward Sea.');
    this.beginTurn(s, 0);
    return s;
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  private makeCharacter(s: GameState, leader: LeaderDef, owner: PlayerId): UnitInst {
    const kw: Keyword[] = [...(leader.keywords ?? [])];
    return {
      uid: s.nextUid++,
      defId: leader.id,
      owner,
      isCharacter: true,
      might: leader.might,
      resolve: leader.hp,
      maxResolve: leader.hp,
      keywords: kw,
      ward: kw.includes('ward'),
      ready: true,
      enteredOn: s.turn,
      gear: [],
    };
  }

  // =========================================================================
  // Turn flow
  // =========================================================================
  private beginTurn(s: GameState, pid: PlayerId): void {
    s.active = pid;
    s.turn += 1;
    const p = s.players[pid];

    // redeploy a downed Character (it lost its gear and a turn of presence)
    if (p.characterDowned) {
      p.board.push(this.makeCharacter(s, LEADER_DB[p.leaderId], pid));
      p.characterDowned = false;
      this.pushLog(s, pid, 'info', `${LEADER_DB[p.leaderId].name} returns to the fight.`);
    }

    p.maxAttunement = Math.min(MAX_ATTUNEMENT, p.maxAttunement + 1);
    p.attunement = p.maxAttunement;
    p.classAbilityUsed = false;
    for (const u of p.board) u.ready = true;
    this.pushLog(s, pid, 'turn', `${p.name} begins turn ${Math.ceil(s.turn / 2)} (Attunement ${p.attunement}/${p.maxAttunement}).`);
    this.drawN(s, pid, 1);
  }

  endTurn(): void {
    const s = this.clone();
    if (s.phase !== 'main') return;
    s.pending = null;
    this.beginTurn(s, this.enemyOf(s, s.active));
    this.checkWin(s);
    this._state.set(s);
  }

  private drawN(s: GameState, pid: PlayerId, n: number): void {
    const p = s.players[pid];
    for (let i = 0; i < n; i++) {
      if (p.deck.length === 0) {
        p.fatigue += 1;
        this.damageBase(p.base, p.fatigue);
        this.pushLog(s, pid, 'damage', `${p.name} is exhausted and their Base takes ${p.fatigue} fatigue damage.`);
        continue;
      }
      const id = p.deck.shift()!;
      if (p.hand.length >= HAND_LIMIT) {
        p.discard.push(id);
        this.pushLog(s, pid, 'info', `${p.name}'s hand is full — ${def(id).name} is lost.`);
      } else {
        p.hand.push({ uid: s.nextUid++, defId: id });
      }
    }
  }

  // =========================================================================
  // Threat / aggro — data + helpers for the future AI. Not enforced in 1v1
  // pass-and-play (humans target freely), but tracked and displayed.
  // =========================================================================
  threatOf(u: UnitInst): number {
    let t = u.might;
    if (u.keywords.includes('taunt')) t += 5;
    if (u.keywords.includes('guard')) t += 3;
    if (u.isCharacter) t += 2;
    return t;
  }

  /** The target an AI attacker would be FORCED onto (highest threat, guards first). */
  forcedTarget(s: GameState, attackerPid: PlayerId): CharRef {
    const foe = this.enemyOf(s, attackerPid);
    const board = s.players[foe].board;
    const guards = board.filter((u) => u.keywords.includes('guard'));
    const pool = guards.length ? guards : board;
    if (pool.length === 0) return { kind: 'base', player: foe };
    let best = pool[0];
    for (const u of pool) if (this.threatOf(u) > this.threatOf(best)) best = u;
    return { kind: 'unit', player: foe, uid: best.uid };
  }

  // =========================================================================
  // Queries used by the UI
  // =========================================================================
  canPlay(handUid: number): boolean {
    const s = this._state();
    if (s.phase !== 'main' || s.winner !== null) return false;
    const p = s.players[s.active];
    const card = this.findHand(p, handUid);
    if (!card) return false;
    return this.isPlayable(s, p, def(card.defId), false);
  }

  canSurge(handUid: number): boolean {
    const s = this._state();
    if (s.phase !== 'main') return false;
    const p = s.players[s.active];
    const card = this.findHand(p, handUid);
    if (!card) return false;
    const d = def(card.defId);
    return !!d.surge && this.isPlayable(s, p, d, true);
  }

  canUseAbility(): boolean {
    const s = this._state();
    if (s.phase !== 'main' || s.winner !== null) return false;
    const p = s.players[s.active];
    if (p.characterDowned || p.classAbilityUsed) return false;
    const ab = LEADER_DB[p.leaderId].ability;
    if (p.attunement < ab.cost) return false;
    if (ab.target && this.validTargets(s, s.active, ab.target).length === 0) return false;
    return true;
  }

  canAttack(attackerUid: number): boolean {
    const s = this._state();
    if (s.phase !== 'main' || s.winner !== null) return false;
    const p = s.players[s.active];
    const u = p.board.find((x) => x.uid === attackerUid);
    if (!u) return false;
    return u.ready && u.might > 0;
  }

  private isPlayable(s: GameState, p: PlayerState, d: CardDef, surge: boolean): boolean {
    const cost = d.cost + (surge && d.surge ? d.surge.cost : 0);
    if (p.attunement < cost) return false;
    // board limit counts constructs only (not the Character)
    if (d.type === 'companion' && p.board.filter((u) => !u.isCharacter).length >= BOARD_LIMIT) return false;
    if ((d.type === 'event' || d.type === 'gear') && d.target) {
      if (this.validTargets(s, p.id, d.target).length === 0) return false;
    }
    return true;
  }

  // =========================================================================
  // Playing cards
  // =========================================================================
  playCard(handUid: number, surge = false): void {
    const s = this.clone();
    const p = s.players[s.active];
    const card = this.findHand(p, handUid);
    if (!card) return;
    const d = def(card.defId);
    if (!this.isPlayable(s, p, d, surge)) return;

    const chosen = d.target;
    const needsTarget = chosen && this.validTargets(s, s.active, chosen).length > 0;
    if (needsTarget) {
      s.pending = {
        action: d.type === 'gear' ? { type: 'gear', handUid } : { type: 'play', handUid, surge },
        prompt: `Choose a target for ${d.name}.`,
        validTargets: this.validTargets(s, s.active, chosen!),
      };
      s.phase = 'targeting';
      this._state.set(s);
      return;
    }
    this.resolvePlay(s, handUid, surge, null);
    this.checkWin(s);
    this._state.set(s);
  }

  useClassAbility(): void {
    const s = this.clone();
    const p = s.players[s.active];
    if (p.characterDowned || p.classAbilityUsed) return;
    const ab = LEADER_DB[p.leaderId].ability;
    if (p.attunement < ab.cost) return;
    if (ab.target && this.validTargets(s, s.active, ab.target).length > 0) {
      s.pending = {
        action: { type: 'classAbility' },
        prompt: `${ab.name}: choose a target.`,
        validTargets: this.validTargets(s, s.active, ab.target),
      };
      s.phase = 'targeting';
      this._state.set(s);
      return;
    }
    p.attunement -= ab.cost;
    p.classAbilityUsed = true;
    this.pushLog(s, s.active, 'play', `${LEADER_DB[p.leaderId].name} uses ${ab.name}.`);
    this.runOps(s, ab.ops, s.active, null, undefined);
    this.cleanup(s);
    this.checkWin(s);
    this._state.set(s);
  }

  declareAttack(attackerUid: number): void {
    const s = this.clone();
    if (!this.canAttack(attackerUid)) return;
    const targets = this.attackTargets(s, s.active);
    if (targets.length === 0) return;
    const u = s.players[s.active].board.find((x) => x.uid === attackerUid)!;
    s.pending = {
      action: { type: 'attack', attackerUid },
      prompt: `Choose what ${def(u.defId).name} attacks.`,
      validTargets: targets,
    };
    s.phase = 'targeting';
    this._state.set(s);
  }

  provideTarget(ref: CharRef): void {
    const s = this.clone();
    const pending = s.pending;
    if (!pending) return;
    if (!pending.validTargets.some((t) => refKey(t) === refKey(ref))) return;
    s.pending = null;
    s.phase = 'main';

    switch (pending.action.type) {
      case 'play':
      case 'gear':
        this.resolvePlay(s, pending.action.handUid, 'surge' in pending.action ? pending.action.surge : false, ref);
        break;
      case 'classAbility': {
        const p = s.players[s.active];
        const ab = LEADER_DB[p.leaderId].ability;
        p.attunement -= ab.cost;
        p.classAbilityUsed = true;
        this.pushLog(s, s.active, 'play', `${LEADER_DB[p.leaderId].name} uses ${ab.name}.`);
        this.runOps(s, ab.ops, s.active, ref, undefined);
        this.cleanup(s);
        break;
      }
      case 'attack':
        this.resolveCombat(s, pending.action.attackerUid, ref);
        break;
    }
    this.checkWin(s);
    this._state.set(s);
  }

  cancelPending(): void {
    const s = this.clone();
    s.pending = null;
    s.phase = 'main';
    this._state.set(s);
  }

  private resolvePlay(s: GameState, handUid: number, surge: boolean, chosen: CharRef | null): void {
    const p = s.players[s.active];
    const card = this.findHand(p, handUid);
    if (!card) return;
    const d = def(card.defId);
    const cost = d.cost + (surge && d.surge ? d.surge.cost : 0);
    p.attunement -= cost;
    p.hand = p.hand.filter((c) => c.uid !== handUid);
    this.pushLog(s, s.active, 'play', `${p.name} plays ${d.name}${surge ? ' (Surge!)' : ''}.`);

    if (d.type === 'companion') {
      const unit = this.makeUnit(s, d, s.active, surge);
      p.board.push(unit);
      for (const ab of d.abilities?.filter((a) => a.trigger === 'arrival') ?? []) this.runOps(s, ab.ops, s.active, chosen, unit.uid);
      if (surge && d.surge?.ops) this.runOps(s, d.surge.ops, s.active, chosen, unit.uid);
    } else if (d.type === 'gear') {
      if (chosen && chosen.kind === 'unit') {
        const u = this.unitByUid(s, chosen.uid!);
        if (u && u.owner === s.active) this.applyGear(u, d);
      }
    } else {
      for (const ab of d.abilities?.filter((a) => a.trigger === 'event') ?? []) this.runOps(s, ab.ops, s.active, chosen, undefined);
      if (surge && d.surge?.ops) this.runOps(s, d.surge.ops, s.active, chosen, undefined);
      p.discard.push(d.id);
    }
    this.cleanup(s);
  }

  private makeUnit(s: GameState, d: CardDef, owner: PlayerId, surge: boolean): UnitInst {
    const kw: Keyword[] = [...(d.keywords ?? [])];
    let might = d.might ?? 0;
    let resolve = d.resolve ?? 1;
    if (surge && d.surge) {
      might += d.surge.might ?? 0;
      resolve += d.surge.resolve ?? 0;
      for (const k of d.surge.keywords ?? []) if (!kw.includes(k)) kw.push(k);
    }
    return {
      uid: s.nextUid++,
      defId: d.id,
      owner,
      isCharacter: false,
      might,
      resolve,
      maxResolve: resolve,
      keywords: kw,
      ward: kw.includes('ward'),
      ready: kw.includes('swift'),
      enteredOn: s.turn,
      gear: [],
    };
  }

  private applyGear(u: UnitInst, gearCard: CardDef): void {
    const g = gearCard.gear!;
    u.might += g.might ?? 0;
    u.resolve += g.resolve ?? 0;
    u.maxResolve += g.resolve ?? 0;
    for (const k of g.keywords ?? []) {
      if (!u.keywords.includes(k)) u.keywords.push(k);
      if (k === 'ward') u.ward = true;
    }
    u.gear.push(gearCard.id);
  }

  // =========================================================================
  // Effect resolution
  // =========================================================================
  private runOps(s: GameState, ops: EffectOp[], controller: PlayerId, chosen: CharRef | null, sourceUid: number | undefined): void {
    for (const op of ops) this.runOp(s, op, controller, chosen, sourceUid);
  }

  private runOp(s: GameState, op: EffectOp, controller: PlayerId, chosen: CharRef | null, sourceUid: number | undefined): void {
    const targets = this.resolveTargets(s, op.target ?? 'none', controller, chosen, sourceUid);
    const ctrl = s.players[controller];
    switch (op.op) {
      case 'damage':
        for (const r of targets) this.dealDamageTo(s, r, op.amount ?? 0);
        break;
      case 'heal':
        for (const r of targets) this.healTarget(s, r, op.amount ?? 0);
        break;
      case 'buff':
        for (const r of targets) {
          const u = r.kind === 'unit' ? this.unitByUid(s, r.uid!) : undefined;
          if (u) {
            u.might += op.might ?? 0;
            u.resolve += op.resolve ?? 0;
            u.maxResolve += op.resolve ?? 0;
          }
        }
        break;
      case 'grantKeyword':
        for (const r of targets) {
          const u = r.kind === 'unit' ? this.unitByUid(s, r.uid!) : undefined;
          if (u && op.keyword && !u.keywords.includes(op.keyword)) {
            u.keywords.push(op.keyword);
            if (op.keyword === 'ward') u.ward = true;
          }
        }
        break;
      case 'recall':
        for (const r of targets) if (r.kind === 'unit') this.recallUnit(s, r.uid!);
        break;
      case 'destroy':
        for (const r of targets) {
          const u = r.kind === 'unit' ? this.unitByUid(s, r.uid!) : undefined;
          if (u && !u.isCharacter) u.resolve = 0;
        }
        break;
      case 'draw':
        this.drawN(s, controller, op.amount ?? 1);
        break;
      case 'summon':
        if (op.token) {
          const tdef = def(op.token);
          for (let i = 0; i < (op.count ?? 1); i++) {
            if (ctrl.board.filter((u) => !u.isCharacter).length >= BOARD_LIMIT) break;
            ctrl.board.push(this.makeUnit(s, tdef, controller, false));
          }
        }
        break;
      case 'armor':
        ctrl.base.armor += op.amount ?? 0;
        break;
      case 'rampAttunement':
        ctrl.maxAttunement = Math.min(MAX_ATTUNEMENT, ctrl.maxAttunement + (op.count ?? 1));
        break;
      case 'tempAttunement':
        ctrl.attunement += op.amount ?? 0;
        break;
    }
  }

  private resolveTargets(s: GameState, kind: TargetKind, controller: PlayerId, chosen: CharRef | null, sourceUid: number | undefined): CharRef[] {
    const me = controller;
    const foe = this.enemyOf(s, controller);
    const units = (pid: PlayerId, exclude?: number): CharRef[] =>
      s.players[pid].board.filter((u) => u.uid !== exclude).map((u) => ({ kind: 'unit', player: pid, uid: u.uid }));
    switch (kind) {
      case 'none':
        return [];
      case 'self':
        return sourceUid != null ? [{ kind: 'unit', player: me, uid: sourceUid }] : [];
      case 'friendlyBase':
        return [{ kind: 'base', player: me }];
      case 'enemyBase':
        return [{ kind: 'base', player: foe }];
      case 'friendlyUnits':
        return units(me, sourceUid);
      case 'enemyUnits':
        return units(foe);
      case 'allUnits':
        return [...units(me), ...units(foe)];
      case 'randomEnemyUnit': {
        const arr = s.players[foe].board;
        if (arr.length === 0) return [];
        return [{ kind: 'unit', player: foe, uid: arr[Math.floor(Math.random() * arr.length)].uid }];
      }
      default:
        return chosen ? [chosen] : [];
    }
  }

  private validTargets(s: GameState, controller: PlayerId, kind: TargetKind): CharRef[] {
    const me = controller;
    const foe = this.enemyOf(s, controller);
    const units = (pid: PlayerId): CharRef[] => s.players[pid].board.map((u) => ({ kind: 'unit', player: pid, uid: u.uid }));
    const base = (pid: PlayerId): CharRef => ({ kind: 'base', player: pid });
    switch (kind) {
      case 'chosenEnemyUnit':
        return units(foe);
      case 'chosenFriendlyUnit':
        return units(me);
      case 'chosenAnyUnit':
        return [...units(me), ...units(foe)];
      case 'chosenEnemyChar':
        return [...units(foe), base(foe)];
      case 'chosenAnyChar':
        return [...units(me), ...units(foe), base(me), base(foe)];
      default:
        return [];
    }
  }

  /** What an attacker may strike: enemy Guards first, else any enemy combatant + Base. */
  private attackTargets(s: GameState, attacker: PlayerId): CharRef[] {
    const foe = this.enemyOf(s, attacker);
    const board = s.players[foe].board;
    const guards = board.filter((u) => u.keywords.includes('guard'));
    if (guards.length > 0) return guards.map((u) => ({ kind: 'unit', player: foe, uid: u.uid }));
    return [...board.map((u) => ({ kind: 'unit' as const, player: foe, uid: u.uid })), { kind: 'base' as const, player: foe }];
  }

  // =========================================================================
  // Combat
  // =========================================================================
  private resolveCombat(s: GameState, attackerUid: number, target: CharRef): void {
    const me = s.active;
    const attacker = s.players[me].board.find((u) => u.uid === attackerUid);
    if (!attacker || !attacker.ready) return;
    attacker.ready = false;

    if (target.kind === 'base') {
      const dealt = this.dealDamageTo(s, target, attacker.might);
      this.pushLog(s, me, 'attack', `${def(attacker.defId).name} strikes the enemy Base for ${dealt}.`);
      if (attacker.keywords.includes('siphon') && dealt > 0) this.healTarget(s, { kind: 'base', player: me }, dealt);
      this.cleanup(s);
      return;
    }

    const defender = this.unitByUid(s, target.uid!);
    if (!defender) return;
    const atkMight = attacker.might;
    const defResolveBefore = defender.resolve;
    const defWarded = defender.ward;

    const dealtToDef = this.dealDamageTo(s, target, atkMight);
    const dealtToAtk = this.dealDamageTo(s, { kind: 'unit', player: attacker.owner, uid: attacker.uid }, defender.might);

    this.pushLog(s, me, 'attack', `${def(attacker.defId).name} clashes with ${def(defender.defId).name}.`);

    if (attacker.keywords.includes('siphon') && dealtToDef > 0) this.healTarget(s, { kind: 'base', player: me }, dealtToDef);
    if (defender.keywords.includes('siphon') && dealtToAtk > 0) this.healTarget(s, { kind: 'base', player: defender.owner }, dealtToAtk);

    if (attacker.keywords.includes('pierce') && !defWarded && atkMight > defResolveBefore) {
      const spill = this.dealDamageTo(s, { kind: 'base', player: defender.owner }, atkMight - defResolveBefore);
      if (spill > 0) this.pushLog(s, me, 'damage', `Pierce! ${spill} damage spills onto the enemy Base.`);
    }
    this.cleanup(s);
  }

  // =========================================================================
  // Damage / heal / death
  // =========================================================================
  private dealDamageTo(s: GameState, ref: CharRef, amount: number): number {
    if (amount <= 0) return 0;
    if (ref.kind === 'base') return this.damageBase(s.players[ref.player].base, amount);
    const u = this.unitByUid(s, ref.uid!);
    if (!u) return 0;
    if (u.ward) {
      u.ward = false;
      this.pushLog(s, null, 'info', `${def(u.defId).name}'s Ward absorbs the blow.`);
      return 0;
    }
    u.resolve -= amount;
    return amount;
  }

  private damageBase(base: BaseState, amount: number): number {
    let remaining = amount;
    if (base.armor > 0) {
      const absorbed = Math.min(base.armor, remaining);
      base.armor -= absorbed;
      remaining -= absorbed;
    }
    base.hp -= remaining;
    return amount;
  }

  private healTarget(s: GameState, ref: CharRef, amount: number): void {
    if (amount <= 0) return;
    if (ref.kind === 'base') {
      const b = s.players[ref.player].base;
      b.hp = Math.min(b.maxHp, b.hp + amount);
    } else {
      const u = this.unitByUid(s, ref.uid!);
      if (u) u.resolve = Math.min(u.maxResolve, u.resolve + amount);
    }
  }

  private recallUnit(s: GameState, uid: number): void {
    for (const p of s.players) {
      const idx = p.board.findIndex((u) => u.uid === uid);
      if (idx >= 0) {
        const u = p.board[idx];
        if (u.isCharacter) return; // Characters cannot be recalled
        p.board.splice(idx, 1);
        const d = def(u.defId);
        if (!d.token) {
          if (p.hand.length < HAND_LIMIT) p.hand.push({ uid: s.nextUid++, defId: u.defId });
        } else {
          this.pushLog(s, null, 'info', `${d.name} fades back through the gate.`);
        }
        return;
      }
    }
  }

  /** Remove dead combatants. Characters become "downed" (redeploy next turn). */
  private cleanup(s: GameState): void {
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of s.players) {
        for (const u of [...p.board]) {
          if (u.resolve <= 0) {
            p.board = p.board.filter((x) => x.uid !== u.uid);
            const d = def(u.defId);
            changed = true;
            if (u.isCharacter) {
              p.characterDowned = true;
              this.pushLog(s, null, 'death', `${d.name} is struck down! (Returns next turn.)`);
              continue; // Characters leave no Echo and are not discarded
            }
            this.pushLog(s, null, 'death', `${d.name} is destroyed.`);
            if (!d.token) p.discard.push(u.defId);
            for (const ab of d.abilities?.filter((a) => a.trigger === 'echo') ?? []) this.runOps(s, ab.ops, p.id, null, undefined);
          }
        }
      }
    }
  }

  private checkWin(s: GameState): void {
    if (s.winner !== null) return;
    const dead0 = s.players[0].base.hp <= 0;
    const dead1 = s.players[1].base.hp <= 0;
    if (dead0 || dead1) {
      s.winner = dead0 && !dead1 ? 1 : dead1 && !dead0 ? 0 : this.enemyOf(s, s.active);
      s.phase = 'gameover';
      this.pushLog(s, null, 'win', `${s.players[s.winner].name} is victorious!`);
    }
  }

  // =========================================================================
  // helpers
  // =========================================================================
  /** First opposing player (different team). Generalizes to coop later. */
  private enemyOf(s: GameState, pid: PlayerId): PlayerId {
    const me = s.players[pid];
    const foe = s.players.find((p) => p.team !== me.team);
    return foe ? foe.id : pid;
  }
  private clone(): GameState {
    return structuredClone(this._state());
  }
  private findHand(p: PlayerState, uid: number) {
    return p.hand.find((c) => c.uid === uid) ?? null;
  }
  private unitByUid(s: GameState, uid: number): UnitInst | undefined {
    for (const p of s.players) {
      const u = p.board.find((x) => x.uid === uid);
      if (u) return u;
    }
    return undefined;
  }
  private pushLog(s: GameState, player: PlayerId | null, kind: LogEntry['kind'], text: string): void {
    s.log.push({ turn: s.turn, player, kind, text });
    if (s.log.length > 60) s.log.shift();
  }
}
