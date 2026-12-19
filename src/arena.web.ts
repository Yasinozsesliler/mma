// Web: Online Arena yok (Firebase yerel modülü yalnızca mobilde). Arayüz "yalnızca mobil uygulamada" der.
import type { DreamFighter } from './engine/dreamFight';
export * from './arenaCore';

export type ArenaPlayer = { uid: string; f: DreamFighter; puan: number; g: number; m: number; hafta: string; hp: number; vit?: number; k?: boolean; kit?: { sort?: string; eldiven?: string }; ulke?: string; tk?: string; tc?: string };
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

export type KlipKit = { shorts: string; trim: string; glove: string; gloveTrim?: string; desen?: string; desenRenk?: string };
export type Klip = { id: string; u: string; ad: string; rk: string; y: 'KO' | 'TKO'; r: number; s: string; l: string; pl: Record<string, unknown>; ol: Record<string, unknown>; pk: KlipKit; ok: KlipKit; ar: number; pb: number; ob: number; c: number; b: number; x: number; t: number; kl?: boolean };
export type FeedKind = 'yeni' | 'populer' | 'takip' | 'benim';
export const postKlip = async (_k: Omit<Klip, 'id' | 'u' | 'b' | 'x' | 't'>): Promise<string | 'sik' | null> => null;
export const klipFeed = async (_k: FeedKind, _n = 30): Promise<Klip[]> => [];
export const myKlipState = async (_id: string) => ({ begendim: false, tepki: null as number | null });
export const likeKlip = async (_id: string, _on: boolean) => false;
export const reactKlip = async (_id: string, _x: number, _ad: string) => false;
export const klipReactions = async (_id: string): Promise<{ x: number; ad: string; t: number }[]> => [];
export const following = async (): Promise<string[]> => [];
export const followUser = async (_h: string, _on: boolean) => false;
export const followerCount = async (_h: string) => 0;
export const reportKlip = async (_id: string) => undefined;
export const deleteKlip = async (_id: string) => false;

// Online modlar (web'de kapalı)
export const myCountry = (): string | undefined => undefined;
export const activeThisWeek = async (): Promise<number | null> => null;
export const playerByCode = async (_raw: string): Promise<ArenaPlayer | 'yok' | 'kendi' | null> => null;
export type GroupRow = { id: string; ad: string; hp: number; n: number };
export const countryTable = async (): Promise<GroupRow[]> => [];
export const TEAM_MAX = 5;
export type Team = { kod: string; ad: string; u: string };
export const getTeam = async (_kod: string): Promise<Team | null> => null;
export const teamMembers = async (_kod: string): Promise<ArenaPlayer[]> => [];
export const teamTable = async (): Promise<GroupRow[]> => [];
export const createTeam = async (_me: ArenaPlayer, _ad: string): Promise<Team | null> => null;
export const joinTeam = async (_me: ArenaPlayer, _raw: string): Promise<Team | 'yok' | 'dolu' | null> => null;
export const leaveTeam = async (_me: ArenaPlayer) => false;
export const markChampion = async (_me: ArenaPlayer) => false;
export const weekChampions = async (_n?: number): Promise<ArenaPlayer[]> => [];
export const tournamentField = async (_me: ArenaPlayer): Promise<ArenaPlayer[]> => [];
