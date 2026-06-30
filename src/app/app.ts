import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CardComponent } from './ui/card.component';
import { GameEngine, refKey } from './game/engine';
import { def, LEADER_DB } from './game/content';
import { CardDef, CharRef, PlayerState, UnitInst } from './game/models';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly eng = inject(GameEngine);

  readonly s = this.eng.state;
  readonly me = this.eng.active; // active player — sits at the bottom
  readonly foe = this.eng.opponent;
  readonly pending = this.eng.pending;
  readonly winner = this.eng.winner;

  /** Curtain shown between turns so pass-and-play players don't see each other's hand. */
  readonly curtain = signal(false);

  readonly meLeader = computed(() => LEADER_DB[this.me().leaderId]);
  readonly winnerName = computed(() => {
    const w = this.winner();
    return w === null ? '' : this.s().players[w].name;
  });

  def(id: string): CardDef {
    return def(id);
  }
  leaderName(p: PlayerState): string {
    return LEADER_DB[p.leaderId].name;
  }
  threat(u: UnitInst): number {
    return this.eng.threatOf(u);
  }
  character(p: PlayerState): UnitInst | undefined {
    return p.board.find((u) => u.isCharacter);
  }
  constructs(p: PlayerState): UnitInst[] {
    return p.board.filter((u) => !u.isCharacter);
  }

  // ---- targeting helpers ----
  isTargetable(ref: CharRef): boolean {
    return this.eng.targetable().has(refKey(ref));
  }
  unitRef(p: PlayerState, u: UnitInst): CharRef {
    return { kind: 'unit', player: p.id, uid: u.uid };
  }
  baseRef(p: PlayerState): CharRef {
    return { kind: 'base', player: p.id };
  }

  // ---- interactions ----
  onChar(ref: CharRef): void {
    if (this.pending()) {
      if (this.isTargetable(ref)) this.eng.provideTarget(ref);
      return;
    }
    if (ref.kind === 'unit' && ref.player === this.me().id && this.eng.canAttack(ref.uid!)) {
      this.eng.declareAttack(ref.uid!);
    }
  }

  onHand(uid: number): void {
    if (this.pending()) return;
    if (this.eng.canPlay(uid)) this.eng.playCard(uid, false);
  }

  onSurge(uid: number, ev: Event): void {
    ev.stopPropagation();
    if (this.pending()) return;
    if (this.eng.canSurge(uid)) this.eng.playCard(uid, true);
  }

  useAbility(): void {
    if (this.pending()) return;
    this.eng.useClassAbility();
  }

  endTurn(): void {
    if (this.pending() || this.winner() !== null) return;
    this.eng.endTurn();
    this.curtain.set(true);
  }

  cancel(): void {
    this.eng.cancelPending();
  }

  newGame(): void {
    this.eng.newGame();
    this.curtain.set(false);
  }

  pips(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }
}
