// The native entry supplies the official plugins. Browser builds have no native imports.
let adapter;
export function configureNative({Capacitor,SystemBars,SystemBarType,App}){
    if(Capacitor.getPlatform()==='android'){
        adapter={Capacitor,SystemBars,SystemBarType,App,style:'LIGHT'};
        if(Capacitor.isPluginAvailable('ReviewStatusBar')){
            adapter.icons=Capacitor.registerPlugin('ReviewStatusBar');
        }
    }
}
export function capabilities(host=adapter){
    return {
        platform:host?.Capacitor.getPlatform()??'web',
        bars:!!host?.icons||!!host?.Capacitor.isPluginAvailable('SystemBars'),
        lifecycle:!!host?.Capacitor.isPluginAvailable('App'),
        edgeToEdge:!!host
    };
}
export function subscribeActivity(callback,host=adapter){
    if(!capabilities(host).lifecycle){
        const notify=()=>callback(!document.hidden);
        document.addEventListener('visibilitychange',notify);
        return ()=>document.removeEventListener('visibilitychange',notify);
    }
    let active=true;
    const listener=host.App.addListener('appStateChange',e=>active&&callback(e.isActive)).catch(()=>null);
    return ()=>{active=false;void listener.then(handle=>handle?.remove()).catch(()=>{})};
}
export function statusSession(host=adapter){
    const native=capabilities(host).bars;
    if(!native)return {native,update(){},restore(){}};
    const previous=host.style;
    let current,closed=false;
    function set(style){
        host.style=style;
        const request=host.icons
            ?host.icons.setIcons({darkIcons:style==='LIGHT'})
            :host.SystemBars.setStyle({bar:host.SystemBarType.StatusBar,style});
        void request.catch(()=>console.warn('Android status bar command failed'));
    }
    // The review plugin checks the window itself on resume and configuration changes.
    const stop=host.icons?()=>{}:subscribeActivity(active=>{if(active&&current&&!closed)set(current)},host);
    return {native,
        update(p){
            if(closed)return;
            // Dark backgrounds need white glyphs. Avoid chatter on a stationary edge.
            const threshold=current==='LIGHT' ? 0.30 : 0.38;
            const next=p>=threshold?'LIGHT':'DARK';
            if(next!==current)set(current=next);
        },
        restore(){
            if(closed)return;
            closed=true;
            stop();
            if(current!==previous)set(previous);
        }
    };
}
