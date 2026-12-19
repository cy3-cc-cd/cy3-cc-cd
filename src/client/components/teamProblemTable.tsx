import type { FC } from "hono/jsx";
import { t } from "../i18n";
import { Time } from "./time";
import { User } from "./user";
import { ProblemName } from "./problemName";
import { FetchLink } from "./button";

export const TeamProblemTable: FC<{ teamId: number, problems: { id: number, title: string, created_at: string, user: import("../../types").userInfo }[], owned: boolean, onChanged: () => void }> = ({ teamId, problems, owned, onChanged }) => <table>
	<thead>
		<tr>
			<th>{t('problem.name')}</th>
			<th>{t('creator')}</th>
			<th>{t('createdAt')}</th>
			<th>{t('action')}</th>
		</tr>
	</thead>
	<tbody>
		{problems.map(problem => <tr key={problem.id}>
			<td><ProblemName problem={problem} /></td>
			<td><User user={problem.user} /></td>
			<td><Time time={problem.created_at} /></td>
			<td>{owned ? <FetchLink href='/api/team/problem/remove' method='post' arg={{ team_id: teamId, pid: problem.id }} onSuccess={onChanged}>{t('team.removeProblem')}</FetchLink> : null}</td>
		</tr>)}
	</tbody>
</table>;
