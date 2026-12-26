import {day,monthName,period} from './accounting.js';

export function parseStart(value,now=new Date()){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-(05|10|15|20|25)$/.test(value))return null;
    const startedAt=new Date(value+'T00:00:00+05:30');
    const dueDay=Number(value.slice(-2));
    if(!Number.isFinite(+startedAt)||monthName(period(startedAt))!==value.slice(0,7)||
        value<monthName(period(now))+'-'+String(day(now)).padStart(2,'0'))return null;
    return {startedAt,dueDay};
}
