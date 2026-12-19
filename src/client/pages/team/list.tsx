import { useEffect, useState } from "hono/jsx";
import { subscribeUrlChange } from "../../utils/urlSearch";
import { t, tString } from "../../i18n";
import { Card } from "../../components/card";
import { TeamListTable } from "../../components/teamListTable";
import { Pages } from "../../components/pages";
import { setTitle } from "../../utils/setTitle";
import { A } from "../../components/a";
import type { teamBasicInfo } from "../../../routes/api/team";

export const TeamList = () => {
	const [search, setSearch] = useState(location.search);
	useEffect(subscribeUrlChange(setSearch), []);
	const searchParams = new URLSearchParams(search);
	const page = Math.max(parseInt(searchParams.get('page') || '1') || 1, 1);
	const [teams, setTeams] = useState<{ teams: teamBasicInfo[], total: number } | null>(null);
	useEffect(() => {
		let cancelled = false;
		(async () => {
			const data = await (await fetch(`/api/team/list?perpage=20&page=${page}`)).json<{ teams: teamBasicInfo[], total: number }>();
			if (!cancelled) {
				setTeams(data);
			}
		})();
		return () => cancelled = true;
	}, [page]);
	if (!teams) {
		setTitle(tString('loading') + ' - ' + tString('team.list'));
		return <Card>
			<h1>{t('team.list')}</h1>
			<p><A href='/team/post'>{t('team.post')}</A></p>
			{t('loading')}
		</Card>;
	}
	setTitle(tString('team.list'));
	return <Card>
		<h1>{t('team.list')}</h1>
		<p><A href='/team/post'>{t('team.post')}</A></p>
		{teams.teams.length ? <TeamListTable teams={teams.teams} /> : <h2 style={{ textAlign: 'center' }}>{t('team.noTeams')}</h2>}
		<Pages currentPage={page} totalPage={Math.ceil(teams.total / 20)} />
	</Card>;
};
