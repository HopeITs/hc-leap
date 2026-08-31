import {test} from 'node:test';
import assert from 'node:assert/strict';
import {computePlayerRanks} from '../src/utils/chessLeaderboard';
import type {LeaderProfile} from '../src/types';
import type {ChessMatchResult} from '../src/types/chess';
const profiles = [{id:'a',fullName:'One'},{id:'b',fullName:'Two'}] as LeaderProfile[];
const match = (id:string,date:string,winner:'w'|'b'|'draw'): ChessMatchResult => ({id,date,winner,whitePlayer:{id:'a',name:'One'},blackPlayer:{id:'b',name:'Two'},history:[],movesCount:0,mode:'pass-and-play',resultScore:winner==='draw'?'1/2-1/2':winner==='w'?'1-0':'0-1',endReason:'resignation',reasonText:'Synthetic',timeControl:'none'});
test('new participants have no fabricated results or activity dates',()=>{
  for(const player of computePlayerRanks(profiles,[])) {
    assert.equal(player.totalGames,0); assert.equal(player.wins,0); assert.equal(player.losses,0); assert.equal(player.draws,0);
    assert.equal(player.lastPlayedDate,''); assert.equal(player.rating,1200);
  }
});
test('renaming a participant cannot alter their starting rating',()=>{
  assert.deepEqual(computePlayerRanks(profiles,[]).map(p=>p.rating),computePlayerRanks(profiles.map(p=>({...p,fullName:'Different name'})),[]).map(p=>p.rating));
});
test('local results exclude known samples, count once and compute activity chronologically',()=>{
  const first = match('real-1','2026-08-01T00:00:00Z','w');
  const last = match('real-2','2026-08-03T00:00:00Z','draw');
  const player = computePlayerRanks(profiles,[last,first,first,match('match-seed-1','2026-08-04T00:00:00Z','w')]).find(p=>p.profileId==='a');
  assert(player); assert.equal(player.totalGames,2); assert.equal(player.wins,1); assert.equal(player.draws,1); assert.equal(player.streak,0); assert.equal(player.lastPlayedDate,last.date);
});
