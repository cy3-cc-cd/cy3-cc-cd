import type { FC } from "hono/jsx";
import type { teamMemberInfo } from "../../routes/api/team";
import { t } from "../i18n";
import { Time } from "./time";
import { User } from "./user";
import { FetchLink } from "./button";

export const TeamMemberTable: FC<{ teamId: number, members: teamMemberInfo[], owned: boolean, ownerId: number, currentUserId: number | undefined, onChanged: () => void }> = ({ teamId, members, owned, ownerId, currentUserId, onChanged }) => <table>
	<thead>
		<tr>
			<th>{t('user.user')}</th>
			<th>{t('team.joinedAt')}</th>
			<th>{t('action')}</th>
		</tr>
	</thead>
	<tbody>
		{members.map(member => <tr key={member.id}>
			<td><User user={member.user} /></td>
			<td><Time time={member.joined_at} /></td>
			<td>{(owned && member.uid !== ownerId) || currentUserId === member.uid && member.uid !== ownerId
				? <FetchLink href='/api/team/member/remove' method='post' arg={{ team_id: teamId, uid: member.uid }} onSuccess={onChanged}>{member.uid === currentUserId ? t('team.leaveTeam') : t('team.removeMember')}</FetchLink>
				: null}</td>
		</tr>)}
	</tbody>
</table>;
