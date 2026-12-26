// Calendar position is assigned before filtering. Totals use the original year.
export function reportMonths(report,loan){
    return report?.annual.flatMap((row,i)=>{
        const activity=report.activity?.[i];
        if(activity?.beforeStart)return [];
        if(activity && !(loan?activity.loan:activity.posted))return [];
        return [{...row,calendarMonth:i+1}];
    });
}
