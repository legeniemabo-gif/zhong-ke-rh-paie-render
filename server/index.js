import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { query, pool } from './db.js';

const app = express();
const PORT = process.env.PORT || 10000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const ok = (res, data, status = 200) => res.status(status).json(data);
const fail = (res, error, status = 500) => {
  console.error(error);
  return res.status(status).json({ error: error.message || String(error) });
};

app.get('/api/health', async (_req, res) => {
  try {
    const r = await query('select now() as database_time, current_database() as database');
    ok(res, { status: 'ok', service: 'zhong-ke-rh-paie', ...r.rows[0] });
  } catch (e) { fail(res, e, 503); }
});

app.get('/api/organization', async (_req, res) => {
  try {
    const departments = await query('select * from departments where active=true order by sort_order,name');
    const services = await query('select * from services where active=true order by sort_order,name');
    ok(res, { departments: departments.rows, services: services.rows });
  } catch (e) { fail(res, e); }
});

app.get('/api/dashboard', async (_req, res) => {
  try {
    const kpi = await query(`select count(*)::int total_employees,
      count(*) filter(where status='ACTIF')::int active_employees,
      coalesce(sum(base_salary),0)::numeric payroll_base from employees`);
    const byDepartment = await query(`select d.code,d.name,count(e.id)::int employee_count
      from departments d left join employees e on e.department_code=d.code
      group by d.code,d.name,d.sort_order order by d.sort_order`);
    const alerts = await query(`select
      (select count(*) from contracts where end_date between current_date and current_date + interval '30 days')::int contracts_expiring,
      (select count(*) from medical_visits where next_visit_date between current_date and current_date + interval '30 days')::int medical_due,
      (select count(*) from ppe_issues where next_renewal_date between current_date and current_date + interval '30 days')::int ppe_due`);
    ok(res, { ...kpi.rows[0], byDepartment: byDepartment.rows, alerts: alerts.rows[0] });
  } catch (e) { fail(res, e); }
});

app.get('/api/employees', async (req, res) => {
  try {
    const { department, status, search } = req.query;
    const params = [];
    const clauses = [];
    if (department) { params.push(department); clauses.push(`e.department_code=$${params.length}`); }
    if (status) { params.push(status); clauses.push(`e.status=$${params.length}`); }
    if (search) { params.push(`%${search}%`); clauses.push(`(e.employee_no ilike $${params.length} or e.first_name ilike $${params.length} or e.last_name ilike $${params.length})`); }
    const where = clauses.length ? `where ${clauses.join(' and ')}` : '';
    const r = await query(`select e.*,d.name department_name,s.name service_name from employees e
      left join departments d on d.code=e.department_code left join services s on s.code=e.service_code
      ${where} order by e.created_at desc`, params);
    ok(res, r.rows);
  } catch (e) { fail(res, e); }
});

app.get('/api/employees/:id', async (req, res) => {
  try {
    const r = await query(`select e.*,d.name department_name,s.name service_name from employees e
      left join departments d on d.code=e.department_code left join services s on s.code=e.service_code where e.id=$1`, [req.params.id]);
    if (!r.rows[0]) return fail(res, new Error('Employé introuvable'), 404);
    ok(res, r.rows[0]);
  } catch (e) { fail(res, e); }
});

app.post('/api/employees', async (req, res) => {
  try {
    const x = req.body;
    const r = await query(`insert into employees(employee_no,first_name,last_name,gender,phone,email,hire_date,department_code,service_code,job_title,contract_type,status,base_salary)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *`,
      [x.employee_no,x.first_name,x.last_name,x.gender||null,x.phone||null,x.email||null,x.hire_date,x.department_code||null,x.service_code||null,x.job_title||null,x.contract_type||null,x.status||'ACTIF',Number(x.base_salary||0)]);
    ok(res, r.rows[0], 201);
  } catch (e) { fail(res, e, e.code === '23505' ? 409 : 500); }
});

app.put('/api/employees/:id', async (req, res) => {
  try {
    const x=req.body;
    const r=await query(`update employees set employee_no=$1,first_name=$2,last_name=$3,gender=$4,phone=$5,email=$6,hire_date=$7,department_code=$8,service_code=$9,job_title=$10,contract_type=$11,status=$12,base_salary=$13,updated_at=now() where id=$14 returning *`,
      [x.employee_no,x.first_name,x.last_name,x.gender||null,x.phone||null,x.email||null,x.hire_date,x.department_code||null,x.service_code||null,x.job_title||null,x.contract_type||null,x.status||'ACTIF',Number(x.base_salary||0),req.params.id]);
    if(!r.rows[0]) return fail(res,new Error('Employé introuvable'),404);
    ok(res,r.rows[0]);
  } catch(e){ fail(res,e,e.code==='23505'?409:500); }
});

app.delete('/api/employees/:id', async (req,res)=>{
  try { const r=await query('delete from employees where id=$1 returning id',[req.params.id]); if(!r.rows[0]) return fail(res,new Error('Employé introuvable'),404); ok(res,{deleted:true}); }
  catch(e){ fail(res,e); }
});

const resources = {
  contracts:'contracts', attendance:'attendance', leave_requests:'leave_requests', payroll_periods:'payroll_periods',
  payslips:'payslips', loans:'loans', job_openings:'job_openings', candidates:'candidates', trainings:'trainings',
  disciplinary_cases:'disciplinary_cases', qhse_incidents:'qhse_incidents', medical_visits:'medical_visits',
  ppe_items:'ppe_items', ppe_issues:'ppe_issues', hr_documents:'hr_documents', payroll_settings:'payroll_settings'
};
app.get('/api/data/:resource', async (req,res)=>{
  const table=resources[req.params.resource]; if(!table) return fail(res,new Error('Ressource non autorisée'),404);
  try { const r=await query(`select * from ${table} order by 1 desc limit 500`); ok(res,r.rows); } catch(e){ fail(res,e); }
});

app.use(express.static(path.join(root, 'dist')));
app.use((_req,res)=>res.sendFile(path.join(root,'dist','index.html')));

const server=app.listen(PORT,()=>console.log(`ZHONG KE RH & Paie disponible sur le port ${PORT}`));
async function shutdown(){server.close(async()=>{await pool.end();process.exit(0);});}
process.on('SIGTERM',shutdown); process.on('SIGINT',shutdown);
