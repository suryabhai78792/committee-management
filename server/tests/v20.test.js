import test from 'node:test';
import assert from 'node:assert/strict';
import {signupId,globalId,migrationAudit} from '../universal-auth/identity.js';
test('new and historical namespaces stay distinct',()=>{
    assert.equal(signupId('Alice'),'alice@spriti.com');
    assert.equal(globalId('Alice@spiriti.com'),'alice@spiriti.com');
    assert.equal(globalId('Alice@spriti.com'),'alice@spriti.com');
    for(const key of ['ADMIN','support@spriti.com','a@spriti.com@spriti.com','a@spiriti.com',{},null])
        assert.equal(signupId(key),undefined);
});
test('migration preflight is deterministic and leaves financial and ownership references intact',()=>{
    const data=[{_id:1,role:'Admin',username:'A',mobile:'919000000000',mobileVerifiedAt:1,verifiedMobile:'919000000000'},
        {_id:2,role:'Member',email:'a',mobile:'919000000000',mobileVerifiedAt:1,verifiedMobile:'919000000000'},
        ...[1,1,5].map(accountRef=>({role:'Member',accountRef,committee:'fixture',monthlyInstallment:100}))];
    const copy=structuredClone(data);
    for(let i=0;i<2;i++)assert.deepEqual(migrationAudit(data),{accounts:2,claimsRequired:2,aliasConflicts:1,
        duplicateVerified:1,missingAccounts:1,duplicateMemberships:1,invalidMobileProof:0});
    assert.deepEqual(data,copy);
});
