import { useEffect, useState } from "hono/jsx";
import { Card } from "../../components/card";
import { t, tString } from "../../i18n";
import { setTitle } from "../../utils/setTitle";
import { subscribeUrlChange } from "../../utils/urlSearch";
import type { userInfo } from "../../../types";
import { Pages } from "../../components/pages";
import { User } from "../../components/user";
import { Time } from "../../components/time";
import { Form, FormDatetimeInput, FormInput, FormSelect, FormUserSearch } from "../../components/form";

export const AdminAccessLog = () => {
	const [search, setSearch] = useState(location.search);
	useEffect(subscribeUrlChange(setSearch), []);
	const searchParams = new URLSearchParams(search);
	const time_start = searchParams.get('time_start');
	const time_end = searchParams.get('time_end');
	const uid = Math.max(parseInt(searchParams.get('uid') || '0') || 0, 0) ?? null;
	const ip = searchParams.get('ip');
	const method = searchParams.get('method');
	const path = searchParams.get('path');
	const page = Math.max(parseInt(searchParams.get('page') || '1') || 1, 1);
	const [data, setData] = useState<{
		log: {
			created_at: string;
			user: userInfo | null;
			ip: string | null;
			method: string;
			path: string;
		}[];
		total: number;
	} | null>(null);
	useEffect(() => {
		let cancelled = false;
		const url = new URL('/api/admin/access-log', location.href);
		url.search = search;
		(async () => {
			const dat = await (await fetch(url.toString())).json<{
				log: {
					created_at: string;
					user: userInfo | null;
					ip: string | null;
					method: string;
					path: string;
				}[];
				total: number;
			}>();
			if (!cancelled) {
				setData(dat);
			}
		})();
		return () => cancelled = true;
	}, [time_start, time_end, uid, ip, method, path, page]);
	setTitle(tString('admin.accessLog'));
	return <Card>
		<h1>{t('admin.accessLog')}</h1>
		<Form action='' method='get'>
			<FormDatetimeInput name='time_start' label={t('timeStart')} value={time_start} />
			<FormDatetimeInput name='time_end' label={t('timeEnd')} value={time_end} />
			<FormUserSearch name='uid' label={t('user.user')} value={uid} />
			<FormInput type='text' name='ip' label={t('http.ip')} value={ip ?? ''} />
			<FormSelect options={[
				{ label: t('none'), value: '', selected: !method },
				{ label: 'GET', value: 'GET', selected: method === 'GET' },
				{ label: 'POST', value: 'POST', selected: method === 'POST' },
				{ label: 'PUT', value: 'PUT', selected: method === 'PUT' },
				{ label: 'DELETE', value: 'DELETE', selected: method === 'DELETE' },
			]} name='method' label={t('http.method')} />
			<button type='submit'>{t('filter')}</button>
		</Form>
		{data ? <>
			<table>
				<thead><tr>
					<th>{t('user.user')}</th>
					<th>{t('http.ip')}</th>
					<th>{t('http.method')}</th>
					<th>{t('http.path')}</th>
					<th>{t('createdAt')}</th>
				</tr></thead>
				<tbody>{data.log.map(log => <tr key={log}>
					<td>{log.user ? <User user={log.user} /> : t('guest')}</td>
					<td>{log.ip}</td>
					<td>{log.method}</td>
					<td><a href={log.path}>{log.path}</a></td>
					<td><Time time={log.created_at} /></td>
				</tr>)}</tbody>
			</table>
			<Pages currentPage={page} totalPage={Math.ceil(data.total / 20)} />
		</> : <p>{t('loading')}</p>}
	</Card>;
};