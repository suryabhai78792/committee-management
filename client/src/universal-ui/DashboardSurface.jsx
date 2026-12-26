import {useEffect,useRef,useState,useLayoutEffect} from 'react';
import {version} from '../../../universal-ui/dashboard.mjs';

export function DashboardSurface({ranked,ads,Artwork,renderTitle,renderItem,rotationMs=8000}){
    const items=ranked.filter(n=>n.kind!=='promotion' && n.priority===ranked[0]?.priority);
    const campaigns=ranked.filter(n=>n.kind==='promotion');
    const [campaign,pick]=useState(null);
    const position=Math.max(0,campaigns.findIndex(n=>n.id===campaign));
    const [index,select]=useState(0),[selected,choose]=useState(null);
    const direction=useRef(1);
    const start=useRef(null),swiped=useRef(false);
    const current=Math.max(0,items.findIndex(n=>n.id===selected));
    const ad=campaigns[position];
    const item=items[current],slide=ad?{theme:ad.theme,alt:ad.title,details:ad.details}:ads[index];
    const count=item?items.length:ad?campaigns.length:ads.length;
    const panel=useRef(null);
    const color=item?'#5636a0':['piggy','ledger'].includes(slide.theme)?'#064550':'#302369';
    useLayoutEffect(()=>{
        const node=panel.current, shell=node.closest('.app-shell');
        if(!shell)return;
        const bar=shell.querySelector('.topbar');
        const theme=document.querySelector('meta[name="theme-color"]');
        const original=theme?.content;
        function paint(){
            const mobile=matchMedia('(max-width:767px)').matches;
            // Native scroll already includes drag and momentum. Never add pointer deltas.
            const box=node.getBoundingClientRect();
            const range=Math.max(1,box.height-bar.getBoundingClientRect().height);
            const displacement=Math.min(range,Math.max(0,-box.top));
            const progress=mobile?displacement/range:1;
            // The panel has already travelled -d in normal flow. Cancel half once.
            node.style.setProperty('--parallax',mobile?displacement/2+'px':'0px');
            shell.style.setProperty('--collapse',String(progress));
            if(theme)theme.content='#'+color.slice(1).match(/../g).map(hex=>{
                const c=parseInt(hex,16);
                // The artwork fades onto white underneath the translucent white bar.
                const tint=1-(item?1:.94)*(1-progress)**2;
                return Math.round(c+(255-c)*tint).toString(16).padStart(2,'0');
            }).join('');
        }
        const observer=new ResizeObserver(paint);
        observer.observe(node);
        observer.observe(bar);
        addEventListener('scroll',paint,{passive:true});
        paint();
        return ()=>{
            observer.disconnect();
            removeEventListener('scroll',paint);
            shell.style.removeProperty('--collapse');
            if(theme)theme.content=original;
        };
    },[color]);
    // Rotation is separate from rendering scroll progress. A held finger,
    // momentum, keyboard interaction or a hidden page defers the whole interval.
    const advance=useRef(null);
    useLayoutEffect(()=>{advance.current=()=>shift(1)});
    useEffect(()=>{
        if(item||count<2||rotationMs<=0)return;
        const node=panel.current, controller=new AbortController();
        const options={passive:true,signal:controller.signal};
        let timer,contacts=0,pressed=false;
        function schedule(){
            clearTimeout(timer);
            if(controller.signal.aborted||document.hidden||pressed||contacts||node.matches(':has(:focus-visible)'))return;
            timer=setTimeout(()=>{
                if(node.getBoundingClientRect().top>=0)advance.current();
                schedule();
            },rotationMs);
        }
        function touch(e){contacts=e.touches.length;schedule()}
        for(const event of ['touchstart','touchend','touchcancel'])window.addEventListener(event,touch,options);
        window.addEventListener('pointerdown',()=>{pressed=true;schedule()},options);
        for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{pressed=false;schedule()},options);
        window.addEventListener('scroll',schedule,options);
        document.addEventListener('visibilitychange',schedule,options);
        node.addEventListener('focusin',schedule,options);
        node.addEventListener('focusout',()=>queueMicrotask(schedule),options);
        node.addEventListener('keydown',schedule,options);
        schedule();
        return ()=>{controller.abort();clearTimeout(timer)};
    },[Boolean(item),count,rotationMs]);
    function shift(step){
        direction.current=step;
        if(item)choose(items[(current+step+count)%count].id);
        else if(ad)pick(campaigns[(position+step+count)%count].id);
        else select((index+step+count)%count);
    }
    function begin(e){
        if(!e.isPrimary || e.button!==0 || e.target.closest('button,a'))return;
        swiped.current=false;
        start.current={x:e.clientX,y:e.clientY,id:e.pointerId};
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function end(e){
        const p=start.current;
        if(!p || p.id!==e.pointerId)return;
        start.current=null;
        const x=e.clientX-p.x,y=e.clientY-p.y;
        if(Math.max(Math.abs(x),Math.abs(y))<30)return;
        swiped.current=true;
        if(Math.max(Math.abs(x),Math.abs(y))<1.25*Math.min(Math.abs(x),Math.abs(y)))return;
        if(Math.abs(x)>Math.abs(y))shift(x<0?1:-1);
    }
    function keys(e){
        if(e.target.closest('button,a') || e.altKey || e.ctrlKey || e.metaKey)return;
        const action={ArrowLeft:()=>shift(-1),ArrowRight:()=>shift(1)}[e.key];
        if(action){e.preventDefault();action()}
    }
    function activate(){
        if(!item && slide.details)window.location.assign(slide.details);
    }
    const title=item && renderTitle(item);
    return <section ref={panel} style={{'--slide-color':color,'--direction':direction.current}} className="dash-panel" data-ui-version={version} aria-label="Dashboard updates" data-open="true" onKeyDown={keys}>
        {item?<div className="dash-notice" tabIndex={0} role="group" aria-label="Notifications"
            aria-keyshortcuts="ArrowLeft ArrowRight"
            onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>start.current=null}>
            <div aria-live="polite">{title}</div>
            {renderItem(item)}
        </div>:<div className="ad-face" tabIndex={0} role="group" aria-live="polite"
            aria-keyshortcuts="ArrowLeft ArrowRight"
            aria-label={slide.alt}
            onKeyDown={e=>{
                if(e.key==='Enter' || e.key===' '){e.preventDefault();activate()}
            }}
            onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>start.current=null}
            onClick={e=>{
                if(e.detail && swiped.current)return;
                activate();
            }}>
                <span key={ad?.id??index} className="slide-enter"><Artwork slide={slide} open={!ad}/></span>
                {ad && <span className="campaign-title">{ad.title}</span>}
        </div>}
        {!item&&count>1&&<span className="slide-dots" aria-hidden="true">{Array.from({length:count},(_,i)=><i key={i} className={i===(ad?position:index)?'selected':''}/>)}</span>}
    </section>;
}
