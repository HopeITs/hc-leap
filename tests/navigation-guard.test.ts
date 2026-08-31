import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NavigationGuard} from '../src/utils/navigationGuard';
test('dirty navigation can be cancelled and saved navigation allowed',()=>{
  const guard=new NavigationGuard(); let dirty=true, discard=false;
  const remove=guard.register(()=>!dirty || discard);
  assert.equal(guard.canLeave(),false);
  discard=true; assert.equal(guard.canLeave(),true);
  dirty=false; discard=false; assert.equal(guard.canLeave(),true);
  remove(); assert.equal(guard.canLeave(),true);
});
test('cleanup of an old editor cannot unregister a newer editor guard',()=>{
  const guard=new NavigationGuard(); const old=guard.register(()=>true);
  const current=guard.register(()=>false); old(); assert.equal(guard.canLeave(),false);
  current(); assert.equal(guard.canLeave(),true);
});
test('a blocked navigation retains its action for explicit discard confirmation',()=>{
  const guard = new NavigationGuard();
  let requested: (()=>void) | undefined;
  let navigated = false;
  guard.register(proceed => { requested = proceed; return false; });
  assert.equal(guard.canLeave(()=>{navigated=true;}),false);
  assert.equal(navigated,false);
  requested?.();
  assert.equal(navigated,true);
});
