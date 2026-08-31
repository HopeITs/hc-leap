import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {cloneChess} from '../src/utils/chessHistory';
import {DeferredAction} from '../src/utils/deferredAction';
import {ChessClock} from '../src/utils/chessClock';
test('clock charges elapsed time across throttled ticks and turn changes',()=>{
  const clock=new ChessClock(60,0);
  assert.deepEqual(clock.sample(50000),{white:60,black:60});
  clock.switchTurn('b',50000);
  assert.deepEqual(clock.sample(65750),{white:60,black:44.25});
  clock.switchTurn('w',65750);
  assert.deepEqual(clock.sample(70750),{white:55,black:44.25});
  assert.equal(clock.sample(150000).white,0);
});
test('cloning preserves all moves and threefold repetition',()=>{
  let game = new Chess();
  for(const move of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8']) {game=cloneChess(game);game.move(move);}
  assert.equal(game.history().length,8); assert(game.isThreefoldRepetition());
});
test('final move remains in completed game records',()=>{
  const game = new Chess(); for(const move of ['f3','e5','g4']) game.move(move);
  const final = cloneChess(game); final.move('Qh4#');
  assert.equal(final.history().at(-1),'Qh4#'); assert.equal(final.history().length,4); assert(final.isCheckmate());
});
test('cloning a custom position preserves the fifty-move draw counter',()=>{
  const game = new Chess('7k/8/8/8/8/8/R7/K7 w - - 100 51');
  assert(game.isDrawByFiftyMoves());
  const copy = cloneChess(game);
  assert.equal(copy.fen(),game.fen());
  assert(copy.isDrawByFiftyMoves());
  assert.equal(copy.isStalemate(),false);
});
test('reset cancels old delayed work and only the new game receives callbacks',context=>{
  context.mock.timers.enable({apis:['setTimeout']});
  const pending = new DeferredAction(); const events:string[]=[];
  pending.schedule(()=>events.push('old game'),600); pending.cancel();
  pending.schedule(()=>events.push('new game'),600);
  context.mock.timers.tick(600); assert.deepEqual(events,['new game']);
  pending.schedule(()=>events.push('after unmount'),600); pending.cancel();
  context.mock.timers.tick(600); assert.deepEqual(events,['new game']);
});
