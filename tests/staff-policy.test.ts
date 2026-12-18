import test from 'node:test';
import assert from 'node:assert/strict';
import {isAllowedStaff} from '../lib/staff-policy.ts';
const owner = {uid:'owner-uid',email:'owner@example.com',email_verified:true,firebase:{sign_in_provider:'google.com'}};
test('staff access requires a configured, verified Google identity',()=>{
  assert.equal(isAllowedStaff(owner,'owner@example.com'),true);
  assert.equal(isAllowedStaff(owner,' OWNER@example.com '),true);
  assert.equal(isAllowedStaff(owner,''),false);
  assert.equal(isAllowedStaff({...owner,email:'someone@example.com'},'owner@example.com'),false);
  assert.equal(isAllowedStaff({...owner,email_verified:false},'owner@example.com'),false);
  assert.equal(isAllowedStaff({...owner,firebase:{sign_in_provider:'password'}},'owner@example.com'),false);
  assert.equal(isAllowedStaff({...owner,uid:''},'owner@example.com'),false);
});
