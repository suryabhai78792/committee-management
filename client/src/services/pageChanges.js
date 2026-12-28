// Only invalidate dependencies. Hints never supply values to the financial views.
const affected={
    corrections:['corrections','bulletins'],
    correctionPosted:['corrections','bulletins','summary','deposits','members/','loans','history','committee/expenses'],
    bulletins:['bulletins'],
    notifications:['bulletins','notifications'],
    members:['members','summary','history','loans','corrections','bulletins','deposits'],
    deposits:['deposits','members/','summary','history','loans'],
    loans:['loans','members/','summary','history'],
    interest:['interest','members/','summary','history','loans','deposits'],
    // Monthly assessment persistence stores the same projection already returned by ledger().
    // It has no independent page data or financial change hint.
    committee:['committee','summary','loans','history','members/','bulletins']
};

export function resourceFor(path,applied=false){
    if(path.startsWith('/corrections/') && applied)return 'correctionPosted';
    return path.split('/')[1];
}

export function invalidatePages(client,scope,event,pending){
    for(const q of client.getQueryCache().findAll({queryKey:scope})){
        if(!matchesChange(q.queryKey,event))continue;
        // Also cancel inactive preloads. An obsolete success must not clear a later invalidation.
        if(q.state.fetchStatus==='fetching')void q.cancel({revert:true});
        q.invalidate();
        if(q.isActive())pending.add(q);
    }
}

export function matchesChange([,,,,,,path,params],event){
    if(!event)return true;
    if(!Object.hasOwn(affected,event.resource))return false;
    if(path==='/bulletins'&&params?.history==='1'&&['deposits','loans'].includes(event.resource))return true;
    if(path==='/deposits' && event.period &&
        (params.year!==event.period.year || params.month!==event.period.month))return false;
    return affected[event.resource].some(key=>path==='/'+key || path.startsWith('/'+key.replace(/\/$/,'')+'/'));
}

export function acceptChange(seen,event,committee){
    if(event?.committeeId!==committee || typeof event.eventId!=='string' || !event.eventId ||
        seen.has(event.eventId) || !Object.hasOwn(affected,event.resource))return false;
    seen.add(event.eventId);
    if(seen.size>256)seen.delete(seen.values().next().value);
    return true;
}
