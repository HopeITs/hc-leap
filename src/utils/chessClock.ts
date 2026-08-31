export class ChessClock {
  private whiteMs: number;
  private blackMs: number;
  private turn: 'w'|'b' = 'w';
  private changedAt: number;
  private running = false;
  constructor(seconds: number, now: number) { this.whiteMs=seconds*1000; this.blackMs=seconds*1000; this.changedAt=now; }
  sample(now: number) {
    const elapsed = this.running ? Math.max(0,now-this.changedAt) : 0;
    return {white:Math.max(0,this.whiteMs-(this.turn==='w'?elapsed:0))/1000,black:Math.max(0,this.blackMs-(this.turn==='b'?elapsed:0))/1000};
  }
  switchTurn(turn: 'w'|'b', now: number): void {
    const remaining=this.sample(now); this.whiteMs=remaining.white*1000; this.blackMs=remaining.black*1000;
    this.turn=turn; this.changedAt=now; this.running=true;
  }
}
