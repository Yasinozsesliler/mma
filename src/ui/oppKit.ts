// Online Arena: rakibin kuşandığı şort ve eldiven maç boyunca kafeste görünsün diye geçici olarak tutulur.
// Arena dışındaki maçlarda null (rakip her zamanki gibi mavi köşede).
import type { Kit } from './rig';

let kit: Kit | null = null;
export const setOppKit = (k: Kit | null) => {
  kit = k;
};
export const oppKit = (): Kit | null => kit;
