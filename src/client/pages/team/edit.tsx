import { useParams, navigate } from "@w3cj/ruta";
import { useEffect, useState } from "hono/jsx";
import type { teamInfo } from "../../../routes/api/team";
import { Card } from "../../components/card";
import { Form, FormInput, FormMdEditor } from "../../components/form";
import { t, tString } from "../../i18n";
import { setTitle } from "../../utils/setTitle";
import { ErrorPage } from "../error";

export const TeamEdit = () => {
	const id = parseInt(useParams<'/team/:id/edit'>().id || '0');
	const [data, setData] = useState<{ success: false, message: string } | { success: true, team: teamInfo, owned: boolean } | null>(null);
	useEffect(() => {
		let cancelled = false;
		(async () => {
			const result = await (await fetch(`/api/team/detail/${id}`)).json<{ success: false, message: string } | { success: true, team: teamInfo, owned: boolean }>();
			if (!cancelled) {
				setData(result);
			}
		})();
		return () => cancelled = true;
	}, [id]);
	if (!data) {
		setTitle(tString('loading'));
		return <Card>{t('loading')}</Card>;
	}
	if (!data.success) {
		return <ErrorPage msg={data.message} />;
	}
	if (!data.owned) {
		return <ErrorPage msg={t('error.accessDenied')} />;
	}
	setTitle(tString('team.edit') + ' - ' + data.team.name);
	return <Card>
		<h1>{t('team.edit')}</h1>
		<Form action='/api/team/edit' method='post' onSuccess={() => navigate('/team/' + id)}>
			<input type='hidden' name='team_id' value={id} />
			<FormInput id='name' name='name' label={t('team.teamName')} value={data.team.name} required type='text' />
			<FormMdEditor id='description' name='description' label={t('team.description')} height='200px' initialCode={data.team.description} />
			<button type='submit'>{t('save')}</button>
		</Form>
	</Card>;
};
