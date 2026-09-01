import type { ChessChatMessage, ChessGameInvitation, ChessRoomState, ChessTimeControl } from '../types/chess';
import { apiRequest } from './apiClient';

export interface ServerChessRoom extends ChessRoomState { revision: number; pgn: string }

export async function fetchChessLobby(): Promise<{invitations:ChessGameInvitation[];rooms:ServerChessRoom[]}> {
  return apiRequest('/program/chess');
}
export async function createChessInvitation(targetId:string,timeControl:ChessTimeControl,preferredColor:'white'|'black'|'random'):Promise<ChessGameInvitation>{
  return (await apiRequest<{invitation:ChessGameInvitation}>('/program/chess/invitations',{method:'POST',body:{targetId,timeControl,preferredColor}})).invitation;
}
export async function respondToChessInvitation(id:string,status:'accepted'|'declined'):Promise<ServerChessRoom|undefined>{
  return (await apiRequest<{room?:ServerChessRoom}>(`/program/chess/invitations/${id}`,{method:'PATCH',body:{status}})).room;
}
export async function fetchChessRoom(id:string):Promise<ServerChessRoom>{
  return (await apiRequest<{room:ServerChessRoom}>(`/program/chess/rooms/${id}`)).room;
}
export async function makeChessMove(id:string,move:{from:string;to:string;promotion?:string},revision:number):Promise<ServerChessRoom>{
  return (await apiRequest<{room:ServerChessRoom}>(`/program/chess/rooms/${id}/moves`,{method:'POST',body:{...move,revision}})).room;
}
export async function chessAction(id:string,action:'resign'|'offer_draw'|'accept_draw'):Promise<ServerChessRoom>{
  return (await apiRequest<{room:ServerChessRoom}>(`/program/chess/rooms/${id}/actions`,{method:'POST',body:{action}})).room;
}
export async function sendChessMessage(id:string,message:string,isReaction:boolean){
  return (await apiRequest<{message:ChessChatMessage}>(`/program/chess/rooms/${id}/messages`,{method:'POST',body:{message,isReaction}})).message;
}
