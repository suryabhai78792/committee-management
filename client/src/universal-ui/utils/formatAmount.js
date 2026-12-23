const number=new Intl.NumberFormat('en-IN');
export function amount(value){
    if(value==null)return '—';
    const [whole,part]=String(value).replace(/^-/,'').split('.');
    return (String(value).startsWith('-')?'−':'')+'₹'+number.format(BigInt(whole))+(part && part!=='00'?'.'+part:'');
}
