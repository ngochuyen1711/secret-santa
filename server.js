
const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const path = require('path');
const app = express();
const db = new Database(process.env.DB_PATH || './secret_santa.sqlite');
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS participants(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, nickname TEXT, committee TEXT NOT NULL, cohort TEXT NOT NULL, likes TEXT NOT NULL, style TEXT, colors TEXT, avoid TEXT, notes TEXT, mode TEXT NOT NULL DEFAULT 'test', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY AUTOINCREMENT, giver_id INTEGER NOT NULL, receiver_id INTEGER NOT NULL, code TEXT UNIQUE NOT NULL, mode TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT OR IGNORE INTO settings(key,value) VALUES ('mode','test');
`);
app.use(express.json({limit:'100kb'}));
app.use(express.static(path.join(__dirname,'public')));
const sessions = new Set();
const adminPass = process.env.ADMIN_PASSWORD || 'SantaTest2026!';
function mode(){return db.prepare("SELECT value FROM settings WHERE key='mode'").get().value;}
function admin(req,res,next){const token=req.headers['x-admin-token']; if(!token || !sessions.has(token)) return res.status(401).json({error:'BTC cần đăng nhập.'}); next();}
app.get('/',(req,res)=>res.redirect('/participant'));
app.get('/participant',(req,res)=>res.sendFile(path.join(__dirname,'public','participant.html')));
app.get('/admin',(req,res)=>res.sendFile(path.join(__dirname,'public','admin.html')));
app.get('/santa',(req,res)=>res.sendFile(path.join(__dirname,'public','santa.html')));
app.post('/api/participant',(req,res)=>{
 const {name,nickname,committee,cohort,likes,style,colors,avoid,notes}=req.body||{};
 if(!name||!committee||!cohort||!Array.isArray(likes)||!likes.length) return res.status(400).json({error:'Vui lòng điền các mục bắt buộc.'});
 if(likes.length>5) return res.status(400).json({error:'Chọn tối đa 5 nhóm quà.'});
 db.prepare('INSERT INTO participants(name,nickname,committee,cohort,likes,style,colors,avoid,notes,mode) VALUES(?,?,?,?,?,?,?,?,?,?)')
 .run(name.trim(),nickname||'',committee,cohort,JSON.stringify(likes),style||'',JSON.stringify(colors||[]),avoid||'',notes||'',mode());
 res.json({ok:true,message:'Gift Passport đã được gửi thành công!'});
});
app.post('/api/admin/login',(req,res)=>{
 if((req.body.password||'')!==adminPass) return res.status(401).json({error:'Mật khẩu BTC chưa đúng.'});
 const token=crypto.randomBytes(24).toString('hex'); sessions.add(token); res.json({token});
});
app.get('/api/admin/data',admin,(req,res)=>{
 const m=mode(); const people=db.prepare('SELECT * FROM participants WHERE mode=? ORDER BY id DESC').all(m);
 const assigned=db.prepare('SELECT COUNT(*) c FROM assignments WHERE mode=?').get(m).c;
 res.json({mode:m,people:people.map(p=>({...p,likes:JSON.parse(p.likes),colors:JSON.parse(p.colors)})),assigned});
});
app.post('/api/admin/mode',admin,(req,res)=>{
 const m=req.body.mode; if(!['test','live'].includes(m)) return res.status(400).json({error:'Mode không hợp lệ.'});
 db.prepare("UPDATE settings SET value=? WHERE key='mode'").run(m); res.json({ok:true,mode:m});
});
app.post('/api/admin/draw',admin,(req,res)=>{
 const m=mode(); const people=db.prepare('SELECT id FROM participants WHERE mode=? ORDER BY id').all(m);
 if(people.length<2) return res.status(400).json({error:'Cần ít nhất 2 người để bốc thăm.'});
 db.prepare('DELETE FROM assignments WHERE mode=?').run(m);
 let receivers=people.map(p=>p.id), givers=people.map(p=>p.id), valid=false, attempts=0;
 while(!valid && attempts++<10000){receivers=receivers.slice().sort(()=>Math.random()-.5); valid=givers.every((g,i)=>g!==receivers[i]);}
 if(!valid) return res.status(500).json({error:'Không thể tạo lượt bốc thăm.'});
 const ins=db.prepare('INSERT INTO assignments(giver_id,receiver_id,code,mode) VALUES(?,?,?,?)');
 const codeUsed=new Set();
 db.transaction(()=>givers.forEach((g,i)=>{let code; do{code='SA-'+crypto.randomBytes(3).toString('hex').toUpperCase()}while(codeUsed.has(code));codeUsed.add(code);ins.run(g,receivers[i],code,m);} ))();
 res.json({ok:true,count:people.length});
});
app.get('/api/admin/assignments',admin,(req,res)=>{
 const m=mode(); const rows=db.prepare(`SELECT a.code, g.name giver, r.name receiver FROM assignments a JOIN participants g ON g.id=a.giver_id JOIN participants r ON r.id=a.receiver_id WHERE a.mode=?`).all(m);res.json(rows);
});
app.post('/api/admin/reset-test',admin,(req,res)=>{
 if(req.body.confirm!=='XOA DU LIEU TEST') return res.status(400).json({error:'Nhập đúng cụm xác nhận để xóa.'});
 db.transaction(()=>{db.prepare("DELETE FROM assignments WHERE mode='test'").run();db.prepare("DELETE FROM participants WHERE mode='test'").run();db.prepare("UPDATE settings SET value='test' WHERE key='mode'").run();})();
 res.json({ok:true,message:'Đã xóa dữ liệu test. Hệ thống trở về Test Mode.'});
});
app.get('/api/santa/:code',(req,res)=>{
 const code=(req.params.code||'').toUpperCase().trim();
 const row=db.prepare(`SELECT r.name,r.nickname,r.committee,r.cohort,r.likes,r.style,r.colors,r.avoid,r.notes,a.mode FROM assignments a JOIN participants r ON r.id=a.receiver_id WHERE a.code=?`).get(code);
 if(!row) return res.status(404).json({error:'Mã không hợp lệ hoặc BTC chưa bốc thăm.'});
 res.json({...row,likes:JSON.parse(row.likes),colors:JSON.parse(row.colors)});
});
const port=process.env.PORT||3000;app.listen(port,()=>console.log('Secret Santa running on port '+port));
