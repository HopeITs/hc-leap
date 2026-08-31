export class NavigationGuard {
  private check: ((proceed: () => void) => boolean) | undefined;
  register(check: (proceed: () => void) => boolean): () => void {
    this.check=check;
    return ()=>{ if(this.check===check) this.check=undefined; };
  }
  canLeave(proceed: () => void = () => {}): boolean { return this.check?.(proceed) ?? true; }
}
export const navigationGuard = new NavigationGuard();
