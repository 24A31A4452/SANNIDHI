import { Pool } from 'pg';
import { newDb, DataType } from 'pg-mem';
import bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;

let pool: any;
let isRealPostgres = false;

export function isUsingRealPostgres(): boolean {
  return isRealPostgres;
}

const DB_STORAGE_FILE = path.resolve(process.cwd(), 'server', 'data', 'database_state.json');
const PERSISTED_TABLES = [
  'departments',
  'classes',
  'subjects',
  'faculty',
  'students',
  'users',
  'otps',
  'attendance_records',
  'settings',
  'student_daily_scores',
];

let saveTimeout: any = null;

export async function persistDatabaseToDisk() {
  if (isRealPostgres || !pool || process.env.VERCEL) return;
  try {
    const data: Record<string, any[]> = {};
    for (const table of PERSISTED_TABLES) {
      try {
        const res = await pool.query(`SELECT * FROM ${table}`);
        data[table] = res.rows;
      } catch (e) {
        data[table] = [];
      }
    }
    const dir = path.dirname(DB_STORAGE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_STORAGE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn('⚠️ Could not write database state to disk:', err);
  }
}

export function scheduleDiskSave() {
  if (isRealPostgres || process.env.VERCEL) return;
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    persistDatabaseToDisk();
  }, 300);
}

export async function initDb(): Promise<any> {
  if (pool) return pool;

  if (DATABASE_URL) {
    try {
      console.log('🔗 Connecting to Cloud PostgreSQL database...');
      const isLocal = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
      const realPool = new Pool({
        connectionString: DATABASE_URL,
        ssl: isLocal ? false : { rejectUnauthorized: false },
      });
      await realPool.query('SELECT 1');
      console.log('✅ Connected to external PostgreSQL database successfully.');
      pool = realPool;
      isRealPostgres = true;
      await runMigrations(pool);

      // Verify if master data is seeded; if fresh, seed automatically
      try {
        const checkRes = await pool.query('SELECT count(*) FROM users');
        if (parseInt(checkRes.rows[0].count, 10) === 0) {
          console.log('🌱 Cloud database is fresh. Seeding all 73 students, Dr. V. Radhika, and Admin...');
          await seedInitialData(pool);
        } else {
          console.log(`📊 Cloud database already initialized with ${checkRes.rows[0].count} registered accounts.`);
        }
      } catch (seedErr) {
        console.warn('⚠️ Seeding check error:', seedErr);
      }

      return pool;
    } catch (err) {
      console.warn('⚠️ Could not connect to external PostgreSQL, initializing local PostgreSQL engine fallback...', err);
    }
  }

  // Pure PostgreSQL relational engine initialization (pg-mem adapter)
  console.log('🐘 Initializing PostgreSQL Relational Engine...');
  const memDb = newDb();

  // Register common PostgreSQL functions
  memDb.public.registerFunction({
    name: 'now',
    returns: memDb.public.getType(DataType.timestamp),
    implementation: () => new Date(),
  });

  memDb.public.registerFunction({
    name: 'round',
    args: [memDb.public.getType(DataType.float), memDb.public.getType(DataType.integer)],
    returns: memDb.public.getType(DataType.float),
    implementation: (val: number, decimals: number) => {
      const factor = Math.pow(10, decimals || 0);
      return Math.round(val * factor) / factor;
    },
  });

  memDb.public.registerFunction({
    name: 'least',
    args: [memDb.public.getType(DataType.float), memDb.public.getType(DataType.float)],
    returns: memDb.public.getType(DataType.float),
    implementation: (a: number, b: number) => Math.min(a, b),
  });

  memDb.public.registerFunction({
    name: 'greatest',
    args: [memDb.public.getType(DataType.float), memDb.public.getType(DataType.float)],
    returns: memDb.public.getType(DataType.float),
    implementation: (a: number, b: number) => Math.max(a, b),
  });

  memDb.public.registerFunction({
    name: 'replace',
    args: [memDb.public.getType(DataType.text), memDb.public.getType(DataType.text), memDb.public.getType(DataType.text)],
    returns: memDb.public.getType(DataType.text),
    implementation: (str: string, from: string, to: string) => (str ? str.split(from).join(to) : str),
  });

  const adapter = memDb.adapters.createPg();
  const rawPool = new adapter.Pool();
  console.log('✅ PostgreSQL Engine initialized successfully.');

  // Wrap query to auto-persist mutations to disk storage
  const originalQuery = rawPool.query.bind(rawPool);
  rawPool.query = async (...args: any[]) => {
    const res = await originalQuery(...args);
    const sql = typeof args[0] === 'string' ? args[0].toUpperCase() : (args[0]?.text || '').toUpperCase();
    if (sql.includes('INSERT') || sql.includes('UPDATE') || sql.includes('DELETE') || sql.includes('DROP')) {
      scheduleDiskSave();
    }
    return res;
  };
  pool = rawPool;

  await runMigrations(pool);

  // Check if persistent disk storage exists
  let restored = false;
  if (!process.env.VERCEL && fs.existsSync(DB_STORAGE_FILE)) {
    try {
      console.log('📂 Restoring database state from disk storage (data/database_state.json)...');
      const raw = fs.readFileSync(DB_STORAGE_FILE, 'utf8');
      const data = JSON.parse(raw);
      for (const table of PERSISTED_TABLES) {
        const rows = data[table] || [];
        for (const row of rows) {
          const cols = Object.keys(row);
          if (cols.length === 0) continue;
          const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
          await pool.query(
            `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
            Object.values(row)
          );
        }
      }
      // Guarantee clean slate for attendance records and student scores
      await pool.query('DELETE FROM attendance_records');
      await pool.query('DELETE FROM student_daily_scores');
      await pool.query('UPDATE students SET total_classes = 0, attended_classes = 0, attendance_percentage = 0.0');
      console.log('✅ Database state restored from disk. Attendance logs cleared & student attendance verified at 0.0%.');
      restored = true;
    } catch (err) {
      console.warn('⚠️ Disk restore failed, falling back to master seed:', err);
      restored = false;
    }
  }

  if (!restored) {
    await seedInitialData(pool);
    if (!process.env.VERCEL) {
      await persistDatabaseToDisk();
    }
  }

  return pool;
}

export function getPool() {
  if (!pool) throw new Error('Database not initialized. Call initDb() first.');
  return pool;
}

async function runMigrations(db: any) {
  console.log('📦 Running PostgreSQL schema migrations...');

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      username VARCHAR(64) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL,
      name VARCHAR(128) NOT NULL,
      email VARCHAR(128) NOT NULL,
      is_active BOOLEAN DEFAULT TRUE,
      is_first_login BOOLEAN DEFAULT FALSE,
      must_change_password BOOLEAN DEFAULT FALSE,
      department_id VARCHAR(64),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS otps (
      id VARCHAR(64) PRIMARY KEY,
      email VARCHAR(128) NOT NULL,
      user_id VARCHAR(64) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      attempts INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id VARCHAR(64) PRIMARY KEY,
      code VARCHAR(16) UNIQUE NOT NULL,
      name VARCHAR(128) NOT NULL,
      description TEXT,
      head_of_department VARCHAR(128) NOT NULL,
      student_count INT DEFAULT 0,
      faculty_count INT DEFAULT 0,
      total_classes INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faculty (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64),
      faculty_id VARCHAR(32) UNIQUE NOT NULL,
      full_name VARCHAR(128) NOT NULL,
      email VARCHAR(128) NOT NULL,
      phone_number VARCHAR(32) NOT NULL,
      department_id VARCHAR(64) NOT NULL,
      department_name VARCHAR(128) NOT NULL,
      designation VARCHAR(64) NOT NULL,
      qualification VARCHAR(128) NOT NULL,
      account_status VARCHAR(16) DEFAULT 'active',
      assigned_classes TEXT DEFAULT '[]',
      assigned_subjects TEXT DEFAULT '[]',
      joining_date VARCHAR(32) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id VARCHAR(64) PRIMARY KEY,
      subject_code VARCHAR(32) NOT NULL,
      subject_name VARCHAR(128) NOT NULL,
      department_id VARCHAR(64) NOT NULL,
      department_name VARCHAR(128) NOT NULL,
      academic_year VARCHAR(32) NOT NULL,
      semester INT NOT NULL,
      year INT NOT NULL,
      credits INT NOT NULL,
      type VARCHAR(32) NOT NULL,
      assigned_faculty_id VARCHAR(64),
      assigned_faculty_name VARCHAR(128)
    );

    CREATE TABLE IF NOT EXISTS classes (
      id VARCHAR(64) PRIMARY KEY,
      department_id VARCHAR(64) NOT NULL,
      department_name VARCHAR(128) NOT NULL,
      year INT NOT NULL,
      section VARCHAR(16) NOT NULL,
      academic_year VARCHAR(32) NOT NULL,
      class_teacher_id VARCHAR(64),
      class_teacher_name VARCHAR(128),
      class_representative_roll_no VARCHAR(32),
      class_representative_name VARCHAR(128),
      student_count INT DEFAULT 0,
      room_number VARCHAR(32),
      cr_authorized BOOLEAN DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS students (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64),
      full_name VARCHAR(128) NOT NULL,
      roll_number VARCHAR(32) UNIQUE NOT NULL,
      email VARCHAR(128) NOT NULL,
      phone_number VARCHAR(32) NOT NULL,
      parent_name VARCHAR(128) NOT NULL,
      parent_contact_number VARCHAR(32) NOT NULL,
      department_id VARCHAR(64) NOT NULL,
      department_name VARCHAR(128) NOT NULL,
      academic_year VARCHAR(32) NOT NULL,
      year INT NOT NULL,
      section VARCHAR(16) NOT NULL,
      admission_year INT NOT NULL,
      account_status VARCHAR(16) DEFAULT 'active',
      is_class_representative BOOLEAN DEFAULT FALSE,
      authorized_for_cr BOOLEAN DEFAULT FALSE,
      representative_role VARCHAR(32) DEFAULT 'CR',
      attendance_percentage FLOAT DEFAULT 0.0,
      total_classes INT DEFAULT 0,
      attended_classes INT DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id VARCHAR(64) PRIMARY KEY,
      department_id VARCHAR(64) NOT NULL,
      department_name VARCHAR(128) NOT NULL,
      academic_year VARCHAR(32) NOT NULL,
      year INT NOT NULL,
      section VARCHAR(16) NOT NULL,
      subject_id VARCHAR(64) NOT NULL,
      subject_name VARCHAR(128) NOT NULL,
      subject_code VARCHAR(32) NOT NULL,
      date VARCHAR(32) NOT NULL,
      period INT NOT NULL,
      marked_by_user_id VARCHAR(64) NOT NULL,
      marked_by_name VARCHAR(128) NOT NULL,
      marked_by_role VARCHAR(32) NOT NULL,
      total_students INT NOT NULL,
      present_count INT NOT NULL,
      absent_count INT NOT NULL,
      attendance_percentage FLOAT NOT NULL,
      entries TEXT NOT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key VARCHAR(64) PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_daily_scores (
      id VARCHAR(64) PRIMARY KEY,
      student_id VARCHAR(64) NOT NULL,
      roll_number VARCHAR(32) NOT NULL,
      date VARCHAR(32) NOT NULL,
      total_periods INT NOT NULL,
      present_periods INT NOT NULL,
      absent_periods INT NOT NULL,
      daily_adjustment FLOAT NOT NULL,
      cumulative_score FLOAT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, date)
    );

    -- High-Performance Indexes for Instant Lookups
    CREATE INDEX IF NOT EXISTS idx_users_username ON users (username);
    CREATE INDEX IF NOT EXISTS idx_students_roll ON students (roll_number);
    CREATE INDEX IF NOT EXISTS idx_students_dept ON students (department_id);
    CREATE INDEX IF NOT EXISTS idx_faculty_id ON faculty (faculty_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_records_dept ON attendance_records (department_id, year, section);
    CREATE INDEX IF NOT EXISTS idx_otps_user_id ON otps (user_id);
    CREATE INDEX IF NOT EXISTS idx_student_daily_scores_std ON student_daily_scores (student_id, date);
    CREATE INDEX IF NOT EXISTS idx_student_daily_scores_date ON student_daily_scores (date);

    -- Ensure CSD0001 is active and remove deprecated FAC2021001
    DELETE FROM faculty WHERE faculty_id = 'FAC2021001';
    DELETE FROM users WHERE username = 'FAC2021001' OR username = 'CDS0001';
    UPDATE classes SET class_teacher_id = 'CSD0001', class_teacher_name = 'Dr. V. Radhika' WHERE class_teacher_id = 'FAC2021001';
    UPDATE users SET email = 'csd0001@gmail.com' WHERE username = 'CSD0001';
    UPDATE faculty SET email = 'csd0001@gmail.com' WHERE faculty_id = 'CSD0001';
    UPDATE faculty SET email = 'priya.sundaram@gmail.com' WHERE faculty_id = 'FAC2021002';

    -- Passwords Configuration: Admin = PEC@1234!, Faculty 1st login = DS@PRAG
    UPDATE users SET password_hash = '${bcrypt.hashSync('PEC@1234!', 10)}', is_first_login = false, must_change_password = false WHERE username = 'admin';
    UPDATE users SET password_hash = '${bcrypt.hashSync('DS@PRAG', 10)}', is_first_login = false, must_change_password = false WHERE role = 'faculty';

    -- Synchronize all faculty accounts to users table so any Faculty ID can immediately log in with DS@PRAG
    INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password, department_id)
    SELECT 'acc-' || LOWER(faculty_id), UPPER(faculty_id), '${bcrypt.hashSync('DS@PRAG', 10)}', 'faculty', full_name, email, true, false, false, department_id
    FROM faculty
    ON CONFLICT (username) DO UPDATE SET password_hash = '${bcrypt.hashSync('DS@PRAG', 10)}', name = EXCLUDED.name, email = EXCLUDED.email, department_id = EXCLUDED.department_id, is_first_login = false, must_change_password = false;

    -- Ensure Student 24A31A4415 is designated as GR (Girls Representative) with full roll call authorization
    UPDATE students SET is_class_representative = true, authorized_for_cr = true, representative_role = 'GR' WHERE roll_number = '24A31A4415';
    UPDATE users SET is_first_login = false, must_change_password = false WHERE username = '24A31A4415';

    -- Synchronize department counters to match live faculty & student records
    UPDATE departments SET student_count = 72, faculty_count = 1, total_classes = 1 WHERE code = 'CSE(DS)';
    UPDATE departments SET student_count = 0, faculty_count = 1, total_classes = 1 WHERE code = 'CSE';
    UPDATE departments SET student_count = 0, faculty_count = 0, total_classes = 0 WHERE code != 'CSE(DS)' AND code != 'CSE';
  `);

  // Day 1 Clean Slate: Ensure all past attendance logs are cleared and all student attendance is strictly 0.0%
  try {
    await db.query(`
      DELETE FROM attendance_records;
      DELETE FROM student_daily_scores;
      UPDATE students SET total_classes = 0, attended_classes = 0, attendance_percentage = 0.0;
    `);
    console.log('✅ Clean Slate Active: All attendance logs cleared and all students set to 0.0% attendance.');
  } catch (resetErr) {
    console.warn('⚠️ Clean Slate notice:', resetErr);
  }

  console.log('✅ PostgreSQL Schema migrations & indexes complete. Faculty emails updated to @gmail.com.');
}

async function seedInitialData(db: any) {
  console.log('🌱 Seeding PostgreSQL master data with bcrypt hashed credentials...');

  const adminHash = bcrypt.hashSync('PEC@1234!', 10);
  const facultyHash = bcrypt.hashSync('DS@PRAG', 10);
  const defaultStudentHash = bcrypt.hashSync('pragati2026', 10);

  // 1. Core Users (Admin & Faculty)
  await db.query(`
    INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password)
    VALUES 
      ('acc-admin', 'admin', '${adminHash}', 'admin', 'Academic Administrator', 'admin@SANNIDHI .edu', true, false, false),
      ('acc-fac-csd', 'CSD0001', '${facultyHash}', 'faculty', 'Dr. V. Radhika', 'csd0001@gmail.com', true, true, true)
    ON CONFLICT (username) DO NOTHING;
  `);

  // 2. Departments
  await db.query(`
    INSERT INTO departments (id, code, name, description, head_of_department, student_count, faculty_count, total_classes)
    VALUES 
      ('dept-cseds', 'CSE(DS)', 'Computer Science & Engineering (Data Science)', 'Department of CSE - Data Science & Advanced AI', 'Dr. V. Radhika', 72, 1, 1),
      ('dept-cse', 'CSE', 'Computer Science & Engineering', 'Department of Computer Science and Engineering & AI', 'Dr. Ramesh Sharma', 0, 1, 1),
      ('dept-ece', 'ECE', 'Electronics & Communication Engineering', 'Department of Electronics and VLSI Design', 'Dr. Ananya Mukherjee', 0, 0, 0),
      ('dept-it', 'IT', 'Information Technology', 'Department of Cloud Computing & Software Architecture', 'Dr. Rajesh Kulkarni', 0, 0, 0),
      ('dept-mech', 'MECH', 'Mechanical Engineering', 'Department of Mechanical & Robotics Design', 'Prof. Vikram Joshi', 0, 0, 0),
      ('dept-civil', 'CIVIL', 'Civil Engineering', 'Department of Structural & Environmental Engineering', 'Dr. Meera Sundar', 0, 0, 0)
    ON CONFLICT (code) DO NOTHING;
  `);

  // 3. Faculty
  const csdClasses = JSON.stringify([
    {
      departmentId: 'dept-cseds',
      departmentName: 'Computer Science & Engineering (Data Science)',
      year: 3,
      section: 'A',
      subjectId: 'sub-ds301',
      subjectName: 'Data Analytics & Visualization',
      subjectCode: 'DS301',
    },
    {
      departmentId: 'dept-cseds',
      departmentName: 'Computer Science & Engineering (Data Science)',
      year: 3,
      section: 'A',
      subjectId: 'sub-ds302',
      subjectName: 'Machine Learning Foundations',
      subjectCode: 'DS302',
    },
  ]);

  const facClasses = JSON.stringify([
    {
      departmentId: 'dept-cseds',
      departmentName: 'Computer Science & Engineering (Data Science)',
      year: 3,
      section: 'A',
      subjectId: 'sub-ds301',
      subjectName: 'Data Analytics & Visualization',
      subjectCode: 'DS301',
    },
    {
      departmentId: 'dept-cse',
      departmentName: 'Computer Science & Engineering',
      year: 3,
      section: 'A',
      subjectId: 'sub-cs501',
      subjectName: 'Data Structures & Algorithms',
      subjectCode: 'CS501',
    },
  ]);

  await db.query(`
    INSERT INTO faculty (id, user_id, faculty_id, full_name, email, phone_number, department_id, department_name, designation, qualification, account_status, assigned_classes, assigned_subjects, joining_date)
    VALUES 
      ('fac-csd', 'acc-fac-csd', 'CSD0001', 'Dr. V. Radhika', 'csd0001@gmail.com', '9876543212', 'dept-cseds', 'Computer Science & Engineering (Data Science)', 'Professor & HOD', 'Ph.D. in Data Science', 'active', '${csdClasses.replace(/'/g, "''")}', '["sub-ds301","sub-ds302"]', '2019-06-01'),
      ('fac-2', null, 'FAC2021002', 'Prof. Priya Sundaram', 'priya.sundaram@gmail.com', '9876543211', 'dept-cse', 'Computer Science & Engineering', 'Associate Professor', 'M.Tech', 'active', '[]', '["sub-cs503"]', '2020-01-10')
    ON CONFLICT (faculty_id) DO NOTHING;
  `);

  // 4. Subjects
  await db.query(`
    INSERT INTO subjects (id, subject_code, subject_name, department_id, department_name, academic_year, semester, year, credits, type, assigned_faculty_id, assigned_faculty_name)
    VALUES 
      ('sub-ds301', 'DS301', 'Data Analytics & Visualization', 'dept-cseds', 'Computer Science & Engineering (Data Science)', '2026-2027', 5, 3, 4, 'Theory', 'fac-csd', 'Dr. V. Radhika'),
      ('sub-ds302', 'DS302', 'Machine Learning Foundations', 'dept-cseds', 'Computer Science & Engineering (Data Science)', '2026-2027', 5, 3, 4, 'Theory', 'fac-csd', 'Dr. V. Radhika'),
      ('sub-cs501', 'CS501', 'Data Structures & Algorithms', 'dept-cse', 'Computer Science & Engineering', '2024-2025', 5, 3, 4, 'Theory', 'fac-1', 'Dr. Ramesh Sharma'),
      ('sub-cs502', 'CS502', 'Operating Systems', 'dept-cse', 'Computer Science & Engineering', '2024-2025', 5, 3, 4, 'Theory', 'fac-1', 'Dr. Ramesh Sharma')
    ON CONFLICT (id) DO NOTHING;
  `);

  // 5. Classes
  await db.query(`
    INSERT INTO classes (id, department_id, department_name, year, section, academic_year, class_teacher_id, class_teacher_name, class_representative_roll_no, class_representative_name, student_count, room_number, cr_authorized)
    VALUES 
      ('cls-cseds-3a', 'dept-cseds', 'Computer Science & Engineering (Data Science)', 3, 'A', '2026-2027', 'CSD0001', 'Dr. V. Radhika', '24A31A4401', 'ALLA PAVITHRA', 72, 'LH-401', true),
      ('cls-cse-3a', 'dept-cse', 'Computer Science & Engineering', 3, 'A', '2024-2025', 'CSD0001', 'Dr. V. Radhika', '21CS001', 'Aarav Sharma', 15, 'LH-301', true)
    ON CONFLICT (id) DO NOTHING;
  `);

  // 6. Pragati Engineering College Student Roster (from uploaded official sheet)
  const pragatiStudents = [
    { roll: '24A31A4401', name: 'ALLA PAVITHRA' },
    { roll: '24A31A4402', name: 'ANKANA LEELA GANESWARI BHAVANI' },
    { roll: '24A31A4403', name: 'ASWITHA SAI GADDE' },
    { roll: '24A31A4404', name: 'AVUGUDDI PRAVALIKA' },
    { roll: '24A31A4405', name: 'BANDI MANI SATYA RAGHAVA' },
    { roll: '24A31A4406', name: 'CHANDALA ANUSHA' },
    { roll: '24A31A4407', name: 'DARISI SURYA HARSHITA' },
    { roll: '24A31A4408', name: 'DODDA VANDANA' },
    { roll: '24A31A4409', name: 'DONIPUDI LAKSHMI PRASANNA' },
    { roll: '24A31A4410', name: 'GANTA MADHULATHA' },
    { roll: '24A31A4411', name: 'GOLAGANI RUPA SRI' },
    { roll: '24A31A4412', name: 'GOLLAPALLI MADHU PRIYANKA' },
    { roll: '24A31A4413', name: 'KALLAPALLI SRI BHANDHAVI' },
    { roll: '24A31A4414', name: 'KILLADI PRAVALLIKA' },
    { roll: '24A31A4415', name: 'KOTIPALLI AMMANI', isGR: true, crAuth: true },
    { roll: '24A31A4416', name: 'MADUGULA YAMUNA' },
    { roll: '24A31A4417', name: 'MEDAPATI BHAVYA SRI' },
    { roll: '24A31A4418', name: 'MULAKALA PAVITRA' },
    { roll: '24A31A4419', name: 'NARALA MOHAN SANDHYA' },
    { roll: '24A31A4420', name: 'PAMIDIPALLI SAILAKSHMI' },
    { roll: '24A31A4421', name: 'PETTA SATYA SANGEETHA' },
    { roll: '24A31A4422', name: 'PIDUGU SIRI' },
    { roll: '24A31A4423', name: 'PUTTA DEVI KIRANMAYI' },
    { roll: '24A31A4424', name: 'SAMMITI ANU' },
    { roll: '24A31A4425', name: 'SARAKANAM MANJULA VEERA SIVA DURGA' },
    { roll: '24A31A4426', name: 'SRI VATSAVAYA SAI ISHITHA VARMA' },
    { roll: '24A31A4427', name: 'THOTADA APARNA', isAGR: true, crAuth: true },
    { roll: '24A31A4428', name: 'VALLURI SWATHI' },
    { roll: '24A31A4429', name: 'VIJAYA GREESHMA LATHA KANCHARLA' },
    { roll: '24A31A4430', name: 'VUNDAVALLI SURYA AISHWARYAMBIKA' },
    { roll: '24A31A4431', name: 'YANAPU PRAVALLIKA' },
    { roll: '24A31A4432', name: 'ADDURI VENKATA SURYA VARDHAN VARMA' },
    { roll: '24A31A4433', name: 'BOKKA SRIRAM KUMAR' },
    { roll: '24A31A4434', name: 'BUDIDA CHARAN SAI' },
    { roll: '24A31A4435', name: 'CHINTA RAGHU VEER' },
    { roll: '24A31A4436', name: 'CHINTHA CHARAN' },
    { roll: '24A31A4437', name: 'CHIRAPA PRABHUKUMAR' },
    { roll: '24A31A4438', name: 'CHOLLA VENKATA SAI AKHIL', isACR: true, crAuth: true },
    { roll: '24A31A4439', name: 'GOLLAPALLI SAI VENKATA DHEERAJ' },
    { roll: '24A31A4440', name: 'GUNTREDDI GUNASHEKHAR' },
    { roll: '24A31A4441', name: 'GUTTHULA SYAM TEJA' },
    { roll: '24A31A4442', name: 'KANUMURI HARITH VENKATA NAGA SAI VARMA' },
    { roll: '24A31A4443', name: 'KETHINEEDI SIVA SAI SASHANTH' },
    { roll: '24A31A4444', name: 'KOMMU GNAN CHARLES' },
    { roll: '24A31A4445', name: 'MAHANTHI SANJAY BABU' },
    { roll: '24A31A4446', name: 'MALLIDI CH SRIHARINADHA VARDHANA REDDY' },
    { roll: '24A31A4447', name: 'MARKONDA PATNAIK SARATH' },
    { roll: '24A31A4448', name: 'MASA CHARAN KUMAR' },
    { roll: '24A31A4449', name: 'MUNUKOTI HARI SAINADH' },
    { roll: '24A31A4450', name: 'MUTHI PRAVEEN' },
    { roll: '24A31A4451', name: 'PALLA VISHAL KUMAR' },
    { roll: '24A31A4452', name: 'PATTA RAJA SAIRAM', isCR: true, crAuth: true },
    { roll: '24A31A4453', name: 'PONNADA HARSHA SRIVARDHAN' },
    { roll: '24A31A4454', name: 'RACHAMADUGU PREM SAI' },
    { roll: '24A31A4455', name: 'RAJALA YOGI' },
    { roll: '24A31A4456', name: 'RAMANA VEERA BABU' },
    { roll: '24A31A4457', name: 'RAMU PAWAN VENKATA SRI GANESH' },
    { roll: '24A31A4458', name: 'REVANTH VIHARI YADAV PALLA' },
    { roll: '24A31A4459', name: 'SARIPELLA RAM GOPAL VARMA' },
    { roll: '24A31A4460', name: 'SUNKARA KARTHIKEYA' },
    { roll: '24A31A4461', name: 'SURAMPUDI SANTHOSH' },
    { roll: '24A31A4462', name: 'THELLA ARMAN' },
    { roll: '24A31A4463', name: 'UPPU VEERABHADRA' },
    { roll: '24A31A4464', name: 'VEERA MANOJ BANDARU' },
    { roll: '24A31A4465', name: 'YANNAMAREDDY SANTOSH REDDY' },
    { roll: '24A31A4466', name: 'YENDRU SAI VENKAT' },
    { roll: '25A35A4401', name: 'CHANDRA LAVANYA' },
    { roll: '25A35A4402', name: 'GOWROJU GUNASRI' },
    { roll: '25A35A4403', name: 'JODA DHEENA' },
    { roll: '25A35A4404', name: 'GADI NAGESWARA RAO' },
    { roll: '25A35A4405', name: 'MYNAM SRI RAM' },
    { roll: '25A35A4406', name: 'SURAMPUDI VINAY KUMAR' },
    // Also include standard test student
    { roll: '21CS001', name: 'Aarav Sharma', isCr: true, crAuth: true },
  ];

  const userRows: string[] = [];
  const studentRows: string[] = [];

  for (let i = 0; i < pragatiStudents.length; i++) {
    const s = pragatiStudents[i];
    const stdId = `std-${s.roll.toLowerCase()}`;
    const accId = `acc-${s.roll.toLowerCase()}`;
    const email = `${s.roll.toLowerCase()}@pragati.ac.in`;
    const phone = `98480${(10000 + i).toString().slice(1)}`;
    const isCr = !!s.isCr;
    const crAuth = !!s.crAuth;
    const escapedName = s.name.replace(/'/g, "''");

    userRows.push(`('${accId}', '${s.roll}', '${defaultStudentHash}', 'student', '${escapedName}', '${email}', true, true, true, 'dept-cseds')`);
    studentRows.push(`('${stdId}', '${accId}', '${escapedName}', '${s.roll}', '${email}', '${phone}', 'Parent of ${escapedName.split(' ')[0]}', '98490${(10000 + i).toString().slice(1)}', 'dept-cseds', 'Computer Science & Engineering (Data Science)', '2026-2027', 3, 'A', 2024, 'active', ${isCr}, ${crAuth}, 0.0, 0, 0)`);
  }

  // High-Speed Multi-Row Batch Inserts (Executes in <10ms instead of 146 sequential queries)
  await db.query(`
    INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password, department_id)
    VALUES 
      ${userRows.join(',\n      ')}
    ON CONFLICT (username) DO NOTHING;
  `);

  await db.query(`
    INSERT INTO students (id, user_id, full_name, roll_number, email, phone_number, parent_name, parent_contact_number, department_id, department_name, academic_year, year, section, admission_year, account_status, is_class_representative, authorized_for_cr, attendance_percentage, total_classes, attended_classes)
    VALUES 
      ${studentRows.join(',\n      ')}
    ON CONFLICT (roll_number) DO NOTHING;
  `);

  console.log(`✅ PostgreSQL Master seeding complete. Seeded ${pragatiStudents.length} students with clean Day 1 state (0.0% attendance, default password 'pragati2026').`);
}
