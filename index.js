require('dotenv').config();
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const app = express();
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
let connection;
async function diaries() {
  if (!process.env.MONGODB_URI) throw new Error('Missing MONGODB_URI');
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    connection = client.connect().catch(async err => {
      connection = undefined;
      await client.close().catch(() => {});
      throw err;
    });
  }
  return (await connection).db('diary_db').collection('diaries');
}
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
function page(title, content) {
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(title)} | 하루기록</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f7f3;color:#24372f;font:16px/1.65 system-ui,-apple-system,sans-serif}main{max-width:850px;margin:0 auto;padding:28px 20px 64px}header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d9e1d8;padding-bottom:18px;margin-bottom:32px}header a{font-size:22px;font-weight:800;text-decoration:none;color:#315b49}.tag{font-size:12px;letter-spacing:2px;color:#708477}h1{font-size:32px;line-height:1.25;margin:8px 0}h2{font-size:20px;margin:7px 0}.muted{color:#637369;font-size:14px}.hero{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:24px;flex-wrap:wrap}.card{background:white;border:1px solid #dce4db;border-radius:16px;padding:22px;margin:12px 0;box-shadow:0 4px 12px #29493809}.entry{white-space:pre-wrap;overflow-wrap:anywhere;margin:14px 0 20px}.actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.actions form{margin:0}.btn,button{border:0;display:inline-block;background:#315b49;color:white;border-radius:9px;padding:10px 16px;text-decoration:none;font:inherit;font-weight:650;cursor:pointer}.secondary{background:#eaf0e8;color:#315b49}.danger{background:#f8e8e7;color:#a43c35}label{display:block;font-weight:650;margin:16px 0 7px}input,textarea{width:100%;padding:12px;border:1px solid #ccd9cf;border-radius:9px;font:inherit;background:#fcfdfb;color:inherit}textarea{min-height:220px;resize:vertical}.empty{text-align:center;padding:44px 16px}.notice{padding:12px 16px;background:#e6f0e5;border-radius:10px;margin-bottom:18px}footer{margin-top:36px;text-align:center;color:#75857b;font-size:12px}a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #7aa38a;outline-offset:2px}
</style></head><body><main><header><a href="/">하루기록 · 일기장</a><span class="tag">MY DIARY</span></header>${content}<footer>하루기록 · Express + MongoDB</footer></main></body></html>`;
}
function editor(item = {}, editing = false) {
  const title = editing ? '일기 수정하기' : '새 일기 쓰기';
  return page(title, `<h1>${title}</h1><p class="muted">오늘의 생각과 하루를 기록해 보세요.</p><form class="card" method="post" action="${editing ? '/diaries/'+item._id+'/edit' : '/diaries'}"><label for="title">제목</label><input id="title" name="title" required maxlength="100" value="${safe(item.title)}" placeholder="일기 제목"><label for="date">날짜</label><input type="date" id="date" name="date" required value="${safe(item.date || today())}"><label for="content">내용</label><textarea id="content" name="content" required maxlength="10000" placeholder="오늘은 어떤 하루였나요?">${safe(item.content)}</textarea><div class="actions" style="margin-top:20px"><button type="submit">${editing ? '수정 완료' : '일기 저장'}</button><a class="btn secondary" href="/">취소</a></div></form>`);
}
function validate(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const date = typeof body.date === 'string' ? body.date : '';
  if (!title || title.length > 100 || !content || content.length > 10000 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(date+'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== date) return null;
  return {title, date, content};
}
function errorPage(res, status, message) {return res.status(status).send(page('안내', `<div class="card"><h1>안내</h1><p>${safe(message)}</p><a class="btn" href="/">목록으로</a></div>`));}
function idOf(req) {return /^[a-f0-9]{24}$/i.test(req.params.id) ? new ObjectId(req.params.id) : null;}
app.get('/', route(async (req,res) => {
  const list = await (await diaries()).find({}).sort({date:-1,createdAt:-1}).toArray();
  const messages = {created:'일기를 저장했습니다.',updated:'일기를 수정했습니다.',deleted:'일기를 삭제했습니다.'};
  const message = Object.hasOwn(messages, req.query.status) ? messages[req.query.status] : '';
  const cards = list.map(d => `<article class="card"><span class="muted">${safe(d.date)}</span><h2>${safe(d.title)}</h2><div class="entry">${safe(d.content)}</div><div class="actions"><a class="btn secondary" href="/diaries/${d._id}/edit">수정하기</a><form method="post" action="/diaries/${d._id}/delete" onsubmit="return confirm('정말 삭제하시겠습니까?')"><button class="danger" type="submit">삭제하기</button></form></div></article>`).join('');
  res.send(page('일기 리스트', `<section class="hero"><div><h1>나의 일기</h1><div class="muted">소중한 하루의 기록 · 총 ${list.length}개</div></div><a class="btn" href="/diaries/new">+ 일기 쓰기</a></section>${message ? `<div class="notice" role="status">${message}</div>` : ''}${cards || '<div class="card empty"><h2>아직 작성한 일기가 없어요.</h2><p class="muted">첫 일기를 작성해 보세요.</p><a class="btn" href="/diaries/new">첫 일기 쓰기</a></div>'}`));
}));
app.get('/diaries/new', (req,res) => res.send(editor()));
app.post('/diaries', route(async (req,res) => {
  const data = validate(req.body || {});
  if (!data) return errorPage(res,400,'제목, 날짜, 내용을 올바르게 입력하세요.');
  await (await diaries()).insertOne({...data,createdAt:new Date(),updatedAt:new Date()});
  res.redirect(303,'/?status=created');
}));
app.get('/diaries/:id/edit', route(async (req,res) => {
  const id = idOf(req); if (!id) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  const item = await (await diaries()).findOne({_id:id});
  if (!item) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  res.send(editor(item,true));
}));
app.post('/diaries/:id/edit', route(async (req,res) => {
  const id = idOf(req), data = validate(req.body || {});
  if (!id) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  if (!data) return errorPage(res,400,'제목, 날짜, 내용을 올바르게 입력하세요.');
  const result = await (await diaries()).updateOne({_id:id},{$set:{...data,updatedAt:new Date()}});
  if (!result.matchedCount) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  res.redirect(303,'/?status=updated');
}));
app.post('/diaries/:id/delete', route(async (req,res) => {
  const id = idOf(req); if (!id) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  const result = await (await diaries()).deleteOne({_id:id});
  if (!result.deletedCount) return errorPage(res,404,'일기를 찾을 수 없습니다.');
  res.redirect(303,'/?status=deleted');
}));
app.use((req,res) => errorPage(res,404,'페이지를 찾을 수 없습니다.'));
app.use((err,req,res,next) => {console.error('Request failed:', err.name); errorPage(res,500,'서버 또는 데이터베이스 연결에 문제가 발생했습니다. 환경변수와 DB 접속 설정을 확인하세요.');});
if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log('Diary server started'));
module.exports = app;
