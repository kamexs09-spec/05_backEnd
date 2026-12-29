const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const registerCatalog = require('./catalog');

const clean = value => typeof value === 'string' ? value.trim() : '';
const emailOk = value => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
const fail = (res, status, message) => res.status(status).json({success:false, message});

module.exports = function createApp(pool, env) {
    const secret = env.JWT_SECRET;
    const demo = env.DEMO_MODE === 'true';
    if (!secret || secret.trim().length < 32 || (demo && env.NODE_ENV === 'production')) {
        throw Object.assign(new Error('JWT_SECRET 또는 DEMO_MODE 확인'), {code:'INVALID_CONFIGURATION'});
    }
    const app = express();
    app.use(cors({origin: env.FRONTEND_ORIGIN || (demo ? 'http://localhost:3000' :
        ['http://localhost:3000','https://web-front-end-my6qh2zb917771d0.sel3.cloudtype.app'])}));
    app.use(express.json());
    app.use((req,res,next) => {
        res.set('Cache-Control','no-store');
        next();
    });

    function authenticate(req,res,next) {
        try {
            const bearer = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '');
            req.account = jwt.verify(bearer?.[1], secret, {algorithms:['HS256']});
        } catch {
            return fail(res,401,'다시 로그인해주세요.');
        }
        next();
    }
    const admin = (req,res,next) => env.ADMIN_SUBJECT && req.account.sub === env.ADMIN_SUBJECT
        ? next() : fail(res,403,'관리자 권한이 필요합니다.');
    const manage = demo ? [] : [authenticate, admin];
    const protect = manage.length ? manage : [(req,res,next) => next()];

    app.get('/', (req,res) => res.json({demo}));
    app.get('/ready', async (req,res) => {
        try {
            await pool.query('SELECT 1');
            res.json({ready:true});
        } catch {
            res.status(503).json({ready:false});
        }
    });
    registerCatalog(app, pool, protect);
    app.get('/counts', async (req,res) => {
        const [rows] = await pool.query('SELECT (SELECT COUNT(*) FROM goods) goods, (SELECT COUNT(*) FROM fruits) fruits, (SELECT COUNT(*) FROM noodle) noodle');
        res.json(rows[0]);
    });
    app.get('/bookstore-count', protect, async (req,res) => {
        const [[row]] = await pool.query('SELECT COUNT(*) AS count FROM book_store');
        res.json(row);
    });

    for (const suffix of ['', '2']) {
        const table = 'users' + suffix;
        const nameKey = suffix ? 'username' : 'userName';
        app.post('/register' + suffix, async (req,res) => {
            const body = req.body || {};
            const username = clean(body[nameKey]);
            const password = body[suffix ? 'password1' : 'password'];
            if (username.length < (suffix ? 1 : 4) || username.length > 100)
                return fail(res,400,'아이디 길이를 확인해주세요.');
            if (typeof password !== 'string' || password.length < 4 || Buffer.byteLength(password) > 72)
                return fail(res,400,'비밀번호는 4자 이상, 72바이트 이하로 입력해주세요.');
            const tel = clean(body.tel), email = clean(body.email);
            if (suffix && (!tel || !emailOk(email))) return fail(res,400,'전화번호와 이메일을 확인해주세요.');
            const hash = await bcrypt.hash(password,10);
            const fields = suffix ? '(username,password,tel,email) VALUES (?,?,?,?)' : '(username,password) VALUES (?,?)';
            const [result] = await pool.query('INSERT INTO ' + table + ' ' + fields,
                suffix ? [username,hash,tel,email] : [username,hash]);
            if (result.affectedRows !== 1) throw new Error('register');
            res.status(201).json({success:true,message:'회원가입이 완료되었습니다.'});
        });
        app.post('/login' + suffix, async (req,res) => {
            const username = clean(req.body?.[nameKey]);
            const password = req.body?.password;
            if (!username || typeof password !== 'string' || !password) return fail(res,400,'아이디와 비밀번호를 입력해주세요.');
            const [rows] = await pool.query('SELECT id,username,password FROM ' + table + ' WHERE username = ?', [username]);
            const user = rows[0];
            if (!user || !await bcrypt.compare(password,user.password)) return fail(res,401,'아이디와 비밀번호를 확인해주세요.');
            const sub = table + ':' + user.id;
            const token = jwt.sign({sub,id:user.id,username:user.username,admin:sub === env.ADMIN_SUBJECT},
                secret,{expiresIn:'1h'});
            res.json({token,success:true,message:'로그인되었습니다.'});
        });
    }

    app.post('/api/question', async (req,res) => {
        const values = ['name','phone','email','content'].map(key => clean(req.body?.[key]));
        if (values.includes('') || !emailOk(values[2])) return fail(res,400,'필수 항목과 이메일을 확인해주세요.');
        const [result] = await pool.query('INSERT INTO question(name,phone,email,content) VALUES(?,?,?,?)',values);
        if (result.affectedRows !== 1) throw new Error('question');
        res.status(201).json({success:true,message:'문의사항 등록 완료.'});
    });
    app.get('/api/question', protect, async (req,res) => {
        const [data] = await pool.query('SELECT id,name,email,phone,content,date FROM question ORDER BY id DESC');
        res.json({success:true,data});
    });
    app.get('/api/question/count', protect, async (req,res) => {
        const [[row]] = await pool.query('SELECT COUNT(*) AS count FROM question');
        res.json(row);
    });
    app.delete('/api/question/:id', demo ? [authenticate] : protect, async (req,res) => {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id < 1) return fail(res,400,'잘못된 문의 번호입니다.');
        const [result] = await pool.query('DELETE FROM question WHERE id = ?', [id]);
        if (!result.affectedRows) return fail(res,404,'문의가 없습니다.');
        res.json({success:true});
    });
    app.use((error,req,res,next) => {
        if (res.headersSent) return next(error);
        if (error.code === 'ER_DUP_ENTRY') return fail(res,409,'이미 사용 중인 아이디 또는 코드입니다.');
        if (error.status === 400 || ['ER_DATA_TOO_LONG','ER_WARN_DATA_OUT_OF_RANGE','ER_TRUNCATED_WRONG_VALUE_FOR_FIELD'].includes(error.code))
            return fail(res,400,'입력 형식과 길이를 확인해주세요.');
        console.error(req.method, req.route?.path, error.code || 'REQUEST_FAILED');
        fail(res,500,'서버 처리 중 오류가 발생했습니다.');
    });
    return app;
};
