export function cents(value){
    if(!['number','string'].includes(typeof value) || !/^\d{1,12}(\.\d{1,2})?$/.test(String(value)))
        throw new RangeError('Invalid monetary precision');
    const [whole,part='']=String(value).split('.');
    return BigInt(whole)*100n+BigInt(part.padEnd(2,'0'));
}
export function decimal(n){
    if(n<0n)return '-'+decimal(-n);
    return String(n/100n)+'.'+String(n%100n).padStart(2,'0');
}
