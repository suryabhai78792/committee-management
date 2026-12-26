const ist=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric'});
const calendar=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'});

export const collectionStart=day=>[5,10,15,20,25].includes(day)?Math.max(1,day-5):day-4;

export function paymentWindow(dueAt){
    if(!dueAt)return null;
    const due=new Date(dueAt);
    if(!Number.isFinite(due.getTime()))return null;
    // Subtract calendar days from the IST wall date, independent of device time zone.
    const end=ist.format(due);
    const [day,month,year]=end.split('/').map(Number);
    const start=calendar.format(new Date(Date.UTC(year,month-1,collectionStart(day))));
    return (start.slice(2)===end.slice(2)?start.slice(0,2):start)+'..'+end;
}
