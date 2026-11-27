import { getLunarDate, formatLunarDate } from '../src/lib/lunar';

const d = new Date('2026-05-02');
const lunar = getLunarDate(d.getDate(), d.getMonth() + 1, d.getFullYear());
console.log(`Solar: ${d.toLocaleDateString('en-GB')}`);
console.log(`Lunar: ${formatLunarDate(lunar)}`);
