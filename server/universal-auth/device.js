import jwt from 'jsonwebtoken';
import {createHmac} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {policy,pinOK,usable} from './core.js';

export function deviceAuth({Session,account,disconnect,publicUser,key,saveGlobalPin}){
    const sign=(data,seconds)=>jwt.sign(data,key(),{algorithm:'HS256',expiresIn:seconds});
    const access=(u,s)=>sign({id:String(u._id),sid:s.sessionId,role:u.role,g:s.generation||0},policy.access);
    const cookie='ua_refresh';
    function issue(res,u,s){
        const ttl=Math.min(+s.absoluteUntil,+s.expiresAt)-Date.now();
        if(!(ttl>1000))throw Error('Expired');
        res.cookie(cookie,sign({kind:'refresh',session:s.sessionId,r:s.rotation},Math.floor(ttl/1000)),
            {path:'/api/auth',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'||res.req.hostname!=='127.0.0.1',maxAge:ttl});
        return res.set('Cache-Control','no-store').json({token:access(u,s),sessionId:s.sessionId,
            storageKey:(s.enroll||!s.pinSet)?undefined:createHmac('sha256',key()).update('outbox-v1:'+u._id).digest('base64'),
            deviceId:s.deviceId,user:publicUser(u),expiresAt:s.expiresAt,pinSet:!!s.pinSet,enroll:!!s.enroll||!s.pinSet});
    }
    async function renew(req,res){
        const reject=()=>res.status(401).json({message:'Sign in again'});
        if(req.get('X-UA')!=='1'||['cross-site','same-site'].includes(req.get('sec-fetch-site')))return reject();
        let p;
        try{p=jwt.verify((req.get('cookie')||'').split(/; */).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1),key(),{algorithms:['HS256']})}
        catch{return reject()}
        if(p.kind!=='refresh'||!Number.isInteger(p.r))return reject();
        const now=new Date(),filter={sessionId:p.session,revokedAt:null,expiresAt:{$gt:now},absoluteUntil:{$gt:now}};
        const s=await Session.findOne(filter).select('+pinHash');
        if(!s)return reject();
        if(s.rotation!==p.r){
            await Session.updateOne(filter,{$set:{revokedAt:now}});
            await disconnect(req,s.sessionId);
            return reject();
        }
        const u=await account(s.user,false,s.selectedRole);
        if(!u)return reject();
        const guard={...filter,rotation:p.r,generation:s.generation};
        let authorized=false;
        try{
            const token=jwt.verify(req.get('authorization')?.slice(7),key(),{algorithms:['HS256']});
            authorized=token.sid===s.sessionId && token.id===String(u._id)&&usable(s,token);
        }catch{}
        const unlocking=s.pinSet&&!authorized;
        if(unlocking){
            const pin=req.body?.pin;
            // The refresh cookie, rotation and account have been checked.
            // No identity, membership, access token or storage key is returned.
            const locked={locked:true,role:u.role};
            if(pin===undefined)return res.set('Cache-Control','no-store').status(423).json(locked);
            const credential=u.globalId?u.globalPinHash:s.pinHash;
            if(!credential||typeof pin!=='string'||!/^\d{6}$/.test(pin)||!await bcrypt.compare(pin,credential)){
                const failed=await Session.findOneAndUpdate(guard,[{$set:{
                    failures:{$add:['$failures',1]},locked:true,
                    revokedAt:{$cond:[{$gte:['$failures',policy.attempts-1]},now,null]}
                }}],{new:true,updatePipeline:true});
                await disconnect(req,s.sessionId);
                if(!failed||failed.revokedAt)return reject();
                return res.set('Cache-Control','no-store').status(423).json({...locked,remaining:policy.attempts-failed.failures});
            }
        }
        const fields={expiresAt:new Date(Math.min(+s.absoluteUntil,+now+policy.idle)),lastSeenAt:now};
        if(s.pinSet)fields.activeUntil=fields.expiresAt;
        if(unlocking)Object.assign(fields,{locked:false,failures:0});
        const updated=await Session.findOneAndUpdate(guard,{$inc:{rotation:1},$set:fields},{new:true});
        return updated?issue(res,u,updated):reject();
    }
    async function pin(req,res){
        const {pin,confirm,password}=req.body||{};
        const s=req.session;
        const owner=await account(s.user,true);
        if(!owner||!pinOK(pin,confirm)||typeof password!=='string'||!await bcrypt.compare(password,owner.password))
            return res.status(400).json({message:'Check your password and choose a less predictable six-digit PIN.'});
        if(owner.globalId){
            const prior=owner.globalPinHash;
            if(prior&&s.enroll&&!await bcrypt.compare(pin,prior)){
                await Session.updateOne({_id:s._id,generation:s.generation},[{$set:{
                    failures:{$add:['$failures',1]},
                    revokedAt:{$cond:[{$gte:['$failures',policy.attempts-1]},new Date(),null]}
                }}],{updatePipeline:true});
                return res.status(400).json({message:'Use your existing global MPIN or recover through Forgot Password.'});
            }
            const hash=prior&&s.enroll?prior:await bcrypt.hash(pin,12);
            const updated=await saveGlobalPin(req,s,hash,prior);
            return updated?issue(res,req.user,updated):res.sendStatus(401);
        }
        const hash=await bcrypt.hash(pin,12);
        const updated=await Session.findOneAndUpdate({_id:s._id,revokedAt:null,generation:s.generation,locked:{$ne:true}},
            {$set:{pinHash:hash,pinSet:true,enroll:false,failures:0,activeUntil:s.expiresAt},
             $inc:{generation:1,rotation:1}},{new:true});
        if(!updated)return res.sendStatus(401);
        return issue(res,req.user,updated);
    }
    async function pulse(req,res){
        const s=req.session;
        if(!s.pinSet)return res.sendStatus(204);
        const lock=req.body?.state==='lock';
        if(!lock)return res.sendStatus(204);
        const change={$set:{locked:true},$inc:{generation:1}};
        const row=await Session.findOneAndUpdate({_id:s._id,generation:s.generation,revokedAt:null,
            locked:{$ne:true},activeUntil:{$gt:new Date()}},change);
        if(lock)await disconnect(req,s.sessionId);
        return res.sendStatus(row?204:423);
    }
    return {issue,renew,pin,pulse};
}
