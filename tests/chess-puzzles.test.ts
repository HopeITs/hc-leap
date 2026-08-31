import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess, type Square} from 'chess.js';
import {CHESS_PUZZLES_DATA} from '../src/utils/chessPuzzles';
for(const puzzle of CHESS_PUZZLES_DATA) test(`puzzle ${puzzle.id}: legal line and advertised objective`,()=>{
  const game = new Chess(puzzle.fen);
  assert.equal(game.turn(),puzzle.playerColor);
  for(const step of puzzle.solutionMoves) {
    assert.equal(game.turn(),puzzle.playerColor);
    assert(game.move(step));
    if(step.expectedReply) {
      // These mate-in-two examples use a forced reply, not cooperative defense.
      assert.equal(game.moves().length,1);
      assert(game.move(step.expectedReply));
    }
  }
  if(puzzle.category.startsWith('mate_in_')) {
    assert(game.isCheckmate());
    assert.equal(puzzle.solutionMoves.length,puzzle.category==='mate_in_1'?1:2);
  } else if(puzzle.category==='fork') {
    assert(game.isCheck()); assert(game.attackers('a8','w').includes('c7'));
  } else if(puzzle.category==='pin') {
    assert.equal(game.get('c4')?.type,'b');
    const queenMoves=game.moves({square:'d5' as Square,verbose:true});
    assert(queenMoves.every(move=>move.to==='c4'));
  } else if(puzzle.category==='endgame') {
    assert.equal(game.get('e8')?.type,'q'); assert(game.isCheck());
  } else assert.fail('Every puzzle objective needs an explicit assertion.');
});
