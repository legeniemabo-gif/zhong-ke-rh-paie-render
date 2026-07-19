import fs from 'fs';
import path from 'path';
import { query, pool } from '../server/db.js';
const file=process.argv[2];
if(!file){console.error('Usage: node scripts/run-sql.js database/schema.sql');process.exit(1)}
const sql=fs.readFileSync(path.resolve(file),'utf8');
try{await query(sql);console.log(`Script exécuté: ${file}`)}catch(e){console.error(e);process.exitCode=1}finally{await pool.end()}
