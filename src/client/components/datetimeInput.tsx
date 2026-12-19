import { useState, type CSSProperties, type FC } from "hono/jsx";

export const DatetimeInput: FC<{ name?: string | undefined, style?: string | CSSProperties | undefined, value?: string | null | undefined }> = ({ name, style, value }) => {
	const currentValue = value ? new Date(value + 'Z') : null;
	const [year, setYear] = useState<number | null>(currentValue?.getFullYear() ?? null);
	const [month, setMonth] = useState<number | null>(currentValue ? currentValue.getMonth() + 1 : null);
	const [date, setDate] = useState<number | null>(currentValue?.getDate() ?? null);
	const [hour, setHour] = useState<number | null>(currentValue?.getHours() ?? null);
	const [minute, setMinute] = useState<number | null>(currentValue?.getMonth() ?? null);
	const [second, setSecond] = useState<number | null>(currentValue?.getSeconds() ?? null);
	return <>
		<input type='hidden' name={name} value={year && month && date && hour && minute && second ? new Date(year, month - 1, date, hour, minute, second, 0).toISOString().replace('T', ' ').replace(/\.\d\d\dZ/, '') : undefined} />
		<span style={style} class='input'>
			<i class='fa-solid fa-calendar'></i>
			<input class='unstyled-input' type='number' value={year ?? undefined} style={{ width: '50px' }} onInput={e => setYear(parseInt((e.target as HTMLInputElement).value))} />
			-
			<input class='unstyled-input' type='number' value={month ?? undefined} style={{ width: '30px' }} onInput={e => setMonth(parseInt((e.target as HTMLInputElement).value))} min={1} max={12} />
			-
			<input class='unstyled-input' type='number' value={date ?? undefined} style={{ width: '30px' }} onInput={e => setDate(parseInt((e.target as HTMLInputElement).value))} min={1} max={!year || !month || [1, 3, 5, 7, 8, 10, 12].includes(month) ? 31 : month === 2 ? year % 4 === 0 && (year % 100 || year % 400 === 0) ? 29 : 28 : 30} />
			<i class='fa-solid fa-clock'></i>
			<input class='unstyled-input' type='number' value={hour ?? undefined} style={{ width: '30px' }} onInput={e => setHour(parseInt((e.target as HTMLInputElement).value))} min={1} max={23} />
			:
			<input class='unstyled-input' type='number' value={minute ?? undefined} style={{ width: '30px' }} onInput={e => setMinute(parseInt((e.target as HTMLInputElement).value))} min={1} max={59} />
			:
			<input class='unstyled-input' type='number' value={second ?? undefined} style={{ width: '30px' }} onInput={e => setSecond(parseInt((e.target as HTMLInputElement).value))} min={1} max={59} />
		</span>
	</>;
};