import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CardDef, UnitInst } from '../game/models';

@Component({
  selector: 'hr-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="card"
      [class]="'asp-' + def().aspect"
      [class.is-unit]="!!unit()"
      [class.playable]="playable()"
      [class.attackable]="attackable()"
      [class.targetable]="targetable()"
      [class.exhausted]="unit() && !unit()!.ready"
      [class.warded]="unit()?.ward"
      [class.character]="unit()?.isCharacter"
    >
      @if (unit() && threat() !== null) {
        <span class="threat" title="Threat — what a future AI would be drawn to attack">⚔ {{ threat() }}</span>
      }
      <div class="card-top">
        <span class="cost">{{ unit()?.isCharacter ? '★' : def().cost }}</span>
        <span class="name">{{ def().name }}</span>
      </div>

      <div class="art" [attr.data-type]="def().type">
        <span class="glyph">{{ glyph() }}</span>
      </div>

      @if (keywords().length) {
        <div class="kw">
          @for (k of keywords(); track k) {
            <span class="chip" [title]="k">{{ k }}</span>
          }
        </div>
      }

      @if (!unit()) {
        <div class="text">{{ def().text }}</div>
        <div class="type-line">{{ typeLine() }}</div>
      }

      @if (isCompanion()) {
        <div class="stats">
          <span class="might">{{ might() }}</span>
          <span class="resolve" [class.hurt]="hurt()">{{ resolve() }}</span>
        </div>
      }

      @if (showSurge()) {
        <div class="surge">⟁ Surge {{ def().surge!.cost }}</div>
      }
    </div>
  `,
  styleUrl: './card.component.scss',
})
export class CardComponent {
  readonly def = input.required<CardDef>();
  readonly unit = input<UnitInst | undefined>(undefined);
  readonly playable = input(false);
  readonly attackable = input(false);
  readonly targetable = input(false);
  readonly showSurge = input(false);
  readonly threat = input<number | null>(null);

  readonly isCompanion = computed(() => this.def().type === 'companion');
  readonly keywords = computed<string[]>(() => this.unit()?.keywords ?? this.def().keywords ?? []);
  readonly might = computed(() => this.unit()?.might ?? this.def().might ?? 0);
  readonly resolve = computed(() => this.unit()?.resolve ?? this.def().resolve ?? 0);
  readonly hurt = computed(() => {
    const u = this.unit();
    return !!u && u.resolve < u.maxResolve;
  });

  readonly glyph = computed(() => {
    switch (this.def().aspect) {
      case 'tide':
        return '🌊';
      case 'forge':
        return '⚒';
      case 'wild':
        return '🐾';
      case 'gate':
        return '🌀';
      default:
        return '✦';
    }
  });

  readonly typeLine = computed(() => {
    const d = this.def();
    const aspect = d.aspect[0].toUpperCase() + d.aspect.slice(1);
    const type = d.type[0].toUpperCase() + d.type.slice(1);
    return `${aspect} · ${type}`;
  });
}
