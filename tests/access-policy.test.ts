import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canAccessView,actingProfile,toggleAttendance} from '../src/utils/accessPolicy';
import type {AuthSession} from '../src/types/auth';
import type {LeaderProfile,ViewTab} from '../src/types';
const pending={profileId:'actor',status:'Pending Approval',role:'leader',isAdmin:false} as AuthSession;
test('pending and rejected accounts cannot use program features or another profile',()=>{
  for(const tab of ['calendar','resources','leaders','lobby','leaders-lobby','admin'] as ViewTab[]) assert.equal(canAccessView(pending,tab),false,tab);
  assert.equal(canAccessView(pending,'wizard','actor'),true);
  assert.equal(canAccessView(pending,'profile-view','other'),false);
  assert.equal(canAccessView({...pending,status:'Rejected'},'wizard','actor'),false);
  assert.equal(canAccessView({...pending,isAdmin:true},'admin'),false);
  for(const role of ['trainer','volunteer'] as const) {
    assert.equal(canAccessView({...pending,role},'leaders'),false);
    assert.equal(canAccessView({...pending,role},'calendar'),false);
  }
});
test('approved accounts retain role-specific view access',()=>{
  const approved={...pending,status:'Approved'} as AuthSession;
  assert(canAccessView(approved,'calendar'));
  assert.equal(canAccessView(approved,'admin'),false);
  assert.equal(canAccessView(approved,'wizard','other'),false);
  assert(canAccessView({...approved,isAdmin:true},'admin'));
});
test('acting identity never falls back to the first or viewed profile',()=>{
  const profiles=[{id:'other',fullName:'Same name'},{id:'actor',fullName:'Same name'}] as LeaderProfile[];
  assert.equal(actingProfile(profiles,'actor')?.id,'actor');
  assert.equal(actingProfile(profiles,'missing'),null);
  assert.equal(actingProfile(profiles),null);
  assert.deepEqual(toggleAttendance(['other'],'actor'),['other','actor']);
  assert.deepEqual(toggleAttendance(['other','actor'],'actor'),['other']);
  assert.throws(()=>toggleAttendance([],''));
});
