// Sahnelerde tam boy dövüşçü: oyuncu kendi şortuyla (kırmızı köşe), rakip mavi köşede; pozlar rig.tsx'ten.
import { playerKit } from '../cosmetics';
import { lookFor } from '../engine/tale';
import type { GameState, Opponent } from '../engine/types';
import { Standing } from './NewCareer';
import { BLUE_CORNER } from './NewWatch';
import type { PoseName } from './rig';

export function PlayerFigure({ s, h, pose = 'stance', flip }: { s: GameState; h: number; pose?: PoseName; flip?: boolean }) {
  return <Standing look={s.fighter.gorunum ?? lookFor({ id: 'oyuncu', uyruk: s.fighter.uyruk })} kit={playerKit()} h={h} pose={pose} flip={flip} />;
}

export function OppFigure({ o, h, pose = 'stance', flip = true }: { o: Opponent; h: number; pose?: PoseName; flip?: boolean }) {
  return <Standing look={lookFor(o)} kit={BLUE_CORNER} h={h} pose={pose} flip={flip} />;
}
