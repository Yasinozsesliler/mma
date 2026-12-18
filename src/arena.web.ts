// Web: Online Arena yok (Firebase yerel modülü yalnızca mobilde). Arayüz "yalnızca mobil uygulamada" der.
import type { DreamFighter } from './engine/dreamFight';
export * from './arenaCore';

export type ArenaPlayer = { uid: string; f: DreamFighter; puan: number; g: number; m: number; hafta: string; hp: number; vit?: number; k?: boolean; kit?: { sort?: string; eldiven?: string } };
export type Defense = { id: string; rakip: string; kazandin: boolean; p: number; uid: string };
export const arenaSupported = () => false;
export const arenaUid = async (): Promise<string | null> => null;
export const arenaFighterKey = () => '';
export const enterArena = async (_f: DreamFighter): Promise<{ me: ArenaPlayer; savunmalar: Defense[] } | null> => null;
export const findOpponents = async (_me: ArenaPlayer, _n = 3): Promise<ArenaPlayer[]> => [];
export const reportFight = async (_me: ArenaPlayer, _opp: ArenaPlayer, _s: 'G' | 'M' | 'B'): Promise<{ me: ArenaPlayer; delta: number } | null> => null;
export const weeklyTop = async (_n = 50): Promise<ArenaPlayer[]> => [];
export const weeklyRank = async (_me: ArenaPlayer): Promise<number | null> => null;
export const getPlayer = async (_uid: string): Promise<ArenaPlayer | null> => null;
export const FEATURE_MS = 24 * 3600 * 1000;
export const featureMe = async (_me: ArenaPlayer): Promise<number | null> => null;
export const INVITE_TICKETS = 10;
export const INVITE_MAX = 20;
export const INVITE_MIN_FIGHTS = 3;
export const inviteUsed = () => false;
export const myInviteCode = async (): Promise<string | null> => null;
export const redeemInvite = async (_k: string): Promise<'ok' | 'yok' | 'kendi' | 'kullandin' | 'hata'> => 'hata';
export const claimInviteRewards = async (): Promise<number> => 0;
export const pendingInvites = async (): Promise<number> => 0;
