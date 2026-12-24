// CMS dates are month/year strings (e.g. Dec 2026); ISO dates are also accepted.
// Unrecognized or missing dates sort last. Stable sorting retains tie order.
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
export function projectDateKey(value) {
    const date = String(value ?? '').trim();
    const monthYear = /^([a-z]+)\.?\s+(\d{4})$/i.exec(date);
    if (monthYear) {
        const month = months.indexOf(monthYear[1].slice(0, 3).toLowerCase());
        if (month >= 0) return Number(monthYear[2]) * 12 + month;
    }
    const iso = /^(\d{4})-(0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/.exec(date);
    if (iso) return Number(iso[1]) * 12 + Number(iso[2]) - 1;
    if (/^\d{4}$/.test(date)) return Number(date) * 12;
    return -1;
}
export function newestProjectsFirst(projects) {
    return [...projects].sort((a, b) => projectDateKey(b.date) - projectDateKey(a.date));
}
