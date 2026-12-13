import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
const B = 'http://localhost:3100', OUT = process.argv[2];
const base = process.env.FONT_DIR || '/tmp/fonts/node_modules/pretendard/dist/web/variable/';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul' });
await ctx.route('**/pretendard@v1.3.9/dist/web/variable/**', (r) => {
  const f = base + r.request().url().split('/dist/web/variable/')[1].replace('.min.css', '.css');
  r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.css') ? 'text/css' : 'font/woff2' });
});
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('PAGEERR', e.message));
const R = []; let d0;
const log = (name, okv, info = '') => { R.push(`${okv ? 'PASS' : 'FAIL'} ${name} ${info}`); console.log(okv ? 'PASS' : 'FAIL', name, info); };
// 테스트 날짜 = 서버 기준 오늘(KST). 데모 시드는 지난 날짜에만 기록이 있어서 오늘은 빈 하루
const D = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const D2 = new Date(Date.now() + 33 * 3600e3).toISOString().slice(0, 10);
const utc = (hm) => new Date(`${D}T${hm}:00+09:00`).toISOString().slice(0, 16);
const clock = async (t) => { await p.request.post(B + '/api/demo/clock', { data: { at: `${D}T${t}+09:00` } }); };
const go = async (t) => { await clock(t); await p.reload(); await p.waitForTimeout(1200); };
const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png` }); };
const me = async () => (await (await p.request.get(B + '/api/me')).json());
const btn = () => p.locator('.timer-card .main-btn').first();
const slotStat = async (i) => (await p.locator('button.slot').nth(i).locator('.stat').innerText()).replace(/\n/g, ' ');

await clock('07:50:00');
await p.goto(B + '/'); await p.getByRole('button', { name: /박서연/ }).click();
for (const k of '1234') await p.locator('.pinpad button', { hasText: new RegExp(`^${k}$`) }).click();
await p.waitForURL(/\/s/); await p.goto(B + '/s/today'); await p.waitForTimeout(800);
await p.locator('.modal textarea').fill('수학 3단원, 영어 2강'); await p.getByRole('button', { name: '오늘 시작' }).click(); await p.waitForTimeout(800);

// 1 등원이 이른 경우
let t = await btn().innerText(); log('07:50 시작 버튼 잠김', (await btn().isDisabled()) && t.includes('08:00'), t);
await shot('qa01_0750_시작전');
// 1b 5분 전 미리 켜기: 시간은 08:00부터
await go('07:56:00'); t = await btn().innerText(); log('07:56 미리 켜기 가능', !(await btn().isDisabled()) && t.includes('미리 켜기'), t);
await btn().click(); await p.waitForTimeout(900);
d0 = await me(); log('미리 켜도 08:00부터 쌓임', d0.running?.started_at?.startsWith(utc('08:00')), d0.running?.started_at);
await shot('qa01b_미리켜기');
await p.getByRole('button', { name: /시작 취소/ }).click(); await p.getByRole('button', { name: /이번 시작 지우기/ }).click(); await p.waitForTimeout(800);
// 2 계획 없이 08:05 시작
await go('08:05:00'); t = await btn().innerText(); log('08:05 계획 없이도 시작 버튼', !(await btn().isDisabled()) && t.includes('자습 1'), t);
await btn().click(); await p.waitForTimeout(1000);
let d = await me(); log('지금 칸(1)으로 시작', d.running?.slot === 1);
// 3 잘못 누름 → 시작 취소
await p.getByRole('button', { name: /시작 취소/ }).click(); await shot('qa02_시작취소_확인');
await p.getByRole('button', { name: /이번 시작 지우기/ }).click(); await p.waitForTimeout(900);
d = await me(); log('시작 취소하면 기록 없음', !d.running && d.slots[0].summary.count === 0);
// 4 두 번 연속 누르기
await p.request.post(B + '/api/timer/start', { data: {} }); await p.request.post(B + '/api/timer/start', { data: {} });
d = await me(); log('두 번 눌러도 기록 1개', d.slots[0].sessions.length === 1, `n=${d.slots[0].sessions.length}`);
await p.reload(); await p.waitForTimeout(800);
// 5 잘못 끔 → 계속 공부
await go('08:20:00');
await p.getByRole('button', { name: /공부 끝/ }).click(); await p.waitForTimeout(900);
await shot('qa03_잘못끔_되돌리기');
await p.getByRole('button', { name: /계속 공부하기/ }).click(); await p.waitForTimeout(900);
d = await me(); log('끝 되돌리면 같은 기록이 다시 켜짐', d.running && d.slots[0].sessions.length === 1);
// 6 새로고침(태블릿 화면 꺼짐) 후에도 이어짐
await go('08:30:00'); t = await p.locator('.timer-card svg text').first().textContent(); log('새로고침 후 이어짐 (~25분)', /^2[45]:/.test(t), t);
// 7 칸 끝 자동 종료
await go('08:49:52'); await p.waitForTimeout(12000);
const modal = await p.locator('.modal').innerText().catch(() => '');
log('08:50 자동 종료 + 완성도 질문', modal.includes('자동으로 멈췄어요'), '');
await shot('qa04_자동종료');
d = await me(); const s1 = d.slots[0].sessions[0]; log('자동 종료 시각 08:50, 약 45분 인정', s1.ended_at?.startsWith(utc('08:50')) && Math.abs(s1.seconds - 2700) < 15, `${s1.ended_at} ${s1.seconds}`);
await p.locator('.comp button', { hasText: '80%' }).click(); await p.waitForTimeout(600);
// 8 쉬는 시간
await go('08:53:00'); t = await btn().innerText(); log('08:53 쉬는 시간엔 시작 잠김 + 남은 시간', (await btn().isDisabled()) && t.includes('09:00'), t);
await shot('qa05_쉬는시간');
// 9 끝난 칸 과목 나중에 적기 → 과목별에 반영
await p.locator('button.slot').nth(0).click();
await p.locator('.modal button', { hasText: / 수학$/ }).click(); await p.locator('.modal button', { hasText: /^저장$/ }).click(); await p.waitForTimeout(800);
t = await p.locator('.today-top .card').nth(1).innerText(); log('끝난 칸 과목 고치면 과목별 시간 반영', t.includes('수학') && /4[45]분/.test(t), t.split('\n').slice(0, 3).join('|'));
await p.locator('button.slot').nth(0).click(); await p.waitForTimeout(300); await shot('qa05b_완성도고치기');
await p.locator('.modal .comp button', { hasText: '40%' }).click(); await p.waitForTimeout(800);
d = await me(); log('잘못 고른 완성도 고치기', d.slots[0].sessions[0].completion === 40);
// 10 끄지 않고 점심 → 10:50 자동 종료
await go('10:30:00'); await btn().click(); await p.waitForTimeout(800);
await go('12:20:00'); await p.waitForTimeout(1500);
d = await me(); const s3 = d.slots[2].sessions[0]; log('점심까지 켜둬도 10:50에 끝 (20분)', !d.running && Math.abs(s3?.seconds - 1200) < 5, `${s3?.seconds}`);
const m2 = await p.locator('.modal').innerText().catch(() => ''); log('다시 들어오면 완성도 질문', m2.includes('몇 %'));
await shot('qa06_점심후_자동종료');
await p.locator('.comp button', { hasText: '60%' }).click().catch(() => {}); await p.waitForTimeout(500);
// 11 인터넷 끊김 중 끝
await go('13:05:00'); await btn().click(); await p.waitForTimeout(800);
await go('13:30:00');
await ctx.setOffline(true); await p.getByRole('button', { name: /공부 끝/ }).click(); await p.waitForTimeout(500);
await shot('qa07_끊김_끝');
await clock('13:45:00'); await ctx.setOffline(false); await p.waitForTimeout(7000);
d = await me(); const s5 = d.slots[4].sessions[0]; log('끊긴 동안 시간 안 늘어남 (25분)', s5?.seconds >= 1490 && s5?.seconds <= 1510, `${s5?.seconds}`);
await p.locator('.comp button', { hasText: '100%' }).click().catch(() => log('재연결 후 완성도 질문', false)); await p.waitForTimeout(500);
// 12 칸 시간이 지난 뒤 '계속 공부' 시도 불가
// 13 16시 이후 자율
await go('16:10:00'); await btn().click(); await p.waitForTimeout(800); d = await me(); log('16시 이후 자율로 기록', d.running?.is_self === true);
await p.getByRole('button', { name: /공부 끝/ }).click(); await p.waitForTimeout(800);
await p.locator('.comp button', { hasText: '80%' }).click(); await p.waitForTimeout(500);
// 13a 한 칸을 끊어 두 번 하면 그 칸 완성도 = 마지막으로 고른 값
await go('17:00:00'); await btn().click(); await p.waitForTimeout(800);
await go('17:15:00'); await p.getByRole('button', { name: /공부 끝/ }).click(); await p.waitForTimeout(800);
await p.locator('.comp button', { hasText: '40%' }).click(); await p.waitForTimeout(500);
await go('17:25:00'); await btn().click(); await p.waitForTimeout(800);
await go('17:40:00'); await p.getByRole('button', { name: /공부 끝/ }).click(); await p.waitForTimeout(800);
await p.locator('.comp button', { hasText: '80%' }).click(); await p.waitForTimeout(500);
d = await me(); log('한 칸 두 번 하면 마지막 완성도(80%)', d.slots[8].sessions.length === 2 && d.slots[8].summary.avgCompletion === 80, `n=${d.slots[8].sessions.length} ${d.slots[8].summary.avgCompletion}%`);
// 13b 관리자 특강·수업 인정
const a = await ctx.newPage();
await a.request.post(B + '/api/admin/login', { data: { password: '0000' } });
const sid = d.student.id;
let cr = await (await a.request.post(B + '/api/admin/day', { data: { action: 'credit', studentId: sid, date: D, kind: '특강', from: 12, to: 16 } })).json();
log('특강 12~16 인정 4칸', cr.added === 4, JSON.stringify(cr));
cr = await (await a.request.post(B + '/api/admin/day', { data: { action: 'credit', studentId: sid, date: D, kind: '특강', from: 12, to: 16 } })).json();
log('두 번 눌러도 중복 없음', cr.added === 0);
d = await me(); log('특강 칸 13:00(학생 25분 기록 대신) 60분', d.slots[4].summary.total === 3600 && d.slots[4].sessions.length === 1, `${d.slots[4].summary.total}`);
await a.close();
await go('14:20:00'); t = await btn().innerText(); log('인정된 칸은 타이머 잠김', await btn().isDisabled(), t);
await shot('qa07b_특강인정');
// 14 19:50 이후 → 하원 창 자동
await go('19:49:55'); await p.waitForTimeout(8000);
const outTxt = await p.locator('.modal').innerText().catch(() => '');
log('19:50 마지막 칸 끝나면 하원 창 자동', outTxt.includes('하원'), '');
await shot('qa08_하원자동');
await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(400);
t = await btn().innerText(); log('19:50 이후 시작 잠김', (await btn().isDisabled()) && t.includes('모두 끝'), t);
log('하원하기 버튼 그대로', await p.getByRole('button', { name: '하원하기' }).count() > 0);
// 16 다음 날
await clock('08:10:00'); await p.request.post(B + '/api/demo/clock', { data: { at: `${D2}T08:10:00+09:00` } });
await p.reload(); await p.waitForTimeout(2500);
log('다음 날 열면 첫 화면(PIN)으로', !p.url().includes('/s'), p.url());
await p.getByRole('button', { name: /박서연/ }).click();
for (const k of '1234') await p.locator('.pinpad button', { hasText: new RegExp(`^${k}$`) }).click();
await p.waitForURL(/\/s/); await p.goto(B + '/s/today'); await p.waitForTimeout(1200);
const gm = await p.locator('.modal').innerText().catch(() => ''); d = await me();
log('다음 날 새 하루: 오늘 목표부터, 기록 0', gm.includes('오늘의 목표') && d.today.total === 0 && d.date === D2, d.date);
await shot('qa10_다음날');
fs.writeFileSync(`${OUT}/qa_result.txt`, R.join('\n'));
await clock(null); await b.close();
