import {createCipheriv,createDecipheriv,createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import mongoose from 'mongoose';

// The application adapter supplies verified recipient, actor and transaction context.
// Never serialize a Challenge to either client.
const schema=new mongoose.Schema({
    _id:String,software:String,purpose:String,actor:String,recipient:String,scope:String,
    request:{type:String,unique:true},subject:String,terms:String,target:String,
    issued:Date,expires:Date,purge:{type:Date,expires:0},attempts:Number,
    status:String,consent:Date,verifiedAt:Date,
    digest:{type:String,select:false},box:{type:String,select:false}
},{versionKey:false});
schema.index({software:1,purpose:1,recipient:1,status:1,expires:1});
export const Challenge=mongoose.models.InAppChallenge||mongoose.model('InAppChallenge',schema);
export const secretFields='+digest +box';
export function otpEngine(keys){
    const [hashKey,deliveryKey]=keys;
    if(!keys.every(k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k)&&k!==process.env.JWT_SECRET&&k!==process.env.REVIEW_KEY)
        ||hashKey===deliveryKey)throw Object.assign(Error('OTP configuration unavailable'),{otpUnavailable:true});
    const mac=(...parts)=>createHmac('sha256',Buffer.from(hashKey,'hex')).update(JSON.stringify(parts)).digest('hex');
    const binding=r=>Buffer.from(JSON.stringify([r.software,r.purpose,r.actor,r.recipient,r.subject,r.scope,
        r.request,r.target,r.terms,+r.issued,+r.expires]));
    const delivery=Buffer.from(deliveryKey,'hex');
    function seal(r){
        const code=String(randomInt(1000000)).padStart(6,'0');
        const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',delivery,iv);
        cipher.setAAD(binding(r));
        r.box=Buffer.concat([iv,cipher.update(code,'ascii'),cipher.final(),cipher.getAuthTag()]).toString('base64');
        r.digest=mac('proof',binding(r),code);
    }
    function reveal(r){
        if(!live(r)||!r.consent)throw Error('Unavailable');
        const buf=Buffer.from(r.box,'base64');
        const cipher=createDecipheriv('aes-256-gcm',delivery,buf.subarray(0,12));
        cipher.setAAD(binding(r));
        cipher.setAuthTag(buf.subarray(-16));
        return Buffer.concat([cipher.update(buf.subarray(12,-16)),cipher.final()]).toString('ascii');
    }
    function verify(r,code){
        return live(r)&&!!r.consent&&typeof code==='string'&&/^[0-9]{6}$/.test(code)&&
          timingSafeEqual(Buffer.from(r.digest,'hex'),Buffer.from(mac('proof',binding(r),code),'hex'));
    }
    return {mac,seal,reveal,verify};
}
export const live=r=>r?.status==='pending'&&r.attempts<3&&+r.issued<=Date.now()&&+r.expires>Date.now()&&+r.expires- +r.issued===300000;
export function close(r,status){
    r.status=status;
    r.box=undefined;
    r.digest=undefined;
    if(status==='verified')r.verifiedAt=new Date();
}
