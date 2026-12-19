import { useParams } from "@w3cj/ruta";
import { useEffect, useState } from "hono/jsx";
import type { userInfo } from "../../../types";
import type { teamInfo, teamMemberInfo } from "../../../routes/api/team";
import { Card } from "../../components/card";
import { t, tString } from "../../i18n";
import { User } from "../../components/user";
import { ErrorPage } from "../error";
import { setTitle } from "../../utils/setTitle";
import { useCurrentUser } from "../../utils/currentUser";
import { SidebarLayout } from "../../components/layout/sidebar";
import { InfoList } from "../../components/infoList";
import { A } from "../../components/a";
import { DeleteLink } from "../../components/button";
import { MdRender } from "../../components/md/renderer";
import { Form, FormInput, FormUserSearch } from "../../components/form";
import { TeamMemberTable } from "../../components/teamMemberTable";
import { TeamProblemTable } from "../../components/teamProblemTable";

type TeamDetailData = {
	success: false,
	message: string
} | {
	success: true,
	team: teamInfo,
	owned: boolean,
	joined: boolean
};

type MemberData = { members: teamMemberInfo[], total: number };
type ProblemData = { problems: { id: number, title: string, created_at: string, user: userInfo }[], total: number };

export const TeamDetail = () => {
	const id = parseInt(useParams<'/team/:id'>().id || '0'), currentUser = useCurrentUser();
	const [data, setData] = useState<TeamDetailData | null>(null);
	const [memberData, setMemberData] = useState<MemberData>({ members: [], total: 0 });
	const [problemData, setProblemData] = useState<ProblemData>({ problems: [], total: 0 });
	const loadData = () => {
		(async () => {
			setData(await (await fetch(`/api/team/detail/${id}`)).json<TeamDetailData>());
		})();
	};
	const loadMembers = () => {
		(async () => {
			setMemberData(await (await fetch(`/api/team/members/${id}?perpage=20`)).json<MemberData>());
		})();
	};
	const loadProblems = () => {
		(async () => {
			setProblemData(await (await fetch(`/api/team/problems/${id}?perpage=20`)).json<ProblemData>());
		})();
	};
	useEffect(() => {
		loadData();
		loadMembers();
		loadProblems();
	}, [id]);
	if (!data) {
		setTitle(tString('loading'));
		return <Card>{t('loading')}</Card>;
	}
	if (!data.success) {
		return <ErrorPage msg={data.message} />;
	}
	setTitle(data.team.name);
	return <>
		<Card><h1>{data.team.name}</h1></Card>
		<SidebarLayout sidebar={<Card>
			<InfoList items={[
				{ label: t('team.creator'), value: <User user={data.team.user} /> },
				{ label: t('team.memberCount'), value: data.team.memberCount.toString() },
				{ label: t('team.problemCount'), value: data.team.problemCount.toString() },
				{ label: t('createdAt'), value: data.team.created_at }
			]} />
			{data.owned ? <>
				<p><A href={`/team/${data.team.id}/edit`}>{t('team.edit')}</A></p>
				<p><DeleteLink href='/api/team/delete' arg={{ team_id: data.team.id.toString() }} redirect='/team' /></p>
			</> : null}
		</Card>}><Card><MdRender markdown={data.team.description} /></Card></SidebarLayout>
		<Card>
			<h2>{t('team.members')}</h2>
			{memberData.members.length ? <TeamMemberTable teamId={data.team.id} members={memberData.members} owned={data.owned} ownerId={data.team.uid} currentUserId={currentUser?.id} onChanged={() => { loadMembers(); loadData(); }} /> : <h3 style={{ textAlign: 'center' }}>{t('team.noMembers')}</h3>}
			{data.owned ? <Form action='/api/team/member/add' method='post' onSuccess={() => { loadMembers(); loadData(); }}>
				<input type='hidden' name='team_id' value={data.team.id} />
				<FormUserSearch name='uid' label={t('team.addMember')} required />
				<button type='submit'>{t('team.addMember')}</button>
			</Form> : null}
		</Card>
		<Card>
			<h2>{t('team.problems')}</h2>
			{problemData.problems.length ? <TeamProblemTable teamId={data.team.id} problems={problemData.problems} owned={data.owned} onChanged={() => { loadProblems(); loadData(); }} /> : <h3 style={{ textAlign: 'center' }}>{t('team.noProblems')}</h3>}
			{data.owned ? <Form action='/api/team/problem/add' method='post' onSuccess={() => { loadProblems(); loadData(); }}>
				<input type='hidden' name='team_id' value={data.team.id} />
				<FormInput name='pid' label={t('problem.id')} type='number' required />
				<button type='submit'>{t('team.addProblem')}</button>
			</Form> : null}
		</Card>
	</>;
};
