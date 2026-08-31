/** Own delayed work so reset/unmount cannot update a different game or puzzle. */
export class DeferredAction {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private revision = 0;
  cancel(): void {
    this.revision++;
    if(this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }
  schedule(action: () => void, delay: number): void {
    this.cancel();
    const revision = this.revision;
    this.timer = setTimeout(()=>{
      this.timer = undefined;
      if(revision === this.revision) action();
    },delay);
  }
}
