import type { FC } from "hono/jsx";
import type { teamBasicInfo } from "../../routes/api/team";
import { t } from "../i18n";
import { Time } from "./time";
import { User } from "./user";
import { A } from "./a";

export const TeamListTable: FC<{ teams: teamBasicInfo[] }> = ({ teams }) => <table>
	<thead>
		<tr>
			<th>{t('team.teamName')}</th>
			<th>{t('team.creator')}</th>
			<th>{t('team.memberCount')}</th>
			<th>{t('team.problemCount')}</th>
			<th>{t('createdAt')}</th>
		</tr>
	</thead>
	<tbody>
		{teams.map(team => <tr key={team.id}>
			<td><A href={`/team/${team.id}`}><strong>{team.name}</strong></A></td>
			<td><User user={team.user} /></td>
			<td>{team.memberCount}</td>
			<td>{team.problemCount}</td>
			<td><Time time={team.created_at} /></td>
		</tr>)}
	</tbody>
</table>;
