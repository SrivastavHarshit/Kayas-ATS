const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { initDatabase, db } = require('./database');

const PORT = process.env.PORT || 3001;
const FRONTEND = path.join(__dirname, '../frontend');

// ─── MIME TYPES ───────────────────────────────────────────────
const MIME = {
  '.html':'text/html', '.css':'text/css', '.js':'application/javascript',
  '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg',
  '.ico':'image/x-icon', '.svg':'image/svg+xml', '.woff2':'font/woff2'
};

// ─── TINY ROUTER ─────────────────────────────────────────────
const routes = [];
function route(method, pattern, handler) {
  routes.push({ method, pattern: new RegExp('^' + pattern.replace(/:(\w+)/g,'([^/]+)') + '$'), keys: (pattern.match(/:(\w+)/g)||[]).map(k=>k.slice(1)), handler });
}

function parseBody(req) {
  return new Promise(resolve => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => { try { resolve(JSON.parse(body||'{}')); } catch { resolve({}); } });
  });
}

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type':'application/json', 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers':'Content-Type' });
  res.end(body);
}

function ok(res, data) { send(res, 200, { success:true, data }); }
function created(res, data) { send(res, 201, { success:true, data }); }
function err(res, status, msg) { send(res, status, { success:false, error:msg }); }

// ─── INIT DB ──────────────────────────────────────────────────
initDatabase();

// ─── AUTH ROUTES ──────────────────────────────────────────────
route('POST', '/api/auth/login', async (req, res) => {
  const { email, password } = await parseBody(req);
  const user = db.prepare('SELECT id,name,email,role FROM users WHERE email=? AND password=?').get(email, password);
  if (!user) return err(res, 401, 'Invalid email or password');
  ok(res, user);
});

route('POST', '/api/auth/register', async (req, res) => {
  const { name, email, password, role } = await parseBody(req);
  if (!name || !email || !password) return err(res, 400, 'Name, email and password are required');
  try {
    const r = db.prepare('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)').run(name, email, password, role||'Recruiter');
    const user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(r.lastInsertRowid);
    created(res, user);
  } catch(e) {
    err(res, 409, 'Email already registered');
  }
});

// ─── DASHBOARD ROUTES ─────────────────────────────────────────
route('GET', '/api/dashboard/stats', async (req, res) => {
  const active_jobs = db.prepare(`SELECT COUNT(*) as c FROM jobs WHERE status='Active'`).get().c;
  const total_candidates = db.prepare(`SELECT COUNT(*) as c FROM candidates`).get().c;
  const hired_this_month = db.prepare(`SELECT COUNT(*) as c FROM applications WHERE stage='Hired'`).get().c;
  const funnel = db.prepare(`SELECT stage, COUNT(*) as count FROM applications GROUP BY stage`).all();
  const fmap = {}; funnel.forEach(f => fmap[f.stage]=f.count);
  const activities = db.prepare(`SELECT * FROM activities ORDER BY created_at DESC LIMIT 10`).all();
  ok(res, { active_jobs, total_candidates, hired_this_month, avg_time_to_hire:18,
    funnel:{ Applied:fmap.Applied||0, Screening:fmap.Screening||0, Assessment:fmap.Assessment||0, Interview:fmap.Interview||0, Offer:fmap.Offer||0, Hired:fmap.Hired||0 },
    activities });
});

route('GET', '/api/dashboard/pipeline', async (req, res, params, query) => {
  let q = `SELECT a.id as application_id,a.stage,a.score,a.created_at as applied_at, c.id as candidate_id,c.name,c.email,c.skills,c.experience_years, j.id as job_id,j.title as job_title FROM applications a JOIN candidates c ON a.candidate_id=c.id JOIN jobs j ON a.job_id=j.id`;
  const args = [];
  if (query.job_id) { q += ' WHERE a.job_id=?'; args.push(query.job_id); }
  const apps = db.prepare(q).all(...args);
  const stages = ['Applied','Screening','Assessment','Interview','Offer','Hired','Rejected'];
  const pipeline = {}; stages.forEach(s => pipeline[s]=[]);
  apps.forEach(a => (pipeline[a.stage]||pipeline.Applied).push(a));
  ok(res, pipeline);
});

// ─── JOBS ROUTES ──────────────────────────────────────────────
route('GET', '/api/jobs', async (req, res, params, query) => {
  let q = `SELECT j.*,COUNT(DISTINCT a.id) as total_applications,SUM(CASE WHEN a.stage='Interview' THEN 1 ELSE 0 END) as interview_count,SUM(CASE WHEN a.stage='Offer' THEN 1 ELSE 0 END) as offer_count FROM jobs j LEFT JOIN applications a ON j.id=a.job_id`;
  const conds=[],args=[];
  if(query.status){conds.push('j.status=?');args.push(query.status);}
  if(query.department){conds.push('j.department=?');args.push(query.department);}
  if(conds.length) q+=' WHERE '+conds.join(' AND ');
  q+=' GROUP BY j.id ORDER BY j.created_at DESC';
  ok(res, db.prepare(q).all(...args));
});

route('GET', '/api/jobs/:id', async (req, res, params) => {
  const job = db.prepare('SELECT * FROM jobs WHERE id=?').get(params.id);
  if(!job) return err(res,404,'Job not found');
  ok(res, job);
});

route('POST', '/api/jobs', async (req, res) => {
  const b = await parseBody(req);
  if(!b.title||!b.department||!b.location) return err(res,400,'Title, department and location required');
  const r = db.prepare(`INSERT INTO jobs (title,department,location,employment_type,min_salary,max_salary,status,description) VALUES (?,?,?,?,?,?,?,?)`).run(b.title,b.department,b.location,b.employment_type||'Full-time',b.min_salary||null,b.max_salary||null,b.status||'Active',b.description||'');
  db.prepare(`INSERT INTO activities (type,message,entity_type,entity_id) VALUES (?,?,?,?)`).run('job',`New job posted: ${b.title}`,'job',r.lastInsertRowid);
  created(res, db.prepare('SELECT * FROM jobs WHERE id=?').get(r.lastInsertRowid));
});

route('PUT', '/api/jobs/:id', async (req, res, params) => {
  const b = await parseBody(req);
  db.prepare(`UPDATE jobs SET title=?,department=?,location=?,employment_type=?,min_salary=?,max_salary=?,status=?,description=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(b.title,b.department,b.location,b.employment_type,b.min_salary,b.max_salary,b.status,b.description,params.id);
  ok(res, db.prepare('SELECT * FROM jobs WHERE id=?').get(params.id));
});

route('DELETE', '/api/jobs/:id', async (req, res, params) => {
  db.prepare('DELETE FROM jobs WHERE id=?').run(params.id);
  ok(res, { message:'Job deleted' });
});

// ─── CANDIDATES ROUTES ────────────────────────────────────────
route('GET', '/api/candidates', async (req, res, params, query) => {
  let q = `SELECT c.*,a.id as application_id,a.job_id,a.stage,a.score,a.notes,a.created_at as applied_at,j.title as job_title FROM candidates c LEFT JOIN applications a ON a.id=(SELECT id FROM applications WHERE candidate_id=c.id ORDER BY created_at DESC LIMIT 1) LEFT JOIN jobs j ON a.job_id=j.id WHERE 1=1`;
  const args=[];
  if(query.stage){q+=' AND a.stage=?';args.push(query.stage);}
  if(query.job_id){q+=' AND a.job_id=?';args.push(query.job_id);}
  if(query.search){q+=' AND (c.name LIKE ? OR c.email LIKE ? OR c.skills LIKE ?)';args.push(`%${query.search}%`,`%${query.search}%`,`%${query.search}%`);}
  q+=' ORDER BY c.created_at DESC';
  ok(res, db.prepare(q).all(...args));
});

route('GET', '/api/candidates/:id', async (req, res, params) => {
  const c = db.prepare('SELECT * FROM candidates WHERE id=?').get(params.id);
  if(!c) return err(res,404,'Candidate not found');
  const applications = db.prepare(`SELECT a.*,j.title as job_title,j.department,j.location FROM applications a JOIN jobs j ON a.job_id=j.id WHERE a.candidate_id=? ORDER BY a.created_at DESC`).all(params.id);
  const interviews = db.prepare(`SELECT i.*,j.title as job_title,a.stage FROM interviews i JOIN applications a ON i.application_id=a.id JOIN jobs j ON a.job_id=j.id WHERE a.candidate_id=? ORDER BY i.scheduled_at DESC`).all(params.id);
  ok(res, {...c, applications, interviews});
});

route('POST', '/api/candidates', async (req, res) => {
  const b = await parseBody(req);
  if(!b.name||!b.email) return err(res,400,'Name and email required');
  try {
    const r = db.prepare(`INSERT INTO candidates (name,email,phone,location,experience_years,current_ctc,expected_ctc,notice_period,skills,source) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(b.name,b.email,b.phone||'',b.location||'',b.experience_years||0,b.current_ctc||null,b.expected_ctc||null,b.notice_period||30,JSON.stringify(b.skills||[]),b.source||'Direct');
    const cid = r.lastInsertRowid;
    if(b.job_id) db.prepare(`INSERT INTO applications (candidate_id,job_id,stage,score) VALUES (?,?,'Applied',?)`).run(cid,b.job_id,b.score||0);
    db.prepare(`INSERT INTO activities (type,message,entity_type,entity_id) VALUES (?,?,?,?)`).run('candidate',`New candidate added: ${b.name}`,'candidate',cid);
    created(res, db.prepare('SELECT * FROM candidates WHERE id=?').get(cid));
  } catch(e) { err(res,409,'Email already exists'); }
});

route('PUT', '/api/candidates/:id', async (req, res, params) => {
  const b = await parseBody(req);
  db.prepare(`UPDATE candidates SET name=?,email=?,phone=?,location=?,experience_years=?,current_ctc=?,expected_ctc=?,notice_period=?,skills=?,source=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(b.name,b.email,b.phone,b.location,b.experience_years,b.current_ctc,b.expected_ctc,b.notice_period,JSON.stringify(b.skills||[]),b.source,params.id);
  ok(res, db.prepare('SELECT * FROM candidates WHERE id=?').get(params.id));
});

route('PATCH', '/api/candidates/:id/stage', async (req, res, params) => {
  const b = await parseBody(req);
  db.prepare(`UPDATE applications SET stage=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(b.stage,b.application_id);
  const c = db.prepare('SELECT name FROM candidates WHERE id=?').get(params.id);
  db.prepare(`INSERT INTO activities (type,message,entity_type,entity_id) VALUES (?,?,?,?)`).run('stage_change',`${c?.name} moved to ${b.stage}`,'candidate',params.id);
  ok(res, { message:`Stage updated to ${b.stage}` });
});

route('DELETE', '/api/candidates/:id', async (req, res, params) => {
  db.prepare('DELETE FROM candidates WHERE id=?').run(params.id);
  ok(res, { message:'Candidate deleted' });
});

// ─── INTERVIEWS ROUTES ────────────────────────────────────────
route('GET', '/api/interviews', async (req, res, params, query) => {
  let q = `SELECT i.*,c.name as candidate_name,c.email as candidate_email,j.title as job_title,a.stage FROM interviews i JOIN applications a ON i.application_id=a.id JOIN candidates c ON a.candidate_id=c.id JOIN jobs j ON a.job_id=j.id`;
  const args=[];
  if(query.status){q+=' WHERE i.status=?';args.push(query.status);}
  q+=' ORDER BY i.scheduled_at DESC';
  ok(res, db.prepare(q).all(...args));
});

route('POST', '/api/interviews', async (req, res) => {
  const b = await parseBody(req);
  if(!b.application_id||!b.scheduled_at) return err(res,400,'application_id and scheduled_at required');
  const r = db.prepare(`INSERT INTO interviews (application_id,interview_type,scheduled_at,interviewer,status,meeting_link) VALUES (?,?,?,?,?,?)`).run(b.application_id,b.interview_type||'Technical',b.scheduled_at,b.interviewer||'',b.meeting_link||'');
  db.prepare(`UPDATE applications SET stage='Interview',updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(b.application_id);
  const info = db.prepare(`SELECT c.name FROM applications a JOIN candidates c ON a.candidate_id=c.id WHERE a.id=?`).get(b.application_id);
  db.prepare(`INSERT INTO activities (type,message,entity_type,entity_id) VALUES (?,?,?,?)`).run('interview',`Interview scheduled with ${info?.name||'candidate'}`,'interview',r.lastInsertRowid);
  created(res, db.prepare('SELECT * FROM interviews WHERE id=?').get(r.lastInsertRowid));
});

route('PUT', '/api/interviews/:id', async (req, res, params) => {
  const b = await parseBody(req);
  db.prepare(`UPDATE interviews SET interview_type=?,scheduled_at=?,interviewer=?,status=?,feedback=?,rating=?,meeting_link=? WHERE id=?`).run(b.interview_type,b.scheduled_at,b.interviewer,b.status,b.feedback,b.rating,b.meeting_link,params.id);
  ok(res, db.prepare('SELECT * FROM interviews WHERE id=?').get(params.id));
});

route('DELETE', '/api/interviews/:id', async (req, res, params) => {
  db.prepare('DELETE FROM interviews WHERE id=?').run(params.id);
  ok(res, { message:'Interview deleted' });
});

// ─── HTTP SERVER ──────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  // CORS preflight
  if(req.method==='OPTIONS'){
    res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type'});
    return res.end();
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams);

  // API routes
  if(pathname.startsWith('/api/')) {
    for(const r of routes) {
      if(r.method !== req.method) continue;
      const m = pathname.match(r.pattern);
      if(m) {
        const params={};
        r.keys.forEach((k,i)=>params[k]=m[i+1]);
        try { await r.handler(req,res,params,query); }
        catch(e) { console.error(e); err(res,500,e.message); }
        return;
      }
    }
    return err(res,404,'API route not found');
  }

  // Static file serving
  let filePath = path.join(FRONTEND, pathname === '/' ? 'landing.html' : pathname);
  if(!fs.existsSync(filePath)) filePath = path.join(FRONTEND, 'landing.html');
  const ext = path.extname(filePath);
  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext]||'text/plain' });
    res.end(content);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║        ⚡  Kayas ATS  Server             ║
  ║  URL :  http://localhost:${PORT}            ║
  ║  No npm install needed — zero deps!     ║
  ╚══════════════════════════════════════════╝
  `);
});
