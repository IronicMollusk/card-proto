# HOLLOWREACH — Rules (Playtest v0.2)

A duel of Wayfarers in the world inside the Dyson sphere. **You are a Character**
in the fight, channeling the ancient Sphere through gesture-magic — alongside the
constructs, allies, gear and "moves" your deck provides.

> Structure borrows from **Star Wars: Unlimited** (Leader + Base), adapted so your
> **character physically fights**. The engine is built for teams + a threat/aggro
> table so a future **AI opponent** can drop in; for now it's **1v1 pass-and-play**.
> The active player sits at the **bottom**; End Turn raises a privacy curtain.

## Goal
Reduce the enemy **Base** from its starting HP (30) to **0**.

## Your two pieces
- **Base** — your life total (the 🛡 number, left side of each row). Lose it → you lose.
- **Character** — your class hero, a **persistent combatant on the board from turn 1**
  (the gold-bordered card with a ★). It has Might/Resolve, can **attack and be
  attacked**, can be **equipped with gear/weapons**, and has a once-per-turn
  **Class Ability**.
  - If your Character is **defeated**, it is *downed* — **not** a loss. It **redeploys
    at the start of your next turn** at full health (but it loses any attached gear
    and you spent a turn without it). This setback is exactly what the aggro system
    is meant to threaten.

## The turn
1. Gain **+1 maximum Attunement** (blue diamonds, caps at 10) and **refill** it.
2. **Draw a card.**
3. Spend Attunement on cards / attacks / your Class Ability, in any order.
4. **End Turn**, pass the device, tap *I'm ready*.

(Power growth here is automatic per turn — we deliberately kept the simple economy
rather than SWU's card-as-resource system.)

## Card types
- **Companion** — summons a **construct/ally** with Might/Resolve. Summoning rest:
  can't attack the turn it arrives unless it has **Swift**.
- **Gear / Weapon** — attach to a friendly combatant. **Equip it on your Character**
  to make *you* hit harder or tankier.
- **Event ("move")** — a one-shot effect, then discarded.

## Combat
- Click a **ready** combatant (green glow) — a construct *or your Character* — then
  click its target.
- You may attack any enemy combatant **or their Base**… unless a **Guard** is present.
- **Guard** units must be dealt with first (a hard wall). A Guard Character is a great
  Base-protector.
- Combatant vs combatant is a **simultaneous** trade of Might into Resolve.

## Threat / Aggro (built for the AI)
Every combatant has a **Threat** value (the red ⚔ badge): higher Might, **Guard**, and
**Taunt** raise it; your Character carries a little innately. A future AI opponent will
be **forced to attack the highest-Threat target** it legally can. So you can build a
tank that **pulls aggro off your Base** (e.g. *War Cry* grants **Taunt**). In today's
1v1 pass-and-play, Threat is shown but humans still target freely — it goes live with
the AI/coop scenarios.

## Keywords
| Keyword | Effect |
|--------|--------|
| **Guard**  | Must be attacked before other combatants or the Base. (+Threat) |
| **Swift**  | May attack the turn it arrives. |
| **Pierce** | Excess combat damage beyond a blocker's Resolve spills onto the enemy Base. |
| **Ward**   | The first time it would take damage, prevent it (one-time shield). |
| **Siphon** | Combat damage it deals also heals your Base. |
| **Taunt**  | Big Threat boost — pulls AI aggro onto this combatant. |

Triggers in card text: **Arrival** (on entering play), **Echo** (on being destroyed).

## Surge (the signature decision)
Cards marked **⟁ Surge (N)** let you pay **N extra Attunement** for a bigger effect.
Click the card body for the normal version, the **Surge button** for the boosted one.

## Class Ability & Armor
Your Character's purple button is its once-per-turn **Class Ability** (e.g. *Bulwark*
= +3 Base Armor; *Quick Strike* = 1 damage anywhere). It's unusable while your
Character is downed. **Armor** (🛡 on the Base) soaks damage before HP.

## The two starter classes / decks
- **Bulwark Warden — Maren** (Tideforge Bulwark): a **Guard** tank Character (3/20)
  who soaks attacks for her Base; control deck of Guards, Armor, removal, big finishers.
- **Gate Raider — Sef** (Wildgate Raiders): a **Swift** striker (4/16); fast tempo deck
  of cheap Swift attackers, buffs, and *Warp Strike* burn to the Base.

> The full lore-driven class roster comes from your design doc later — adding a class
> is pure data (a `LeaderDef` + a deck list).

---
*Everything (stats, costs, keywords, classes, the whole card set) is plain data in
`src/app/game/content.ts` and `decks.ts`. Balance — Base HP, Character stats, the
going-second card — is edit-and-reload.*
