import {Capacitor,registerPlugin} from '@capacitor/core';
import {onlineManager} from '@tanstack/react-query';
import {useSyncExternalStore} from 'react';

let native;
const network=Capacitor.isPluginAvailable('ReviewNetwork')?registerPlugin('ReviewNetwork'):null;
const subscribers=new Set();
export const connected=()=>native??navigator.onLine;
function subscribe(fn){
    subscribers.add(fn);
    return ()=>subscribers.delete(fn);
}
export const useConnected=()=>useSyncExternalStore(subscribe,connected);

export function monitor(change){
    let alive=true,last,revision=0,listener;
    function update(){
        if(!alive)return;
        const next=connected();
        onlineManager.setOnline(next);
        if(last===next)return;
        last=next;
        subscribers.forEach(fn=>fn());
        change(next);
    }
    window.addEventListener('offline',update);
    window.addEventListener('online',update);
    if(network){
        const apply=status=>{
            if(!alive||typeof status.online!=='boolean')return;
            revision++;
            native=status.online;
            update();
        };
        listener=network.addListener('change',apply).catch(()=>null);
        network.read().then(status=>{if(!revision)apply(status)}).catch(update);
    }
    update();
    return ()=>{
        alive=false;
        listener?.then(handle=>handle?.remove()).catch(()=>{});
        window.removeEventListener('offline',update);
        window.removeEventListener('online',update);
    };
}
