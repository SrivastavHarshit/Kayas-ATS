const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const db = new DatabaseSync(path.join(__dirname, 'kayas_ats.db'));

function initDatabase() {
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`);
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, department TEXT NOT NULL, location TEXT NOT NULL,
      employment_type TEXT DEFAULT 'Full-time', min_salary INTEGER, max_salary INTEGER,
      status TEXT DEFAULT 'Active', description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT, location TEXT,
      experience_years INTEGER DEFAULT 0, current_ctc INTEGER, expected_ctc INTEGER,
      notice_period INTEGER DEFAULT 30, skills TEXT DEFAULT '[]', source TEXT DEFAULT 'Direct',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidate_id INTEGER NOT NULL, job_id INTEGER NOT NULL,
      stage TEXT DEFAULT 'Applied', score INTEGER DEFAULT 0, notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      UNIQUE(candidate_id, job_id)
    );
    CREATE TABLE IF NOT EXISTS interviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT, application_id INTEGER NOT NULL,
      interview_type TEXT DEFAULT 'Technical', scheduled_at DATETIME NOT NULL,
      interviewer TEXT, status TEXT DEFAULT 'Scheduled', feedback TEXT, rating INTEGER, meeting_link TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, message TEXT NOT NULL,
      entity_type TEXT, entity_id INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
      role TEXT DEFAULT 'Recruiter', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  if (db.prepare('SELECT COUNT(*) as c FROM jobs').get().c === 0) seedDatabase();
  if (db.prepare('SELECT COUNT(*) as c FROM users').get().c === 0) {
    const u = db.prepare('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)');
    u.run('Kayas Admin','admin@kayas.com','admin123','Administrator');
    u.run('Amit Rathore','recruiter@kayas.com','recruiter123','Recruiter');
    u.run('Priya Singh','hr@kayas.com','hr123','HR Manager');
  }
}

function seedDatabase() {
  const ij = db.prepare(`INSERT INTO jobs (title,department,location,employment_type,min_salary,max_salary,status,description) VALUES (?,?,?,?,?,?,?,?)`);
  const j1 = ij.run('Sr. React Developer','Engineering','Remote','Full-time',2000000,3000000,'Active','Senior React Developer with 6+ years. React, TypeScript, AWS required.').lastInsertRowid;
  const j2 = ij.run('DevOps Engineer','Infrastructure','Bengaluru','Full-time',1800000,2500000,'Active','AWS, Kubernetes, Docker, CI/CD expertise required.').lastInsertRowid;
  const j3 = ij.run('Product Manager','Product','Mumbai','Full-time',2500000,3500000,'Active','Define product strategy. Agile experience required.').lastInsertRowid;
  const j4 = ij.run('Data Scientist','Analytics','Remote','Full-time',2200000,3200000,'Active','ML, NLP, Python, TensorFlow skills required.').lastInsertRowid;
  const j5 = ij.run('UX Designer','Design','Delhi NCR','Full-time',1200000,1800000,'Active','Figma, UX Research, Prototyping expertise.').lastInsertRowid;
  const j6 = ij.run('Backend Lead','Engineering','Pune','Full-time',3000000,4500000,'Paused','Node.js, Go, microservices, distributed systems.').lastInsertRowid;

  const ic = db.prepare(`INSERT INTO candidates (name,email,phone,location,experience_years,current_ctc,expected_ctc,notice_period,skills,source) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  const c1 = ic.run('Priya Sharma','priya.sharma@gmail.com','+91-9876543210','Bengaluru',8,1800000,2600000,30,JSON.stringify(['React','TypeScript','GraphQL','Node.js','AWS']),'LinkedIn').lastInsertRowid;
  const c2 = ic.run('Rahul Verma','rahul.verma@outlook.com','+91-9812345678','Hyderabad',5,1400000,2000000,45,JSON.stringify(['AWS','Kubernetes','Docker','Terraform']),'Naukri').lastInsertRowid;
  const c3 = ic.run('Anjali Mehta','anjali.mehta@yahoo.com','+91-9898989898','Mumbai',6,2000000,2800000,60,JSON.stringify(['Product Strategy','Agile','JIRA']),'Referral').lastInsertRowid;
  const c4 = ic.run('Siddharth Nair','siddharth.nair@gmail.com','+91-9765432100','Chennai',4,1500000,2200000,30,JSON.stringify(['Python','Machine Learning','TensorFlow','SQL']),'LinkedIn').lastInsertRowid;
  const c5 = ic.run('Kavya Reddy','kavya.reddy@gmail.com','+91-9654321000','Delhi',3,900000,1500000,15,JSON.stringify(['Figma','UX Research','Prototyping']),'Careers Page').lastInsertRowid;
  const c6 = ic.run('Arjun Kapoor','arjun.kapoor@gmail.com','+91-9543210001','Pune',10,2800000,4000000,90,JSON.stringify(['Node.js','Go','Microservices','PostgreSQL']),'LinkedIn').lastInsertRowid;
  const c7 = ic.run('Neha Agarwal','neha.agarwal@gmail.com','+91-9432100002','Bengaluru',6,1600000,2400000,30,JSON.stringify(['React','Redux','Next.js']),'Naukri').lastInsertRowid;
  const c8 = ic.run('Rohan Desai','rohan.desai@gmail.com','+91-9321000003','Mumbai',5,1500000,2200000,30,JSON.stringify(['React','GraphQL','TypeScript']),'LinkedIn').lastInsertRowid;

  const ia = db.prepare(`INSERT INTO applications (candidate_id,job_id,stage,score,notes) VALUES (?,?,?,?,?)`);
  const a1 = ia.run(c1,j1,'Interview',92,'Strong React skills').lastInsertRowid;
  const a2 = ia.run(c2,j2,'Screening',78,'Good AWS knowledge').lastInsertRowid;
  const a3 = ia.run(c3,j3,'Offer',95,'Excellent candidate, CEO loved her').lastInsertRowid;
  const a4 = ia.run(c4,j4,'Assessment',87,'Strong ML background').lastInsertRowid;
  const a5 = ia.run(c5,j5,'Applied',81,'Great Figma portfolio').lastInsertRowid;
  ia.run(c6,j6,'Rejected',58,'Did not show up for interview');
  ia.run(c7,j1,'Screening',74,'React good, TS lacking');
  ia.run(c8,j1,'Assessment',82,'Good GraphQL knowledge');

  const ii = db.prepare(`INSERT INTO interviews (application_id,interview_type,scheduled_at,interviewer,status,meeting_link) VALUES (?,?,?,?,?,?)`);
  ii.run(a1,'Technical','2026-04-05 11:00:00','Rohit Bansal','Scheduled','https://meet.google.com/abc-defg-hij');
  ii.run(a4,'Case Study','2026-04-06 14:00:00','Sonal Gupta','Scheduled','https://meet.google.com/xyz-abcd-efg');
  ii.run(a3,'Final','2026-04-01 15:30:00','CEO Panel','Completed','https://zoom.us/j/789012');

  const iact = db.prepare(`INSERT INTO activities (type,message,entity_type,entity_id) VALUES (?,?,?,?)`);
  iact.run('hire','Anjali Mehta accepted the offer for Product Manager','candidate',c3);
  iact.run('interview','Interview scheduled with Priya Sharma for Apr 5','interview',1);
  iact.run('job','New job posted: Sr. React Developer — 3 applicants','job',j1);
  iact.run('assessment','Siddharth Nair completed assessment (score: 87%)','candidate',c4);
  iact.run('sourcing','5 new candidates sourced from LinkedIn for DevOps','job',j2);

  console.log('✅ Database seeded successfully');
}

module.exports = { db, initDatabase };
