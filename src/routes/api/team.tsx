import { Hono } from "hono";
import type { AppEnv, userInfo } from "../../types";
import { accessDenied, loginRequired, missingParams, muted, notFound, titleRequired } from "../errorPages";
import { permissionSpeak } from "../../settings";
import { userInfoDatas, userQuery } from "./user";

export type teamBasicInfo = {
	id: number,
	name: string,
	uid: number,
	created_at: string,
	user: userInfo,
	memberCount: number,
	problemCount: number
};
export type teamInfo = teamBasicInfo & { description: string };
export type teamMemberInfo = {
	id: number,
	team_id: number,
	uid: number,
	joined_at: string,
	user: userInfo
};

const app = new Hono<AppEnv>();

app.get('/list', async c => {
	const { page: page_, perpage } = c.get('reqBody');
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	return c.json({
		teams: ((await c.env.db.prepare(`
			SELECT
				t.id, t.name, t.uid, t.created_at,
				json_object (
					${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
				) AS user,
				(SELECT COUNT(*) FROM team_member tm WHERE tm.team_id = t.id) AS memberCount,
				(SELECT COUNT(*) FROM team_problem tp WHERE tp.team_id = t.id) AS problemCount
			FROM team t
			JOIN users u ON t.uid = u.id
			ORDER BY t.created_at DESC
			LIMIT ?
			OFFSET ?
		`).bind(perPage, perPage * (page - 1)).all<{ user: string, [attr: string]: unknown }>()).results).map(({ user, ...attr }) => ({ user: JSON.parse(user), ...attr })),
		total: (await c.env.db.prepare('SELECT COUNT(*) as total FROM team').first<{ total: number }>())?.total
	});
});
app.get('/detail/:id{\\d+}', async c => {
	const id = parseInt(c.req.param('id')), currentUser = c.get('currentUser');
	const team = await c.env.db.prepare(`
		SELECT
			t.id, t.name, t.description, t.uid, t.created_at,
			json_object (
				${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
			) AS user,
			(SELECT COUNT(*) FROM team_member tm WHERE tm.team_id = t.id) AS memberCount,
			(SELECT COUNT(*) FROM team_problem tp WHERE tp.team_id = t.id) AS problemCount
		FROM team t
		JOIN users u ON t.uid = u.id
		WHERE t.id = ?
	`).bind(id).first<{ user: string, id: number, uid: number, name: string, description: string, created_at: string, memberCount: number, problemCount: number }>();
	if (!team) {
		return notFound(c);
	}
	return c.json({
		team: { ...team, user: JSON.parse(team.user) },
		owned: !!currentUser && (currentUser.id === team.uid || currentUser.id === 1),
		joined: !!currentUser && !!(await c.env.db.prepare('SELECT 1 FROM team_member WHERE team_id = ? AND uid = ?').bind(id, currentUser.id).first())
	});
});
app.get('/members/:id{\\d+}', async c => {
	const id = parseInt(c.req.param('id')), { page: page_, perpage } = c.get('reqBody');
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	return c.json({
		members: ((await c.env.db.prepare(`
			SELECT
				tm.id, tm.team_id, tm.uid, tm.joined_at,
				json_object (
					${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
				) AS user
			FROM team_member tm
			JOIN users u ON tm.uid = u.id
			WHERE tm.team_id = ?
			ORDER BY tm.joined_at
			LIMIT ?
			OFFSET ?
		`).bind(id, perPage, perPage * (page - 1)).all<{ user: string, [attr: string]: unknown }>()).results).map(({ user, ...attr }) => ({ user: JSON.parse(user), ...attr })),
		total: (await c.env.db.prepare('SELECT COUNT(*) as total FROM team_member WHERE team_id = ?').bind(id).first<{ total: number }>())?.total
	});
});
app.get('/problems/:id{\\d+}', async c => {
	const id = parseInt(c.req.param('id')), { page: page_, perpage } = c.get('reqBody');
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	return c.json({
		problems: ((await c.env.db.prepare(`
			SELECT
				p.id, p.title, p.created_at,
				json_object (
					${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
				) AS user
			FROM team_problem tp
			JOIN problem p ON tp.pid = p.id
			JOIN users u ON p.uid = u.id
			WHERE tp.team_id = ?
			ORDER BY tp.added_at DESC
			LIMIT ?
			OFFSET ?
		`).bind(id, perPage, perPage * (page - 1)).all<{ user: string, [attr: string]: unknown }>()).results).map(({ user, ...attr }) => ({ user: JSON.parse(user), ...attr })),
		total: (await c.env.db.prepare('SELECT COUNT(*) as total FROM team_problem WHERE team_id = ?').bind(id).first<{ total: number }>())?.total
	});
});
app.post('/post', async c => {
	const currentUser = c.get('currentUser'), { name, description } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!(currentUser.permission & permissionSpeak)) {
		return muted(c);
	}
	if (!name) {
		return titleRequired(c);
	}
	const id = (await c.env.db.prepare('INSERT INTO team (uid, name, description) VALUES (?, ?, ?) RETURNING id')
		.bind(currentUser.id, name, description || '').first<{ id: number }>())?.id;
	await c.env.db.prepare('INSERT INTO team_member (team_id, uid) VALUES (?, ?)').bind(id, currentUser.id).run();
	return c.json({ success: true, id });
});
app.post('/edit', async c => {
	const currentUser = c.get('currentUser'), { team_id, name, description } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id || !name) {
		return titleRequired(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid) {
		return accessDenied(c);
	}
	await c.env.db.prepare('UPDATE team SET name = ?, description = ? WHERE id = ?').bind(name, description || '', team_id).run();
	return c.json({ success: true });
});
app.delete('/delete', async c => {
	const currentUser = c.get('currentUser'), { team_id } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id) {
		return notFound(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid) {
		return accessDenied(c);
	}
	await c.env.db.batch([
		c.env.db.prepare('DELETE FROM team_problem WHERE team_id = ?').bind(team_id),
		c.env.db.prepare('DELETE FROM team_member WHERE team_id = ?').bind(team_id),
		c.env.db.prepare('DELETE FROM team WHERE id = ?').bind(team_id)
	]);
	return c.json({ success: true });
});
app.post('/member/add', async c => {
	const currentUser = c.get('currentUser'), { team_id, uid } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id || !uid) {
		return missingParams(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid) {
		return accessDenied(c);
	}
	if (!await userQuery(parseInt(uid), c)) {
		return notFound(c);
	}
	await c.env.db.prepare('INSERT OR IGNORE INTO team_member (team_id, uid) VALUES (?, ?)').bind(team_id, parseInt(uid)).run();
	return c.json({ success: true });
});
app.post('/member/remove', async c => {
	const currentUser = c.get('currentUser'), { team_id, uid } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id || !uid) {
		return missingParams(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid && currentUser.id !== parseInt(uid)) {
		return accessDenied(c);
	}
	if (team.uid === parseInt(uid)) {
		return accessDenied(c);
	}
	await c.env.db.prepare('DELETE FROM team_member WHERE team_id = ? AND uid = ?').bind(team_id, parseInt(uid)).run();
	return c.json({ success: true });
});
app.post('/problem/add', async c => {
	const currentUser = c.get('currentUser'), { team_id, pid } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id || !pid) {
		return missingParams(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid) {
		return accessDenied(c);
	}
	if (!await c.env.db.prepare('SELECT id FROM problem WHERE id = ?').bind(pid).first()) {
		return notFound(c);
	}
	await c.env.db.prepare('INSERT OR IGNORE INTO team_problem (team_id, pid) VALUES (?, ?)').bind(team_id, pid).run();
	return c.json({ success: true });
});
app.post('/problem/remove', async c => {
	const currentUser = c.get('currentUser'), { team_id, pid } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!team_id || !pid) {
		return missingParams(c);
	}
	const team = await c.env.db.prepare('SELECT uid FROM team WHERE id = ?').bind(team_id).first<{ uid: number }>();
	if (!team) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== team.uid) {
		return accessDenied(c);
	}
	await c.env.db.prepare('DELETE FROM team_problem WHERE team_id = ? AND pid = ?').bind(team_id, pid).run();
	return c.json({ success: true });
});
export default app;
