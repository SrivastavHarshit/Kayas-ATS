// ─── STATE ───────────────────────────────────────────────────
let currentPage = 'dashboard';
let allJobs = [];
let allCandidates = [];
let currentCandidateId = null;
let searchTimeout = null;

// ─── INIT ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Auth check
  const user = JSON.parse(localStorage.getItem('kayas_user') || 'null');
  if (!user) { window.location.href = 'login.html'; return; }
  // Set user info in sidebar
  document.getElementById('sidebarName').textContent = user.name;
  document.getElementById('sidebarRole').textContent = user.role;
  document.getElementById('sidebarAvatar').textContent = user.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  setupNavigation();
  loadPage('dashboard');
});

function logout() {
  localStorage.removeItem('kayas_user');
  window.location.href = 'login.html';
}

function setupNavigation() {
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => {
      const page = item.getAttribute('data-page');
      showPage(page);
    });
  });
  // close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
}

// ─── ROUTING ──────────────────────────────────────────────────
const pageTitles = {
  dashboard: 'Dashboard', jobs: 'Job Requisitions',
  candidates: 'Candidates', pipeline: 'Hiring Pipeline',
  interviews: 'Interview Schedule', reports: 'Reports', settings: 'Settings'
};

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const el = document.getElementById('page-' + page);
  if (el) el.classList.add('active');
  document.querySelectorAll(`.nav-item[data-page="${page}"]`).forEach(n => n.classList.add('active'));
  document.getElementById('pageTitle').textContent = pageTitles[page] || page;
  currentPage = page;
  loadPage(page);
}

function loadPage(page) {
  switch (page) {
    case 'dashboard': loadDashboard(); break;
    case 'jobs': loadJobs(); break;
    case 'candidates': loadCandidates(); break;
    case 'pipeline': loadPipelineSetup(); break;
    case 'interviews': loadInterviews(); break;
    case 'reports': loadReports(); break;
  }
}

// ─── HELPERS ──────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  t.className = `toast ${type}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

function fmt(n) { return (n || 0).toLocaleString('en-IN'); }
function fmtCtc(v) { return v ? '₹' + (v / 100000).toFixed(1) + ' L' : '—'; }
function fmtDate(d) { return d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—'; }
function fmtDateTime(d) { return d ? new Date(d).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—'; }
function timeAgo(d) {
  const diff = Date.now() - new Date(d);
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}

function stageBadge(stage) {
  const map = { Applied:'cyan', Screening:'yellow', Assessment:'purple', Interview:'blue', Offer:'green', Hired:'green', Rejected:'red' };
  return `<span class="badge badge-${map[stage]||'gray'}">${stage||'—'}</span>`;
}

function sourceBadge(source) {
  const map = { LinkedIn:'blue', Naukri:'yellow', Referral:'purple', 'Careers Page':'cyan', Direct:'gray' };
  return `<span class="badge badge-${map[source]||'gray'}">${source||'Direct'}</span>`;
}

function statusBadge(status) {
  const map = { Active:'green', Paused:'yellow', Closed:'red', Sourcing:'cyan' };
  return `<span class="badge badge-${map[status]||'gray'}">${status}</span>`;
}

function intStatusBadge(s) {
  const map = { Scheduled:'yellow', Completed:'green', 'No Show':'red', Cancelled:'gray' };
  return `<span class="badge badge-${map[s]||'gray'}">${s}</span>`;
}

function getInitials(name) {
  return name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) : '?';
}

function scoreColor(s) {
  if (!s) return 'var(--muted)';
  if (s >= 85) return 'var(--green)';
  if (s >= 70) return 'var(--yellow)';
  return 'var(--red)';
}

// ─── DASHBOARD ────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const res = await API.getStats();
    const d = res.data;

    // Stats
    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card blue">
        <div class="stat-icon">💼</div>
        <div class="stat-label">Active Jobs</div>
        <div class="stat-value">${d.active_jobs}</div>
        <div class="stat-change">Open positions</div>
        <div class="mini-bar-chart">${barChart([40,65,50,80,60,90,75], 'var(--accent)')}</div>
      </div>
      <div class="stat-card green">
        <div class="stat-icon">✅</div>
        <div class="stat-label">Hired This Month</div>
        <div class="stat-value">${d.hired_this_month}</div>
        <div class="stat-change">Successful placements</div>
        <div class="mini-bar-chart">${barChart([30,55,45,70,85,60,95], 'var(--green)')}</div>
      </div>
      <div class="stat-card yellow">
        <div class="stat-icon">⏳</div>
        <div class="stat-label">Avg. Time to Hire</div>
        <div class="stat-value">${d.avg_time_to_hire}d</div>
        <div class="stat-change">Days from apply to hire</div>
        <div class="mini-bar-chart">${barChart([70,80,65,55,50,45,40], 'var(--yellow)')}</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-icon">👥</div>
        <div class="stat-label">Total Candidates</div>
        <div class="stat-value">${d.total_candidates}</div>
        <div class="stat-change">In database</div>
        <div class="mini-bar-chart">${barChart([45,60,55,75,65,85,90], 'var(--accent2)')}</div>
      </div>
    `;

    // Update badges
    document.getElementById('jobsBadge').textContent = d.active_jobs;
    document.getElementById('candidatesBadge').textContent = d.total_candidates;

    // Recent candidates
    const cRes = await API.getCandidates();
    const recent = cRes.data.slice(0, 6);
    document.getElementById('recentAppsTable').innerHTML = recent.length ? recent.map(c => `
      <tr onclick="openCandidateDetail(${c.id})">
        <td><strong>${c.name}</strong><div style="font-size:11px;color:var(--muted)">${c.email}</div></td>
        <td>${c.job_title || '—'}</td>
        <td>${stageBadge(c.stage)}</td>
        <td style="color:var(--muted)">${c.applied_at ? timeAgo(c.applied_at) : fmtDate(c.created_at)}</td>
      </tr>
    `).join('') : '<tr><td colspan="4" class="text-center muted" style="padding:20px">No applications yet</td></tr>';

    // Activities
    document.getElementById('activityList').innerHTML = d.activities.length ? d.activities.map(a => `
      <div class="activity-item">
        <div class="activity-dot" style="background:${activityColor(a.type)}"></div>
        <div>
          <div class="activity-text">${a.message}</div>
          <div class="activity-time">${timeAgo(a.created_at)}</div>
        </div>
      </div>
    `).join('') : '<div class="muted" style="padding:16px">No recent activity</div>';

    // Funnel
    const funnel = d.funnel;
    const max = Math.max(...Object.values(funnel), 1);
    const funnelColors = { Applied:'var(--accent)', Screening:'var(--cyan)', Assessment:'var(--accent2)', Interview:'var(--yellow)', Offer:'var(--green)', Hired:'#22c55e' };
    document.getElementById('funnelChart').innerHTML = Object.entries(funnel).filter(([k]) => k !== 'Hired' || funnel[k] > 0).map(([stage, count]) => `
      <div class="funnel-row">
        <div class="funnel-label"><span>${stage}</span><span style="color:var(--muted)">${count} candidates</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${(count/max*100).toFixed(1)}%;background:${funnelColors[stage]||'var(--accent)'}"></div></div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

function barChart(vals, color) {
  return vals.map(v => `<div class="bar" style="height:${v}%;background:${color}"></div>`).join('');
}

function activityColor(type) {
  const map = { hire:'var(--green)', interview:'var(--accent)', job:'var(--yellow)', assessment:'var(--accent2)', sourcing:'var(--cyan)', rejection:'var(--red)', candidate:'var(--green)', stage_change:'var(--cyan)' };
  return map[type] || 'var(--muted)';
}

// ─── JOBS ─────────────────────────────────────────────────────
async function loadJobs() {
  const status = document.getElementById('jobStatusFilter')?.value;
  const department = document.getElementById('jobDeptFilter')?.value;
  try {
    const params = {};
    if (status) params.status = status;
    if (department) params.department = department;
    const res = await API.getJobs(params);
    allJobs = res.data;
    renderJobs(allJobs);
    // populate pipeline job filter
    const pjf = document.getElementById('pipelineJobFilter');
    if (pjf) {
      const existing = pjf.innerHTML.includes('All Jobs') ? '<option value="">All Jobs</option>' : '';
      pjf.innerHTML = '<option value="">All Jobs</option>' + allJobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');
    }
    // populate candidate job dropdown
    const cjd = document.getElementById('cJobId');
    if (cjd) {
      cjd.innerHTML = '<option value="">-- Select Job (Optional) --</option>' + allJobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');
    }
  } catch (err) {
    document.getElementById('jobsGrid').innerHTML = '<div class="muted">Failed to load jobs. Is the server running?</div>';
  }
}

function renderJobs(jobs) {
  const grid = document.getElementById('jobsGrid');
  if (!jobs.length) { grid.innerHTML = '<div class="muted">No jobs found.</div>'; return; }
  grid.innerHTML = jobs.map(j => `
    <div class="job-card" onclick="openJobDetail(${j.id})">
      <div class="job-card-top">
        <div>
          <div class="job-title">${j.title}</div>
          <div class="job-dept">${j.department} · ${j.location}</div>
        </div>
        ${statusBadge(j.status)}
      </div>
      <div class="job-meta">
        <span class="job-tag">📍 ${j.location}</span>
        ${j.min_salary ? `<span class="job-tag">💰 ${fmtCtc(j.min_salary)}–${fmtCtc(j.max_salary)}</span>` : ''}
        <span class="job-tag">🕐 ${j.employment_type}</span>
      </div>
      <div class="job-stats">
        <div class="job-stat"><div class="job-stat-val blue">${j.total_applications||0}</div><div class="job-stat-label">Applied</div></div>
        <div class="job-stat"><div class="job-stat-val yellow">${j.interview_count||0}</div><div class="job-stat-label">Interview</div></div>
        <div class="job-stat"><div class="job-stat-val green">${j.offer_count||0}</div><div class="job-stat-label">Offer</div></div>
      </div>
    </div>
  `).join('');
}

async function openJobDetail(id) {
  // Just view - future enhancement: open job detail modal
  toast('Job detail view — coming soon!', 'success');
}

// ─── CANDIDATES ───────────────────────────────────────────────
async function loadCandidates() {
  const stage = document.getElementById('candidateStageFilter')?.value;
  const search = document.getElementById('globalSearch')?.value;
  try {
    const params = {};
    if (stage) params.stage = stage;
    if (search && currentPage === 'candidates') params.search = search;
    const res = await API.getCandidates(params);
    allCandidates = res.data;
    renderCandidates(allCandidates);
  } catch (err) {
    document.getElementById('candidatesTable').innerHTML = '<tr><td colspan="7" class="text-center muted">Failed to load. Is server running?</td></tr>';
  }
}

function renderCandidates(list) {
  const tbody = document.getElementById('candidatesTable');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="7" class="text-center muted" style="padding:20px">No candidates found.</td></tr>'; return; }
  tbody.innerHTML = list.map(c => `
    <tr onclick="openCandidateDetail(${c.id})">
      <td>
        <div style="font-weight:600">${c.name}</div>
        <div style="font-size:11px;color:var(--muted)">${c.experience_years ? c.experience_years + ' YOE' : ''} ${c.skills ? '· ' + (JSON.parse(c.skills||'[]')).slice(0,3).join(', ') : ''}</div>
      </td>
      <td>${c.job_title || '—'}</td>
      <td>${sourceBadge(c.source)}</td>
      <td>${stageBadge(c.stage)}</td>
      <td><span style="color:${scoreColor(c.score)};font-weight:700">${c.score ? c.score + '%' : '—'}</span></td>
      <td style="color:var(--muted)">${fmtDate(c.applied_at || c.created_at)}</td>
      <td><button class="btn btn-ghost" style="padding:4px 10px;font-size:11px" onclick="event.stopPropagation();openCandidateDetail(${c.id})">View</button></td>
    </tr>
  `).join('');
}

async function openCandidateDetail(id) {
  currentCandidateId = id;
  const modal = document.getElementById('candidateDetailModal');
  modal.classList.add('open');
  document.getElementById('cdBody').innerHTML = '<div style="text-align:center;padding:32px"><div class="spinner" style="margin:0 auto"></div></div>';
  try {
    const res = await API.getCandidate(id);
    const c = res.data;
    document.getElementById('cdName').textContent = c.name;
    document.getElementById('cdJob').textContent = c.applications?.[0]?.job_title || 'No active application';
    const skills = JSON.parse(c.skills || '[]');
    const app = c.applications?.[0];
    document.getElementById('cdBody').innerHTML = `
      <div style="display:flex;gap:16px;margin-bottom:20px;align-items:flex-start">
        <div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;color:white;flex-shrink:0">${getInitials(c.name)}</div>
        <div style="flex:1">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            ${app ? stageBadge(app.stage) : ''}
            ${app?.score ? `<span class="badge" style="background:rgba(16,185,129,.12);color:var(--green)">Score: ${app.score}%</span>` : ''}
            ${sourceBadge(c.source)}
          </div>
          <div style="font-size:13px;color:var(--muted)">📧 ${c.email} &nbsp; ${c.phone ? '📞 ' + c.phone : ''} &nbsp; ${c.location ? '📍 ' + c.location : ''}</div>
        </div>
      </div>
      <div class="tabs" style="margin-bottom:16px" id="cdTabs">
        <div class="tab active" onclick="switchCdTab('profile')">Profile</div>
        <div class="tab" onclick="switchCdTab('applications')">Applications (${c.applications?.length||0})</div>
        <div class="tab" onclick="switchCdTab('interviews')">Interviews (${c.interviews?.length||0})</div>
      </div>
      <div id="cdTabProfile">
        <div class="info-grid">
          <div class="info-box"><div class="info-box-label">Experience</div><div class="info-box-value">${c.experience_years || 0} Years</div></div>
          <div class="info-box"><div class="info-box-label">Notice Period</div><div class="info-box-value">${c.notice_period || 30} Days</div></div>
          <div class="info-box"><div class="info-box-label">Current CTC</div><div class="info-box-value">${fmtCtc(c.current_ctc)}</div></div>
          <div class="info-box"><div class="info-box-label">Expected CTC</div><div class="info-box-value">${fmtCtc(c.expected_ctc)}</div></div>
        </div>
        ${skills.length ? `
          <div style="margin-bottom:16px">
            <div style="font-size:12px;color:var(--muted);margin-bottom:8px;font-weight:600">SKILLS</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map(s => `<span class="chip">${s}</span>`).join('')}</div>
          </div>` : ''}
        ${app ? `
          <div style="margin-bottom:16px">
            <div style="font-size:12px;color:var(--muted);margin-bottom:8px;font-weight:600">UPDATE STAGE</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${['Screening','Assessment','Interview','Offer','Hired','Rejected'].map(s =>
                `<button class="btn btn-ghost" style="font-size:11px;padding:4px 10px" onclick="updateStage(${c.id}, ${app.id}, '${s}')">${s}</button>`
              ).join('')}
            </div>
          </div>` : ''}
        <div style="display:flex;gap:10px;margin-top:8px">
          <button class="btn btn-primary" style="flex:1" onclick="openScheduleModalForCandidate(${c.id})">📅 Schedule Interview</button>
          <button class="btn btn-ghost" style="flex:1" onclick="window.location='mailto:${c.email}'">✉️ Send Email</button>
        </div>
      </div>
      <div id="cdTabApplications" class="hidden">
        ${c.applications?.length ? c.applications.map(a => `
          <div style="background:var(--surface2);border-radius:8px;padding:14px;margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong>${a.job_title}</strong>${stageBadge(a.stage)}
            </div>
            <div style="font-size:12px;color:var(--muted)">${a.department} · ${a.location}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px">Applied: ${fmtDate(a.created_at)} · Score: ${a.score || 0}%</div>
            ${a.notes ? `<div style="font-size:12px;color:var(--muted);margin-top:6px;font-style:italic">"${a.notes}"</div>` : ''}
          </div>
        `).join('') : '<div class="muted text-center" style="padding:20px">No applications</div>'}
      </div>
      <div id="cdTabInterviews" class="hidden">
        ${c.interviews?.length ? c.interviews.map(i => `
          <div style="background:var(--surface2);border-radius:8px;padding:14px;margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong>${i.interview_type}</strong>${intStatusBadge(i.status)}
            </div>
            <div style="font-size:12px;color:var(--muted)">${fmtDateTime(i.scheduled_at)}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px">Interviewer: ${i.interviewer || '—'}</div>
            ${i.feedback ? `<div style="font-size:12px;color:var(--muted);margin-top:6px;font-style:italic">"${i.feedback}"</div>` : ''}
            ${i.meeting_link ? `<a href="${i.meeting_link}" target="_blank" style="font-size:12px;color:var(--accent);display:block;margin-top:6px">🔗 Join Meeting</a>` : ''}
          </div>
        `).join('') : '<div class="muted text-center" style="padding:20px">No interviews scheduled</div>'}
      </div>
    `;
  } catch (err) {
    document.getElementById('cdBody').innerHTML = '<div class="muted text-center" style="padding:20px">Failed to load candidate details.</div>';
  }
}

function switchCdTab(tab) {
  document.querySelectorAll('#cdTabs .tab').forEach((t, i) => {
    t.classList.toggle('active', ['profile','applications','interviews'][i] === tab);
  });
  ['profile','applications','interviews'].forEach(t => {
    document.getElementById('cdTab' + t.charAt(0).toUpperCase() + t.slice(1))?.classList.toggle('hidden', t !== tab);
  });
}

async function updateStage(candidateId, applicationId, stage) {
  try {
    await API.updateStage(candidateId, applicationId, stage);
    toast(`Moved to ${stage}`);
    openCandidateDetail(candidateId);
    if (currentPage === 'candidates') loadCandidates();
    if (currentPage === 'pipeline') loadPipeline();
  } catch (err) {
    toast('Failed to update stage', 'error');
  }
}

async function deleteCandidate() {
  if (!currentCandidateId) return;
  if (!confirm('Delete this candidate permanently?')) return;
  try {
    await API.deleteCandidate(currentCandidateId);
    toast('Candidate deleted');
    closeModal('candidateDetailModal');
    if (currentPage === 'candidates') loadCandidates();
    if (currentPage === 'dashboard') loadDashboard();
  } catch (err) {
    toast('Failed to delete', 'error');
  }
}

// ─── PIPELINE ─────────────────────────────────────────────────
async function loadPipelineSetup() {
  // Load jobs for filter first
  if (!allJobs.length) await loadJobs();
  const pjf = document.getElementById('pipelineJobFilter');
  if (pjf && allJobs.length) {
    pjf.innerHTML = '<option value="">All Jobs</option>' + allJobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');
  }
  loadPipeline();
}

async function loadPipeline() {
  const jobId = document.getElementById('pipelineJobFilter')?.value;
  try {
    const res = await API.getPipeline(jobId);
    renderPipeline(res.data);
  } catch (err) {
    document.getElementById('pipelineBoard').innerHTML = '<div class="muted">Failed to load pipeline.</div>';
  }
}

function renderPipeline(data) {
  const stageColors = { Applied:'var(--cyan)', Screening:'var(--yellow)', Assessment:'var(--accent2)', Interview:'var(--accent)', Offer:'var(--green)', Hired:'#22c55e', Rejected:'var(--red)' };
  const stages = ['Applied','Screening','Assessment','Interview','Offer','Hired','Rejected'];
  const board = document.getElementById('pipelineBoard');
  board.innerHTML = stages.map(stage => {
    const cards = data[stage] || [];
    if (stage === 'Rejected' && !cards.length) return '';
    return `
      <div class="pipeline-col">
        <div class="pipeline-header">
          <span class="pipeline-name" style="color:${stageColors[stage]}">${stage}</span>
          <span class="pipeline-count">${cards.length}</span>
        </div>
        ${cards.length ? cards.map(c => {
          const skills = JSON.parse(c.skills || '[]').slice(0, 2);
          return `
            <div class="pipeline-card" onclick="openCandidateDetail(${c.candidate_id})">
              <div class="pc-name">${c.name}</div>
              <div class="pc-job">${c.job_title}</div>
              <div class="pc-meta">
                <div style="display:flex;gap:4px">${skills.map(s => `<span class="pc-tag">${s}</span>`).join('')}</div>
                <span class="pc-date">${fmtDate(c.applied_at)}</span>
              </div>
            </div>
          `;
        }).join('') : `<div style="background:var(--surface2);border:1px dashed var(--border);border-radius:10px;padding:20px;text-align:center;color:var(--muted2);font-size:12px">Empty</div>`}
      </div>
    `;
  }).join('');
}

// ─── INTERVIEWS ───────────────────────────────────────────────
async function loadInterviews() {
  const status = document.getElementById('interviewStatusFilter')?.value;
  try {
    const params = {};
    if (status) params.status = status;
    const res = await API.getInterviews(params);
    renderInterviews(res.data);
  } catch (err) {
    document.getElementById('interviewsTable').innerHTML = '<tr><td colspan="7" class="text-center muted">Failed to load interviews.</td></tr>';
  }
}

function renderInterviews(list) {
  const tbody = document.getElementById('interviewsTable');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="7" class="text-center muted" style="padding:20px">No interviews found.</td></tr>'; return; }
  tbody.innerHTML = list.map(i => `
    <tr onclick="openCandidateDetail(0)" style="cursor:default">
      <td><strong>${i.candidate_name}</strong><div style="font-size:11px;color:var(--muted)">${i.candidate_email}</div></td>
      <td>${i.job_title}</td>
      <td><span class="badge badge-blue">${i.interview_type}</span></td>
      <td style="color:${new Date(i.scheduled_at) > new Date() ? 'var(--accent)' : 'var(--muted)'}">${fmtDateTime(i.scheduled_at)}</td>
      <td>${i.interviewer || '—'}</td>
      <td>${intStatusBadge(i.status)}</td>
      <td>
        ${i.meeting_link ? `<a href="${i.meeting_link}" target="_blank" class="btn btn-ghost" style="font-size:11px;padding:4px 10px;text-decoration:none">🔗 Join</a>` : '—'}
      </td>
    </tr>
  `).join('');
}

// ─── REPORTS ──────────────────────────────────────────────────
async function loadReports() {
  try {
    const res = await API.getStats();
    const d = res.data;
    document.getElementById('reportStatsGrid').innerHTML = `
      <div class="stat-card blue"><div class="stat-label">Active Jobs</div><div class="stat-value">${d.active_jobs}</div></div>
      <div class="stat-card green"><div class="stat-label">Hired</div><div class="stat-value">${d.hired_this_month}</div></div>
      <div class="stat-card yellow"><div class="stat-label">In Pipeline</div><div class="stat-value">${Object.values(d.funnel).reduce((a,b)=>a+b,0)}</div></div>
      <div class="stat-card purple"><div class="stat-label">Total Candidates</div><div class="stat-value">${d.total_candidates}</div></div>
    `;
    const max = Math.max(...Object.values(d.funnel), 1);
    const colors = { Applied:'var(--accent)', Screening:'var(--cyan)', Assessment:'var(--accent2)', Interview:'var(--yellow)', Offer:'var(--green)', Hired:'#22c55e' };
    document.getElementById('reportFunnel').innerHTML = Object.entries(d.funnel).map(([s, n]) => `
      <div class="funnel-row">
        <div class="funnel-label"><span>${s}</span><span style="color:var(--muted)">${n}</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${(n/max*100).toFixed(1)}%;background:${colors[s]||'var(--accent)'}"></div></div>
      </div>
    `).join('');
  } catch(err) {}
}

// ─── MODALS ───────────────────────────────────────────────────
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function openAddModal() {
  if (currentPage === 'jobs' || currentPage === 'dashboard') {
    document.getElementById('addJobModal').classList.add('open');
  } else if (currentPage === 'candidates') {
    loadJobsForDropdown();
    document.getElementById('addCandidateModal').classList.add('open');
  } else {
    document.getElementById('addJobModal').classList.add('open');
  }
}

async function loadJobsForDropdown() {
  if (allJobs.length) {
    document.getElementById('cJobId').innerHTML = '<option value="">-- Select Job (Optional) --</option>' + allJobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');
    return;
  }
  const res = await API.getJobs();
  allJobs = res.data;
  document.getElementById('cJobId').innerHTML = '<option value="">-- Select Job (Optional) --</option>' + allJobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');
}

async function createJob() {
  const title = document.getElementById('jobTitle').value.trim();
  const department = document.getElementById('jobDept').value;
  const location = document.getElementById('jobLocation').value.trim();
  if (!title || !location) { toast('Title and location are required', 'error'); return; }
  try {
    await API.createJob({
      title, department, location,
      employment_type: document.getElementById('jobType').value,
      min_salary: parseInt(document.getElementById('jobMinSal').value) || null,
      max_salary: parseInt(document.getElementById('jobMaxSal').value) || null,
      description: document.getElementById('jobDesc').value,
    });
    toast('Job created successfully!');
    closeModal('addJobModal');
    document.getElementById('jobTitle').value = '';
    document.getElementById('jobLocation').value = '';
    document.getElementById('jobDesc').value = '';
    if (currentPage === 'jobs') loadJobs();
    if (currentPage === 'dashboard') loadDashboard();
  } catch (err) {
    toast(err.message || 'Failed to create job', 'error');
  }
}

async function createCandidate() {
  const name = document.getElementById('cName').value.trim();
  const email = document.getElementById('cEmail').value.trim();
  if (!name || !email) { toast('Name and email are required', 'error'); return; }
  const skillsRaw = document.getElementById('cSkills').value;
  const skills = skillsRaw ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];
  try {
    await API.createCandidate({
      name, email,
      phone: document.getElementById('cPhone').value,
      location: document.getElementById('cLocation').value,
      experience_years: parseInt(document.getElementById('cExp').value) || 0,
      current_ctc: parseInt(document.getElementById('cCurrentCtc').value) || null,
      expected_ctc: parseInt(document.getElementById('cExpectedCtc').value) || null,
      notice_period: parseInt(document.getElementById('cNotice').value) || 30,
      source: document.getElementById('cSource').value,
      job_id: document.getElementById('cJobId').value || null,
      skills,
    });
    toast('Candidate added!');
    closeModal('addCandidateModal');
    ['cName','cEmail','cPhone','cLocation','cExp','cCurrentCtc','cExpectedCtc','cSkills'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (currentPage === 'candidates') loadCandidates();
    if (currentPage === 'dashboard') loadDashboard();
  } catch (err) {
    toast(err.message || 'Failed to add candidate', 'error');
  }
}

async function openScheduleModal() {
  // Load applications for dropdown
  const res = await API.getCandidates();
  const apps = res.data.filter(c => c.application_id);
  document.getElementById('intAppId').innerHTML = '<option value="">-- Select Candidate & Job --</option>' +
    apps.map(c => `<option value="${c.application_id}">${c.name} — ${c.job_title||'Unknown'}</option>`).join('');
  document.getElementById('scheduleModal').classList.add('open');
}

async function openScheduleModalForCandidate(candidateId) {
  await openScheduleModal();
}

async function scheduleInterview() {
  const app_id = document.getElementById('intAppId').value;
  const dt = document.getElementById('intDateTime').value;
  if (!app_id || !dt) { toast('Please select candidate and date/time', 'error'); return; }
  try {
    await API.createInterview({
      application_id: parseInt(app_id),
      interview_type: document.getElementById('intType').value,
      scheduled_at: dt,
      interviewer: document.getElementById('intInterviewer').value,
      meeting_link: document.getElementById('intMeetLink').value,
    });
    toast('Interview scheduled!');
    closeModal('scheduleModal');
    closeModal('candidateDetailModal');
    if (currentPage === 'interviews') loadInterviews();
  } catch (err) {
    toast(err.message || 'Failed to schedule', 'error');
  }
}

// ─── SEARCH ───────────────────────────────────────────────────
function handleSearch(val) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    if (currentPage === 'candidates') loadCandidates();
    if (currentPage === 'jobs') {
      if (!val) { renderJobs(allJobs); return; }
      const filtered = allJobs.filter(j => j.title.toLowerCase().includes(val.toLowerCase()) || j.department.toLowerCase().includes(val.toLowerCase()));
      renderJobs(filtered);
    }
  }, 300);
}
