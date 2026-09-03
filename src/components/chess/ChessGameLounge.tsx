import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import {cloneChess} from '../../utils/chessHistory';
import {DeferredAction} from '../../utils/deferredAction';
import {ChessClock} from '../../utils/chessClock';
import confetti from 'canvas-confetti';
import {
  ChessAIDifficulty,
  ChessChatMessage,
  ChessGameInvitation,
  ChessGameMode,
  ChessMatchResult,
  ChessPieceColor,
  ChessPlayerInfo,
  ChessTimeControl,
} from '../../types/chess';
import { LeaderProfile, UserRole } from '../../types';
import { ChessBoard } from './ChessBoard';
import { ChessPieceSvg } from './ChessPieceSvg';
import { chessAudio } from '../../utils/chessAudio';
import {
  getAIMove,
} from '../../utils/chessEngine';
import {chessAction,createChessInvitation,fetchChessLobby,fetchChessRoom,makeChessMove,respondToChessInvitation,sendChessMessage,type ServerChessRoom} from '../../utils/chessApi';
import { addMatchResult } from '../../utils/chessLeaderboard';
import { ChessChallengesArena } from './ChessChallengesArena';
import { ChessResultsHistory } from './ChessResultsHistory';
import { ChessRanksLeaderboard } from './ChessRanksLeaderboard';
import { LeaderAvatar } from '../GhostAvatar';
import { useLanguage } from '../../context/LanguageContext';

interface ChessGameLoungeProps {
  profiles: LeaderProfile[];
  currentUserId?: string;
  userRole?: UserRole;
  isAdmin?: boolean;
  onClose?: () => void;
}

const QUICK_EMOJIS = ['👏', '🤝', '🔥', '🤔', '☕', '🎯', '👑', '⚡'];

export type LoungeMainTab = 'arena' | 'challenges' | 'results' | 'ranks' | 'ai-practice';

export const ChessGameLounge: React.FC<ChessGameLoungeProps> = ({
  profiles,
  currentUserId = '',
  userRole = 'guest',
  isAdmin = false,
  onClose,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';

  const currentUserProfile = useMemo(() => {
    return (
      profiles.find((p) => p.id === currentUserId) ||
      {
        id: '',
        fullName: 'Local practice guest',
        role: 'guest',
        city: '',
        photo: '',
        gender: 'Male' as const,
      }
    );
  }, [profiles, currentUserId]);

  // View tabs inside lounge
  const [loungeTab, setLoungeTab] = useState<LoungeMainTab>('arena');

  // Game Engine & State
  const [game, setGame] = useState<Chess>(() => new Chess());
  const [gameMode, setGameMode] = useState<ChessGameMode>('ai');
  const [aiDifficulty, setAiDifficulty] = useState<ChessAIDifficulty>('medium');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [soundMuted, setSoundMuted] = useState<boolean>(chessAudio.isMuted());

  // Players
  const [whitePlayer, setWhitePlayer] = useState<ChessPlayerInfo>({
    id: currentUserProfile.id,
    name: currentUserProfile.fullName || 'Leader',
    role: currentUserProfile.role,
    city: currentUserProfile.city,
    photo: currentUserProfile.photo,
    gender: currentUserProfile.gender,
  });

  const [blackPlayer, setBlackPlayer] = useState<ChessPlayerInfo>({
    id: 'ai-bot',
    name: 'LEAP Bot (Medium)',
    role: 'AI Engine',
    city: 'Virtual',
    isAI: true,
    aiDifficulty: 'medium',
  });

  // Game status
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [gameResult, setGameResult] = useState<string | null>(null);
  const [winner, setWinner] = useState<'w' | 'b' | 'draw' | null>(null);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isThinkingAI, setIsThinkingAI] = useState<boolean>(false);

  const pendingAI = useRef(new DeferredAction());
  const gameEnded = useRef(false);
  const clock = useRef(new ChessClock(300,performance.now()));
  useEffect(() => () => pendingAI.current.cancel(), []);

  // Clocks
  const [timeControl, setTimeControl] = useState<ChessTimeControl>('5m');
  const [whiteTime, setWhiteTime] = useState<number>(300);
  const [blackTime, setBlackTime] = useState<number>(300);

  // Invitations & Matchmaking
  const [invitations, setInvitations] = useState<ChessGameInvitation[]>([]);
  const [activeRoomId,setActiveRoomId]=useState('');
  const [roomRevision,setRoomRevision]=useState(0);
  const [drawOfferedBy,setDrawOfferedBy]=useState<ChessPieceColor|null>(null);
  const [networkError,setNetworkError]=useState('');
  const [selectedTargetLeader, setSelectedTargetLeader] = useState<string>(profiles[1]?.id || profiles[0]?.id || '');
  const [inviteTimeControl, setInviteTimeControl] = useState<ChessTimeControl>('5m');
  const [inviteColor, setInviteColor] = useState<'white' | 'black' | 'random'>('random');
  const [inviteSuccessMsg, setInviteSuccessMsg] = useState<string | null>(null);

  // In-Game Chat
  const [chatMessages, setChatMessages] = useState<ChessChatMessage[]>([
    {
      id: 'welcome-1',
      senderId: 'system',
      senderName: 'LEAP Arena',
      text: t('chessGameLounge.welcomeToTheLeapChessArena'),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const hydrateServerRoom=(room:ServerChessRoom)=>{
    const loaded=new Chess();if(room.pgn)loaded.loadPgn(room.pgn);else loaded.load(room.fen);
    setGame(loaded);setGameMode('invite-online');setActiveRoomId(room.roomId);setRoomRevision(room.revision);
    setWhitePlayer(room.whitePlayer);setBlackPlayer(room.blackPlayer);setTimeControl(room.timeControl);
    setOrientation(room.whitePlayer.id===currentUserProfile.id?'w':'b');setIsGameOver(room.isGameOver);
    setWinner(room.winner);setGameResult(room.gameResult);setChatMessages(room.chatMessages??[]);setDrawOfferedBy(room.drawOfferedBy??null);setWhiteTime(room.whiteTimeRemaining);setBlackTime(room.blackTimeRemaining);gameEnded.current=room.isGameOver;
  };

  // Load server invitations and resume the latest online room.
  useEffect(() => {
    if(!currentUserProfile.id)return;
    void fetchChessLobby().then(data=>{setInvitations(data.invitations);const active=data.rooms.find(room=>!room.isGameOver);if(active)hydrateServerRoom(active);}).catch(error=>setNetworkError(error instanceof Error?error.message:'Chess service is unavailable.'));
  }, [currentUserProfile.id]);
  // The server pushes the position over SSE. This previously polled every two seconds,
  // and each poll ran a write plus two selects, so forty concurrent games meant twenty
  // write-transactions per second to observe a board that usually had not changed.
  // EventSource reconnects on its own, so a dropped connection needs no handling here.
  useEffect(()=>{
    if(!activeRoomId||gameMode!=='invite-online')return;
    const source=new EventSource(`/api/program/chess/rooms/${activeRoomId}/stream`);
    source.addEventListener('room',event=>{
      try{hydrateServerRoom(JSON.parse((event as MessageEvent<string>).data).room);}
      catch{setNetworkError('A chess update could not be read.');}
    });
    source.onopen=()=>setNetworkError('');
    source.onerror=()=>{
      // EventSource retries automatically; only a permanently closed stream is an error.
      if(source.readyState===EventSource.CLOSED)setNetworkError('Chess room connection was lost.');
    };
    return()=>source.close();
  },[activeRoomId,gameMode,currentUserProfile.id]);

  // Helper to record match outcome into leaderboard results
  const recordCompletedGame = (
    finalWinner: 'w' | 'b' | 'draw',
    endReason: ChessMatchResult['endReason'],
    reasonDetail: string,
    completedGame: Chess = game
  ) => {
    if(gameEnded.current) return;
    gameEnded.current=true;
    pendingAI.current.cancel();
    setIsThinkingAI(false);
    const resultScore: '1-0' | '0-1' | '1/2-1/2' =
      finalWinner === 'w' ? '1-0' : finalWinner === 'b' ? '0-1' : '1/2-1/2';
    const winnerName =
      finalWinner === 'w' ? whitePlayer.name : finalWinner === 'b' ? blackPlayer.name : undefined;

    const newResult: ChessMatchResult = {
      id: `match-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      whitePlayer,
      blackPlayer,
      winner: finalWinner,
      winnerPlayerName: winnerName,
      resultScore,
      endReason,
      reasonText: reasonDetail,
      timeControl,
      movesCount: completedGame.history().length,
      history: completedGame.history(),
      date: new Date().toISOString(),
      mode: gameMode,
    };

    if(gameMode!=='invite-online')addMatchResult(newResult);
  };

  // Elapsed time, not callback counts: a throttled tab still loses the correct time.
  useEffect(() => {
    if(isGameOver || timeControl === 'none' || gameMode==='invite-online') return;
    const timer=setInterval(()=>{
      if(gameEnded.current) return;
      const remaining=clock.current.sample(performance.now());
      setWhiteTime(Math.ceil(remaining.white)); setBlackTime(Math.ceil(remaining.black));
      if(remaining.white <= 0) handleTimeOut('w');
      else if(remaining.black <= 0) handleTimeOut('b');
    },250);
    return ()=>clearInterval(timer);
  },[game,isGameOver,timeControl,gameMode]);

  // Scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleTimeOut = (lostColor: 'w' | 'b') => {
    setIsGameOver(true);
    const winColor = lostColor === 'w' ? 'b' : 'w';
    setWinner(winColor);
    const desc = t('chessGameLounge.timeOutWincolorwwhiteblackWonOnTime', { winColorwالأبيضالأسود: winColor === 'w' ? 'الأبيض' : 'الأسود', winner: winColor === 'w' ? 'White' : 'Black' });
    setGameResult(desc);
    chessAudio.playVictory();
    recordCompletedGame(winColor, 'timeout', desc);
  };

  // Check Game State helper
  const checkGameState = (newGame: Chess) => {
    if (newGame.isGameOver()) {
      setIsGameOver(true);
      if (newGame.isCheckmate()) {
        const winningColor = newGame.turn() === 'w' ? 'b' : 'w';
        setWinner(winningColor);
        const desc = t('chessGameLounge.checkmateWinningcolorwwhiteblackWon', { winningColorwالأبيضالأسود: winningColor === 'w' ? 'الأبيض' : 'الأسود', winner: winningColor === 'w' ? 'White' : 'Black' });
        setGameResult(desc);
        chessAudio.playVictory();
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        recordCompletedGame(winningColor, 'checkmate', desc, newGame);
      } else if (newGame.isDraw()) {
        setWinner('draw');
        let drawReason: ChessMatchResult['endReason'] = 'fifty_move_rule';
        let desc = t('chessGameLounge.draw');

        if (newGame.isStalemate()) {
          drawReason = 'stalemate';
          desc = t('chessGameLounge.drawByStalemate');
        } else if (newGame.isThreefoldRepetition()) {
          drawReason = 'threefold_repetition';
          desc = t('chessGameLounge.drawByThreefoldRepetition');
        } else if (newGame.isInsufficientMaterial()) {
          drawReason = 'insufficient_material';
          desc = t('chessGameLounge.drawByInsufficientMaterial');
        } else if (newGame.isDrawByFiftyMoves()) {
          desc = t('chessGameLounge.drawByTheFiftyMoveRule');
        }
        setGameResult(desc);
        recordCompletedGame('draw', drawReason, desc, newGame);
      }
    } else if (newGame.inCheck()) {
      chessAudio.playCheck();
    }
  };

  // Handle Player Move
  const handleMove = ({
    from,
    to,
    promotion,
  }: {
    from: Square;
    to: Square;
    promotion?: string;
  }): boolean => {
    if (isGameOver || gameEnded.current || isThinkingAI) return false;
    if(gameMode==='invite-online'){
      const actorColor=whitePlayer.id===currentUserProfile.id?'w':blackPlayer.id===currentUserProfile.id?'b':null;
      if(!activeRoomId||actorColor!==game.turn())return false;
    }
    if(timeControl !== 'none' && gameMode!=='invite-online') {
      const remaining=clock.current.sample(performance.now());
      if(remaining.white<=0 || remaining.black<=0) {handleTimeOut(remaining.white<=0?'w':'b');return false;}
    }

    try {
      const newGame = cloneChess(game);
      const move = newGame.move({
        from,
        to,
        promotion: promotion || 'q',
      });

      if (!move) return false;

      // Play move sound
      if (move.captured) {
        chessAudio.playCapture();
      } else {
        chessAudio.playMove();
      }

      clock.current.switchTurn(newGame.turn(),performance.now());
      setGame(newGame);
      setLastMove({ from, to });
      checkGameState(newGame);

      if(gameMode==='invite-online'){
        void makeChessMove(activeRoomId,{from,to,promotion},roomRevision).then(room=>{setNetworkError('');hydrateServerRoom(room);}).catch(error=>{
          setNetworkError(error instanceof Error?error.message:'The server rejected that move.');
          void fetchChessRoom(activeRoomId).then(hydrateServerRoom);
        });
        return true;
      }

      // Trigger AI Move if playing vs AI and game is still ongoing
      if (gameMode === 'ai' && !newGame.isGameOver() && newGame.turn() === 'b') {
        triggerAIMove(newGame);
      }

      return true;
    } catch (e) {
      return false;
    }
  };

  // AI Move calculation
  const triggerAIMove = (currentGame: Chess) => {
    setIsThinkingAI(true);
    const thinkingDelay = Math.random() * 400 + 400; // Natural delay

    pendingAI.current.schedule(() => {
      if(gameEnded.current) return;
      if(timeControl !== 'none' && clock.current.sample(performance.now()).black<=0) {handleTimeOut('b');return;}
      try {
        const aiMove = getAIMove(currentGame, aiDifficulty);
        if (aiMove) {
          const updatedGame = cloneChess(currentGame);
          const executed = updatedGame.move(aiMove);

          if (executed) {
            if (executed.captured) {
              chessAudio.playCapture();
            } else {
              chessAudio.playMove();
            }

            if(timeControl !== 'none' && clock.current.sample(performance.now()).black<=0) {handleTimeOut('b');return;}
            clock.current.switchTurn(updatedGame.turn(),performance.now());
            setGame(updatedGame);
            setLastMove({ from: executed.from, to: executed.to });
            checkGameState(updatedGame);
          }
        }
      } catch (e) {
        console.error('AI calculation error:', e);
      } finally {
        setIsThinkingAI(false);
      }
    }, thinkingDelay);
  };

  // Reset / New Game
  const startNewGame = (
    mode: ChessGameMode = gameMode,
    diff: ChessAIDifficulty = aiDifficulty,
    tControl: ChessTimeControl = timeControl,
    opponentProfile?: LeaderProfile
  ) => {
    if(mode==='invite-online'){setNetworkError(t('chessGameLounge.sendAnInvitationAndWaitFor'));setLoungeTab('challenges');return;}
    pendingAI.current.cancel();
    gameEnded.current=false;
    const freshGame = new Chess();
    setGame(freshGame);
    setGameMode(mode);
    setAiDifficulty(diff);
    setTimeControl(tControl);
    setIsGameOver(false);
    setGameResult(null);
    setWinner(null);
    setLastMove(null);
    setIsThinkingAI(false);

    // Reset clocks
    let seconds = 300;
    if (tControl === '1m') seconds = 60;
    if (tControl === '3m') seconds = 180;
    if (tControl === '5m') seconds = 300;
    if (tControl === '10m') seconds = 600;
    clock.current=new ChessClock(seconds,performance.now());
    setWhiteTime(seconds);
    setBlackTime(seconds);

    // Setup players
    setWhitePlayer({
      id: currentUserProfile.id,
      name: currentUserProfile.fullName || 'Leader',
      role: currentUserProfile.role,
      city: currentUserProfile.city,
      photo: currentUserProfile.photo,
      gender: currentUserProfile.gender,
    });

    if (mode === 'ai') {
      const diffLabel = diff === 'easy' ? 'Novice' : diff === 'medium' ? 'Club' : 'Master';
      setBlackPlayer({
        id: 'ai-bot',
        name: `LEAP Bot (${diffLabel})`,
        role: 'AI Engine',
        city: 'Virtual',
        isAI: true,
        aiDifficulty: diff,
      });
    } else if (opponentProfile) {
      setBlackPlayer({
        id: opponentProfile.id,
        name: opponentProfile.fullName || 'Challenger',
        role: opponentProfile.role,
        city: opponentProfile.city,
        photo: opponentProfile.photo,
        gender: opponentProfile.gender,
      });
    } else {
      setBlackPlayer({
        id: 'player-2',
        name: t('chessGameLounge.player2Black'),
        role: 'Leader Guest',
        city: 'Local',
      });
    }

    chessAudio.playStart();
    setLoungeTab('arena');
  };

  // Resign
  const handleResign = () => {
    if (isGameOver) return;
    if(gameMode==='invite-online'&&activeRoomId){void chessAction(activeRoomId,'resign').then(hydrateServerRoom).catch(error=>setNetworkError(error instanceof Error?error.message:'Resignation was not recorded.'));return;}
    const resigningSide = gameMode === 'ai' ? 'w' : game.turn();
    const winSide = resigningSide === 'w' ? 'b' : 'w';
    setIsGameOver(true);
    setWinner(winSide);
    const desc = t('chessGameLounge.resignationWinsidewwhiteblackWon', { winSidewالأبيضالأسود: winSide === 'w' ? 'الأبيض' : 'الأسود', winner: winSide === 'w' ? 'White' : 'Black' });
    setGameResult(desc);
    recordCompletedGame(winSide, 'resignation', desc);
  };

  // Draw offer
  const handleOfferDraw = () => {
    if (isGameOver) return;
    if(gameMode==='invite-online'&&activeRoomId){const myColor=whitePlayer.id===currentUserProfile.id?'w':'b';const action=drawOfferedBy&&drawOfferedBy!==myColor?'accept_draw':'offer_draw';void chessAction(activeRoomId,action).then(hydrateServerRoom).catch(error=>setNetworkError(error instanceof Error?error.message:'Draw request was not recorded.'));return;}
    if (gameMode === 'ai') {
      // AI evaluates if it accepts draw
      const isAIWinning = game.turn() === 'b';
      if (!isAIWinning) {
        setIsGameOver(true);
        setWinner('draw');
        const desc = t('chessGameLounge.drawAgreedWithAi');
        setGameResult(desc);
        recordCompletedGame('draw', 'draw_agreement', desc);
      } else {
        alert(t('chessGameLounge.theAiDeclinedTheDrawOffer'));
      }
    } else {
      setIsGameOver(true);
      setWinner('draw');
      const desc = t('chessGameLounge.drawAgreedByMutualAgreement');
      setGameResult(desc);
      recordCompletedGame('draw', 'draw_agreement', desc);
    }
  };

  // Send Chat message or emoji reaction
  const handleSendChat = (textToSend?: string) => {
    const text = textToSend || chatInput.trim();
    if (!text) return;

    if(gameMode==='invite-online'&&activeRoomId){void sendChessMessage(activeRoomId,text,QUICK_EMOJIS.includes(text)).then(newMsg=>{setChatMessages(prev=>[...prev,newMsg]);setNetworkError('');}).catch(error=>setNetworkError(error instanceof Error?error.message:'Message was not sent.'));if(!textToSend)setChatInput('');return;}
    const newMsg: ChessChatMessage = {
      id: `chat-${Date.now()}-${Math.random()}`,
      senderId: currentUserProfile.id,
      senderName: currentUserProfile.fullName?.split(' ')[0] || 'Leader',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isReaction: QUICK_EMOJIS.includes(text),
    };

    setChatMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setChatInput('');

    // If vs AI, send bot reply sometimes
    if (gameMode === 'ai' && !isGameOver) {
      setTimeout(() => {
        const botReplies = isAr
          ? ['حركة ممتازة!', 'أفكر في النقلة القادمة...', 'لعبة ممتعة جداً!', 'ركز على جناح الملك!']
          : ['Good move!', 'Calculating variations...', 'Great game!', 'Watch your king side!'];
        const reply = botReplies[Math.floor(Math.random() * botReplies.length)];
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bot-chat-${Date.now()}`,
            senderId: 'ai-bot',
            senderName: 'LEAP Bot',
            text: reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }, 1000);
    }
  };

  // Calculate captured pieces
  const captured = useMemo(() => {
    const whiteCaptured: string[] = [];
    const blackCaptured: string[] = [];
    const initialPieces = { p: 8, n: 2, b: 2, r: 2, q: 1 };

    const board = game.board();
    const currentCounts: Record<string, { w: number; b: number }> = {
      p: { w: 0, b: 0 },
      n: { w: 0, b: 0 },
      b: { w: 0, b: 0 },
      r: { w: 0, b: 0 },
      q: { w: 0, b: 0 },
    };

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type !== 'k') {
          currentCounts[piece.type][piece.color]++;
        }
      }
    }

    // Missing black pieces = captured by White
    Object.entries(initialPieces).forEach(([type, total]) => {
      const missingBlack = total - currentCounts[type].b;
      for (let i = 0; i < missingBlack; i++) whiteCaptured.push(type);

      const missingWhite = total - currentCounts[type].w;
      for (let i = 0; i < missingWhite; i++) blackCaptured.push(type);
    });

    // Calculate score advantage
    const piecePoints: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    let whiteScore = whiteCaptured.reduce((sum, p) => sum + (piecePoints[p] || 0), 0);
    let blackScore = blackCaptured.reduce((sum, p) => sum + (piecePoints[p] || 0), 0);

    return {
      whiteCaptured,
      blackCaptured,
      advantage: whiteScore - blackScore,
    };
  }, [game]);

  // Send Invitation Handler
  const handleSendInvitation = async (targetId:string,tc:ChessTimeControl,color:'white'|'black'|'random') => {
    const newInvite=await createChessInvitation(targetId,tc,color);setInvitations(prev=>[newInvite,...prev]);setNetworkError('');
  };

  // Accept Invitation Handler
  const handleRespondInvitation = async (invite: ChessGameInvitation,status:'accepted'|'declined') => {
    const room=await respondToChessInvitation(invite.id,status);setInvitations(prev=>prev.map(item=>item.id===invite.id?{...item,status}:item));if(room)hydrateServerRoom(room);setNetworkError('');
  };

  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Move History in formatted algebraic notation (1. e4 e5 ...)
  const moveHistory = useMemo(() => {
    const history = game.history({ verbose: true });
    const pairs: { moveNum: number; white: string; black?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        moveNum: Math.floor(i / 2) + 1,
        white: history[i].san,
        black: history[i + 1]?.san,
      });
    }
    return pairs;
  }, [game]);

  return (
    <div className="w-full bg-[#F4FAFC] min-h-[calc(100vh-80px)] py-6 px-3 sm:px-6 lg:px-8 font-['Be_Vietnam_Pro'] text-[#073D55]">
      
      {/* HEADER & ADMIN TESTING NOTICE */}
      <div className="max-w-7xl mx-auto space-y-4 mb-6">
        
        {/* Top Header Card */}
        <div className="bg-gradient-to-r from-[#073D55] via-[#0A4F6E] to-[#126284] text-white p-5 sm:p-6 rounded-3xl shadow-xl border border-[#3AA5AF]/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0 shadow-md">
              <span aria-hidden="true" className="material-symbols-outlined text-3xl">sports_esports</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black font-['Cinzel'] tracking-wide text-white">
                  {t('chessGameLounge.leapLeadersChessArena')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#073D55] text-[10px] font-black uppercase tracking-wider">
                  {t('chessGameLounge.realTimeLive')}
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-1">
                {t('chessGameLounge.liveChessMatchmakingPeerLeaderInvitations')}
              </p>
            </div>
          </div>

          {/* Quick Tabs & Sound Toggle */}
          <div className="flex items-center flex-wrap gap-2 w-full md:w-auto justify-end">
            <button
              onClick={() => setLoungeTab('arena')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                loungeTab === 'arena'
                  ? 'bg-amber-400 text-[#073D55] shadow-md font-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">chess</span>
              <span>{t('chessGameLounge.activeBoard')}</span>
            </button>

            <button
              onClick={() => setLoungeTab('challenges')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer relative ${
                loungeTab === 'challenges'
                  ? 'bg-amber-400 text-[#073D55] shadow-md font-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">sports_kabaddi</span>
              <span>{t('chessGameLounge.challengesPuzzles')}</span>
              {invitations.filter((i) => i.status === 'pending').length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping absolute -top-1 -right-1" />
              )}
            </button>

            <button
              onClick={() => setLoungeTab('results')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                loungeTab === 'results'
                  ? 'bg-amber-400 text-[#073D55] shadow-md font-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">receipt_long</span>
              <span>{t('chessGameLounge.matchResults')}</span>
            </button>

            <button
              onClick={() => setLoungeTab('ranks')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                loungeTab === 'ranks'
                  ? 'bg-amber-400 text-[#073D55] shadow-md font-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">leaderboard</span>
              <span>{t('chessGameLounge.leaderboard')}</span>
            </button>

            <button
              onClick={() => setLoungeTab('ai-practice')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                loungeTab === 'ai-practice'
                  ? 'bg-amber-400 text-[#073D55] shadow-md font-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">smart_toy</span>
              <span>{t('chessGameLounge.aiSparring')}</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => {
                const nowEnabled = chessAudio.toggleSound();
                setSoundMuted(!nowEnabled);
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title={soundMuted ? 'Unmute Chess Sounds' : 'Mute Chess Sounds'}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-lg">
                {soundMuted ? 'volume_off' : 'volume_up'}
              </span>
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t('chessGameLounge.backToAdmin')}
              </button>
            )}
          </div>
        </div>
        {networkError&&<p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{networkError}</p>}

        {/* LOCKED LOBBY ADMIN NOTICE BANNER */}
        <div className="bg-amber-50 border border-amber-300/80 rounded-2xl p-3.5 px-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="material-symbols-outlined text-amber-600 text-lg shrink-0">lock</span>
            <div>
              <span className="font-bold text-amber-950">
                {t('chessGameLounge.publicLobbyStatusLockedComingSoon')}
              </span>
              <p className="text-amber-800 text-[11px] mt-0.5">
                {t('chessGameLounge.thePublicLeadersLobbyStaysSafely')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-amber-200/80 text-amber-900 font-extrabold rounded-lg text-[10px] uppercase tracking-wider shrink-0">
            {t('chessGameLounge.adminTestMode')}
          </span>
        </div>
      </div>

      {/* MAIN CONTAINER CONTENT BASED ON TAB */}
      <div className="max-w-7xl mx-auto">
        
        {/* ============================================================== */}
        {/* TAB 1: ACTIVE MATCH ARENA */}
        {/* ============================================================== */}
        {loungeTab === 'arena' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT / CENTER: CHESS BOARD & PLAYER HUD CARDS (8 Cols) */}
            <div className="lg:col-span-8 bg-white rounded-3xl p-4 sm:p-6 shadow-xl border border-[#073D55]/10 space-y-4">
              
              {/* TOP PLAYER CARD (BLACK / OPPONENT) */}
              <div
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  game.turn() === (orientation === 'w' ? 'b' : 'w') && !isGameOver
                    ? 'bg-[#EBF4F6] border-[#3AA5AF] shadow-md ring-2 ring-[#3AA5AF]/30'
                    : 'bg-slate-50/80 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#073D55]/20 shadow-xs bg-white">
                      {blackPlayer.isAI ? (
                        <div className="w-full h-full bg-[#073D55] text-amber-300 flex items-center justify-center">
                          <span aria-hidden="true" className="material-symbols-outlined text-2xl">smart_toy</span>
                        </div>
                      ) : (
                        <LeaderAvatar
                          photo={blackPlayer.photo}
                          gender={blackPlayer.gender}
                          name={blackPlayer.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    {/* Color badge */}
                    <div
                      className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border border-white flex items-center justify-center text-[9px] font-black ${
                        orientation === 'w' ? 'bg-[#073D55] text-white' : 'bg-white text-[#073D55]'
                      }`}
                    >
                      {orientation === 'w' ? 'B' : 'W'}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#073D55]">{blackPlayer.name}</span>
                      {blackPlayer.city && (
                        <span className="text-[10px] font-semibold text-[#3AA5AF] bg-white px-2 py-0.5 rounded-md border border-[#3AA5AF]/20">
                          {blackPlayer.city}
                        </span>
                      )}
                    </div>
                    {/* Captured by opponent */}
                    <div className="flex items-center gap-1 mt-1 text-xs">
                      {captured.whiteCaptured.map((p, idx) => (
                        <div key={idx} className="w-4 h-4 inline-block opacity-80">
                          <ChessPieceSvg piece={p} color="w" />
                        </div>
                      ))}
                      {captured.advantage < 0 && (
                        <span className="text-[10px] font-bold text-emerald-600 ml-1">
                          +{Math.abs(captured.advantage)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clock & Thinking Indicator */}
                <div className="flex items-center gap-3">
                  {isThinkingAI && game.turn() === 'b' && (
                    <span className="text-xs text-[#3AA5AF] font-bold animate-pulse flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#3AA5AF] animate-ping" />
                      {t('chessGameLounge.thinking')}
                    </span>
                  )}

                  {timeControl !== 'none' && (
                    <div
                      className={`px-3 py-1.5 rounded-xl font-mono text-base font-black border transition-all ${
                        game.turn() === (orientation === 'w' ? 'b' : 'w') && !isGameOver
                          ? 'bg-[#073D55] text-amber-300 border-amber-400/50 shadow-md'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {formatTime(orientation === 'w' ? blackTime : whiteTime)}
                    </div>
                  )}
                </div>
              </div>

              {/* THE CHESS BOARD */}
              <div className="relative">
                <ChessBoard
                  game={game}
                  orientation={orientation}
                  onMove={handleMove}
                  disabled={isGameOver || (gameMode === 'ai' && isThinkingAI)}
                  lastMove={lastMove}
                  isCheck={game.inCheck()}
                  isCheckmate={game.isCheckmate()}
                />

                {/* Game Over Screen Overlay Banner */}
                {isGameOver && (
                  <div className="absolute inset-0 bg-[#073D55]/80 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-fade-in z-20 space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-400 text-[#073D55] flex items-center justify-center shadow-lg mx-auto">
                      <span aria-hidden="true" className="material-symbols-outlined text-3xl">trophy</span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl sm:text-2xl font-black font-['Cinzel'] text-white">
                        {t('chessGameLounge.gameCompleted')}
                      </h3>
                      <p className="text-sm font-bold text-amber-300">{gameResult}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        onClick={() => startNewGame(gameMode, aiDifficulty, timeControl)}
                        className="px-5 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#073D55] font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-base">replay</span>
                        <span>{t('chessGameLounge.rematchNewGame')}</span>
                      </button>
                      <button
                        onClick={() => setLoungeTab('challenges')}
                        className="px-4 py-2.5 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        {t('chessGameLounge.challengeAnotherLeader')}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* BOTTOM PLAYER CARD (WHITE / SELF) */}
              <div
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  game.turn() === (orientation === 'w' ? 'w' : 'b') && !isGameOver
                    ? 'bg-[#EBF4F6] border-[#3AA5AF] shadow-md ring-2 ring-[#3AA5AF]/30'
                    : 'bg-slate-50/80 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#073D55]/20 shadow-xs bg-white">
                      <LeaderAvatar
                        photo={whitePlayer.photo}
                        gender={whitePlayer.gender}
                        name={whitePlayer.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div
                      className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border border-white flex items-center justify-center text-[9px] font-black ${
                        orientation === 'w' ? 'bg-white text-[#073D55]' : 'bg-[#073D55] text-white'
                      }`}
                    >
                      {orientation === 'w' ? 'W' : 'B'}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#073D55]">{whitePlayer.name}</span>
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {t('chessGameLounge.you')}
                      </span>
                    </div>
                    {/* Captured by Self */}
                    <div className="flex items-center gap-1 mt-1 text-xs">
                      {captured.blackCaptured.map((p, idx) => (
                        <div key={idx} className="w-4 h-4 inline-block opacity-80">
                          <ChessPieceSvg piece={p} color="b" />
                        </div>
                      ))}
                      {captured.advantage > 0 && (
                        <span className="text-[10px] font-bold text-emerald-600 ml-1">
                          +{captured.advantage}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clock & Action Buttons */}
                <div className="flex items-center gap-3">
                  {timeControl !== 'none' && (
                    <div
                      className={`px-3 py-1.5 rounded-xl font-mono text-base font-black border transition-all ${
                        game.turn() === (orientation === 'w' ? 'w' : 'b') && !isGameOver
                          ? 'bg-[#073D55] text-amber-300 border-amber-400/50 shadow-md'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {formatTime(orientation === 'w' ? whiteTime : blackTime)}
                    </div>
                  )}
                </div>
              </div>

              {/* QUICK IN-GAME CONTROL BAR */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOrientation((prev) => (prev === 'w' ? 'b' : 'w'))}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#073D55] text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    title={t('chessGameLounge.flipBoard')}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">swap_vert</span>
                    <span>{t('chessGameLounge.flipBoard')}</span>
                  </button>

                  <button
                    onClick={() => startNewGame(gameMode, aiDifficulty, timeControl)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#073D55] text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">refresh</span>
                    <span>{t('chessGameLounge.restart')}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleOfferDraw}
                    disabled={isGameOver}
                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">handshake</span>
                    <span>{t('chessGameLounge.offerDraw')}</span>
                  </button>

                  <button
                    onClick={handleResign}
                    disabled={isGameOver}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">flag</span>
                    <span>{t('chessGameLounge.resign')}</span>
                  </button>
                </div>
              </div>

            </div>

            {/* RIGHT SIDE: NOTATION HISTORY & REAL-TIME CHAT (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* MOVE NOTATION HISTORY */}
              <div className="bg-white rounded-3xl p-5 shadow-xl border border-[#073D55]/10 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-sm flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-lg">history_edu</span>
                    <span>{t('chessGameLounge.moveHistory')}</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-[#F4FAFC] text-[#3AA5AF] rounded-md border border-[#3AA5AF]/20">
                    {moveHistory.length} {t('chessGameLounge.moves')}
                  </span>
                </div>

                <div className="h-44 overflow-y-auto pr-1 text-xs space-y-1 font-mono">
                  {moveHistory.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs italic">
                      {t('chessGameLounge.gameNotStartedYet')}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1">
                      {moveHistory.map((item) => (
                        <div
                          key={item.moveNum}
                          className="flex items-center justify-between px-2 py-1 bg-slate-50 hover:bg-[#EBF4F6] rounded-lg text-slate-700 transition-colors"
                        >
                          <span className="text-slate-400 font-sans text-[11px] font-bold">
                            {item.moveNum}.
                          </span>
                          <span className="font-bold text-[#073D55]">{item.white}</span>
                          <span className="text-[#3AA5AF] font-bold">{item.black || '-'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* LIVE CHAT & QUICK REACTIONS */}
              <div className="bg-white rounded-3xl p-5 shadow-xl border border-[#073D55]/10 flex flex-col h-[340px]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-2">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-sm flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-lg">forum</span>
                    <span>{t('chessGameLounge.liveMatchChat')}</span>
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-emerald-700">{t('chessGameLounge.live')}</span>
                  </div>
                </div>

                {/* Chat Message Scroll */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs mb-2">
                  {chatMessages.map((msg) => {
                    const isMe = msg.senderId === currentUserProfile.id;
                    const isSys = msg.senderId === 'system';

                    if (isSys) {
                      return (
                        <div key={msg.id} className="text-center my-1.5">
                          <span className="px-2.5 py-0.5 bg-slate-100 text-slate-500 rounded-full text-[10px] font-medium">
                            {msg.text}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 px-1 mb-0.5">
                          <span>{msg.senderName}</span>
                          <span>•</span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <div
                          className={`px-3 py-1.5 rounded-2xl max-w-[85%] break-words ${
                            msg.isReaction
                              ? 'text-2xl bg-transparent p-0'
                              : isMe
                              ? 'bg-[#073D55] text-white rounded-br-xs'
                              : 'bg-slate-100 text-[#073D55] rounded-bl-xs'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>

                {/* Quick Emoji Reaction Buttons */}
                <div className="flex items-center gap-1 overflow-x-auto py-1 border-t border-slate-100 mb-2">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => handleSendChat(emoji)}
                      className="p-1 text-base hover:scale-125 transition-transform shrink-0 cursor-pointer"
                      title={emoji}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t('chessGameLounge.messageOpponent')}
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                  />
                  <button aria-label={t('chessGameLounge.sendMessage')}
                    type="submit"
                    className="p-2 bg-[#073D55] text-white rounded-xl hover:bg-[#0A4F6E] transition-colors cursor-pointer"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">send</span>
                  </button>
                </form>
              </div>

            </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: CHALLENGES & PUZZLES ARENA */}
        {/* ============================================================== */}
        {loungeTab === 'challenges' && (
          <ChessChallengesArena
            profiles={profiles}
            currentUserId={currentUserProfile.id}
            invitations={invitations}
            preferredTargetId={selectedTargetLeader}
            onSendChallenge={handleSendInvitation}
            onRespondChallenge={handleRespondInvitation}
            onEnterRoom={async roomId=>{hydrateServerRoom(await fetchChessRoom(roomId));setNetworkError('');}}
            onStartGameWithOpponent={(mode, opp, tc, diff) => {
              if(mode==='invite-online'){setSelectedTargetLeader(opp?.id??'');setNetworkError(t('chessGameLounge.useTheVerifiedInvitationFormTo'));return;}
              startNewGame(mode, diff || 'medium', tc || '5m', opp);
            }}
          />
        )}

        {/* ============================================================== */}
        {/* TAB 3: MATCH RESULTS & HISTORY */}
        {/* ============================================================== */}
        {loungeTab === 'results' && (
          <ChessResultsHistory
            profiles={profiles}
            currentUserId={currentUserProfile.id}
          />
        )}

        {/* ============================================================== */}
        {/* TAB 4: LEADERBOARD & PLAYER RANKS */}
        {/* ============================================================== */}
        {loungeTab === 'ranks' && (
          <ChessRanksLeaderboard
            profiles={profiles}
            currentUserId={currentUserProfile.id}
            onChallengePlayer={(target) => {
              setSelectedTargetLeader(target.id);
              setLoungeTab('challenges');
              setNetworkError(t('chessGameLounge.sendThisLeaderAVerifiedInvitation'));
            }}
          />
        )}

        {/* ============================================================== */}
        {/* TAB 3: AI PRACTICE SPARRING */}
        {/* ============================================================== */}
        {loungeTab === 'ai-practice' && (
          <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#073D55]/10 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-[#073D55] text-amber-300 flex items-center justify-center mx-auto shadow-md">
                <span aria-hidden="true" className="material-symbols-outlined text-3xl">smart_toy</span>
              </div>
              <h2 className="text-2xl font-black font-['Cinzel'] text-[#073D55]">
                {t('chessGameLounge.aiChessPracticeEngine')}
              </h2>
              <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
                {t('chessGameLounge.selectYourPreferredDifficultyTierAnd')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              {[
                {
                  id: 'easy',
                  title: t('chessGameLounge.noviceTier'),
                  desc: t('chessGameLounge.relaxedPositionalPlayWithCasualMoves'),
                  color: 'from-emerald-500 to-teal-600',
                  icon: 'sentiment_satisfied',
                },
                {
                  id: 'medium',
                  title: t('chessGameLounge.clubPlayer'),
                  desc: t('chessGameLounge.tacticalEvaluationsWithSolidOpeningIdeas'),
                  color: 'from-[#073D55] to-[#0A5475]',
                  icon: 'military_tech',
                },
                {
                  id: 'hard',
                  title: t('chessGameLounge.masterBot'),
                  desc: t('chessGameLounge.deepMinimaxLookaheadAndSharpTactical'),
                  color: 'from-amber-600 to-amber-700',
                  icon: 'crown',
                },
              ].map((tier) => (
                <div
                  key={tier.id}
                  className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-2">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tier.color} text-white flex items-center justify-center shadow-sm`}
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-xl">{tier.icon}</span>
                    </div>
                    <h3 className="font-bold text-[#073D55] text-sm">{tier.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{tier.desc}</p>
                  </div>

                  <button
                    onClick={() => startNewGame('ai', tier.id as ChessAIDifficulty, '5m')}
                    className="w-full py-2.5 bg-[#073D55] hover:bg-[#0A4F6E] text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    {t('chessGameLounge.playVsBot5m')}
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Casual Mode */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-600">
                <span className="font-bold text-[#073D55]">{t('chessGameLounge.untimedCasualMode')}</span>{' '}
                {t('chessGameLounge.playRelaxedWithoutClockConstraints')}
              </div>
              <button
                onClick={() => startNewGame('ai', 'medium', 'none')}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-[#073D55] font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                {t('chessGameLounge.startCasualGameNoClock')}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
