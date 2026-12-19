import { navigate } from "@w3cj/ruta";
import { enableEmailVerify } from "../../../settings";
import { Card } from "../../components/card";
import { Form, FormInput, FormMdEditor } from "../../components/form";
import { useCurrentUser, useCurrentUserEmail } from "../../utils/currentUser";
import { t, tString } from "../../i18n";
import { setTitle } from "../../utils/setTitle";
import { EmailVerifyRequired, LoginRequired } from "../error";

export const TeamPost = () => {
	const currentUser = useCurrentUser();
	if (!currentUser) {
		return <LoginRequired />;
	}
	if (enableEmailVerify && !useCurrentUserEmail()) {
		return <EmailVerifyRequired />;
	}
	setTitle(tString('team.post'));
	return <Card>
		<h1>{t('team.post')}</h1>
		<Form action='/api/team/post' method='post' onSuccess={data => navigate('/team/' + data.id)}>
			<FormInput id='name' name='name' label={t('team.teamName')} required type='text' />
			<FormMdEditor id='description' name='description' label={t('team.description')} height='200px' />
			<button type='submit'>{t('team.post')}</button>
		</Form>
	</Card>;
};
