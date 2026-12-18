export const sections = ['Pending', 'Sent', 'Delivered', 'Read', 'Failed'];

export function recipientGroups(rows) {
    const groups = Object.fromEntries(sections.map(name => [name, []]));
    for (const row of rows || []) {
        const status = row.readAt ? 'Read' : row.deliveredAt ? 'Delivered' : 'Sent';
        groups[status].push(row);
    }
    return groups;
}

export function initials(name) {
    return (name || '?').trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
}

export function permissions(selected) {
    const one = selected.length === 1 && selected[0];
    const mutable = row => row.mine && !row.local && !row.deletedAt;
    return {
        reply: !!one && !one.local && !one.deletedAt,
        edit: !!one && mutable(one),
        remove: selected.length > 0 && selected.every(mutable),
        info: !!one && one.mine
    };
}
