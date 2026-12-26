import {useRef,useState,useLayoutEffect} from 'react';
import {version} from '../../../universal-ui/dashboard.mjs';

export function DashboardSurface({ranked,ads,Artwork,renderTitle,renderItem}){
    const items=ranked.filter(n=>n.kind!=='promotion' && n.priority===ranked[0]?.priority);
    const campaigns=ranked.filter(n=>n.kind==='promotion');
    const [campaign,pick]=useState(null);
    const position=Math.max(0,campaigns.findIndex(n=>n.id===campaign));
    const [index,select]=useState(0),[selected,choose]=useState(null),[open,expand]=useState(true);
    const start=useRef(null),swiped=useRef(false);
    const current=Math.max(0,items.findIndex(n=>n.id===selected));
    const ad=campaigns[position];
    const item=items[current],slide=ad?{theme:open?ad.theme:ad.ribbon,alt:ad.title,details:ad.details}:ads[index];
    const count=item?items.length:ad?campaigns.length:ads.length;
    const panel=useRef(null);
    const color=item?'#5636a0':slide.theme==='piggy'?'#292355':'#3f237f';
    useLayoutEffect(()=>{
        const node=panel.current, shell=node.closest('.app-shell');
        if(!shell)return;
        const bar=shell.querySelector('.topbar');
        const theme=document.querySelector('meta[name="theme-color"]');
        const original=theme?.content;
        function paint(){
            const mobile=matchMedia('(max-width:767px)').matches;
            const progress=mobile?Math.min(1,Math.max(0,-node.getBoundingClientRect().top/Math.max(1,node.offsetHeight-bar.offsetHeight))):1;
            shell.style.setProperty('--collapse',String(progress));
            if(theme)theme.content='#'+color.slice(1).match(/../g).map(hex=>{
                const c=parseInt(hex,16);
                return Math.round(c+(255-c)*progress).toString(16).padStart(2,'0');
            }).join('');
        }
        const observer=new ResizeObserver(paint);
        observer.observe(node);
        addEventListener('scroll',paint,{passive:true});
        paint();
        return ()=>{
            observer.disconnect();
            removeEventListener('scroll',paint);
            shell.style.removeProperty('--collapse');
            if(theme)theme.content=original;
        };
    },[color]);
    function shift(step){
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
        if(!open)expand(true);
        else if(!item && slide.details)window.location.assign(slide.details);
    }
    const title=item && renderTitle(item);
    return <section ref={panel} style={{'--slide-color':color}} className="dash-panel" data-ui-version={version} aria-label="Dashboard updates" data-open={open} onKeyDown={keys}>
        {item && open?<div className="dash-notice" tabIndex={0} role="group" aria-label="Notifications"
            aria-keyshortcuts="ArrowLeft ArrowRight"
            onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>start.current=null}>
            <div aria-live="polite">{title}</div>
            {renderItem(item)}
        </div>:<div className="ad-face" tabIndex={0} role="group" aria-live="polite"
            aria-keyshortcuts="ArrowLeft ArrowRight"
            aria-label={!open?'Expand '+(item?'notification':slide.alt):slide.alt}
            onKeyDown={e=>{
                if(e.key==='Enter' || e.key===' '){e.preventDefault();activate()}
            }}
            onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>start.current=null}
            onClick={e=>{
                if(e.detail && swiped.current)return;
                activate();
            }}>
            {item?<span className="notice-mini">{title}</span>:<>
                <span key={ad?.id??index} className="slide-enter"><Artwork slide={slide} open={open && !ad}/></span>
                {ad && <span className="campaign-title">{ad.title}</span>}
            </>}
        </div>}
        {!item&&count>1&&<span className="slide-dots" aria-hidden="true">{Array.from({length:count},(_,i)=><i key={i} className={i===(ad?position:index)?'selected':''}/>)}</span>}
    </section>;
}
