export function todayIn(timeZone: string, now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

export function timeIn(timeZone: string, now = new Date()): string {
	return new Intl.DateTimeFormat('en-GB', {
		timeZone,
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(now);
}

export function isValidTimeZone(tz: string): boolean {
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}

export function isIsoDate(s: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
	const d = new Date(s + 'T00:00:00Z');
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(date: string, days: number): string {
	const d = new Date(date + 'T00:00:00Z');
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}

export function weekRange(date: string): { from: string; to: string } {
	const dow = new Date(date + 'T00:00:00Z').getUTCDay();
	const from = addDays(date, -((dow + 6) % 7));
	return { from, to: addDays(from, 6) };
}

export function monthRange(date: string): { from: string; to: string } {
	const from = date.slice(0, 8) + '01';
	const next = new Date(from + 'T00:00:00Z');
	next.setUTCMonth(next.getUTCMonth() + 1);
	return { from, to: addDays(next.toISOString().slice(0, 10), -1) };
}

export function eachDay(from: string, to: string): string[] {
	const out: string[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
	return out;
}

export function isoWeekday(date: string): number {
	return ((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1;
}

export const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
