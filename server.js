const express = require('express');
const cors = require('cors');
const pool = require('./src/config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = express();
const PORT = process.env.PORT || 4000;
const SECRET_KEY = 'secret_key';

// 미들웨어 설정
app.use(cors({
    origin: 'https://web-front-end-my6qh2zb917771d0.sel3.cloudtype.app',
    credentials: true,
})); // React 개발 서버 허용
app.use(express.json()); // JSON 요청 본문 파싱

app.get('/', (req, res) => {
    res.json('Excused from Backend!');
});

app.get('/getGoods', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM goods');
        res.json(rows);
    } catch (error) {
        console.error(`GET /goods 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});

app.get('/goods/:g_code', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM goods WHERE g_code = ?', req.params.g_code);
        res.json(rows);
    } catch (error) {
        console.error(`GET /goods 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});

app.post('/goods', async (req, res) => {
    try {
        const { g_code, g_name, g_cost } = req.body;
        if (!g_code || !g_name || !g_cost) {
            return res.status(400).json({ error: '필수항목이 누락되었습니다. 다시 확인하세요.' });
        }else{
            const result = await pool.query('Insert into goods(g_code,g_name,g_cost) values(?,?,?)', [g_code, g_name, g_cost]);
            result.affectedRows > 0 ? res.json({success: true}) : res.json({success: false});
        }
    } catch (error) {
        console.error(`POST /goods 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품정보를 입력하지 못했습니다.' });
    }
});

app.delete('/goods/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const [result] = await pool.query(
            'DELETE FROM goods WHERE g_code = ?',
            [id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }

        res.json({success: true});
    } catch (error) {
        console.error(
            `DELETE /goods/${req.params.id} 실패 (${error.code || 'UNKNOWN'}): ${error.message}`
        );
        res.status(500).json({ error: '상품을 삭제하지 못했습니다.' });
    }
});

app.put('/goods/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { g_code, g_name, g_cost } = req.body;
        if (
            g_code === undefined || g_code === null || String(g_code).trim() === '' ||
            g_name === undefined || g_name === null || String(g_name).trim() === '' ||
            g_cost === undefined || g_cost === null || String(g_cost).trim() === ''
        ) {
            return res.status(400).json({ error: '상품정보에 누락된 값이 있습니다.' });
        }

        const [existingRows] = await pool.query(
            'SELECT 1 FROM goods WHERE g_code = ? LIMIT 1',
            [id]
        );
        if (existingRows.length === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }

        const [result] = await pool.query(
            'UPDATE goods SET g_code = ?, g_name = ?, g_cost = ? WHERE g_code = ?',
            [g_code, g_name, g_cost, id]
        );
        return res.json({ success: true, affectedRows: result.affectedRows });
    } catch (error) {
        console.error(`PUT /goods/${req.params.id} 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 수정하지 못했습니다.' });
    }
});

app.get('/getBookStore', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM book_store');
        res.json(rows);
    } catch (error) {
        console.error(`GET /getBookStore 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});

app.get('/bookstore/:id', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM book_store WHERE code = ?', req.params.id);
        res.json(rows);
    } catch (error) {
        console.error(`GET /goods 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});

app.post('/bookstore', async (req, res) => {
    try {
        const { name, area1, area2,area3, book_cnt,owner_nm,tel_num  } = req.body;

        const result = await pool.query('Insert into book_store(name, area1, area2,area3, book_cnt,owner_nm,tel_num) values(?,?,?,?,?,?,?)', [name, area1, area2,area3, book_cnt,owner_nm,tel_num]);
        result.affectedRows > 0 ? res.json({success: true}) : res.json({success: false});

    } catch (error) {
        console.error(`POST /bookstore 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품정보를 입력하지 못했습니다.' });
    }
})
app.delete('/bookstore/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const [result] = await pool.query(
            'DELETE FROM book_store WHERE code = ?',
            [id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }
        res.json({success: true});
    } catch (error) {
        console.error(
            `DELETE /bookstore/${req.params.id} 실패 (${error.code || 'UNKNOWN'}): ${error.message}`
        );
        res.status(500).json({ error: '상품을 삭제하지 못했습니다.' });
    }
});

app.put('/bookstore/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { name, area1, area2,area3, book_cnt,owner_nm,tel_num  } = req.body;

        const [existingRows] = await pool.query('SELECT 1 FROM book_store WHERE code = ? LIMIT 1',[id]);
        if (existingRows.length === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }

        const [result] = await pool.query('UPDATE book_store SET name = ?, area1 = ?,area2 = ?,area3 = ?,book_cnt = ?,owner_nm = ?, tel_num = ? WHERE code = ?',[name, area1, area2,area3, book_cnt,owner_nm,tel_num, id]);
        return res.json({ success: true, affectedRows: result.affectedRows });
    } catch (error) {
        console.error(`PUT /bookstore/${req.params.id} 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 수정하지 못했습니다.' });
    }
});

app.get('/getFruits', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT num,name,price,color,country,reg_date as regDate FROM fruits');
        res.json(rows);
    } catch (error) {
        console.error(`GET /getFruits 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});
app.get('/fruits/:id', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM fruits WHERE num = ?', req.params.id);
        res.json(rows);
    } catch (error) {
        console.error(`GET /fruits 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});
app.post('/fruits', async (req, res) => {
    try {
        const { name, price, color,country  } = req.body;

        const result = await pool.query('Insert into fruits(name, price, color,country,reg_date) values(?,?,?,?,now())', [name, price, color,country]);
        result.affectedRows > 0 ? res.json({success: true}) : res.json({success: false});

    } catch (error) {
        console.error(`POST /fruits 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품정보를 입력하지 못했습니다.' });
    }
})
app.delete('/fruits/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const [result] = await pool.query(
            'DELETE FROM fruits WHERE num = ?',
            [id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }
        res.json({success: true});
    } catch (error) {
        console.error(
            `DELETE /fruits/${req.params.id} 실패 (${error.code || 'UNKNOWN'}): ${error.message}`
        );
        res.status(500).json({ error: '상품을 삭제하지 못했습니다.' });
    }
});
app.put('/fruits/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { name, price, color,country } = req.body;

        const [existingRows] = await pool.query('SELECT 1 FROM fruits WHERE num = ? LIMIT 1',[id]);
        if (existingRows.length === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }

        const [result] = await pool.query('UPDATE fruits SET name = ?, price = ?,color = ?,country = ? WHERE num = ?',[name, price, color,country, id]);
        return res.json({ success: true, affectedRows: result.affectedRows });
    } catch (error) {
        console.error(`PUT /fruits/${req.params.id} 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 수정하지 못했습니다.' });
    }
});

app.get('/getNoodle', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT num,name,company,kind,price,e_date as eDate FROM noodle');
        res.json(rows);
    } catch (error) {
        console.error(`GET /getNoodle 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});
app.get('/noodle/:id', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT num,name,company,kind,price,DATE_FORMAT(STR_TO_DATE(e_date,'%Y%m%d'), '%Y-%m-%d') as eDate FROM noodle WHERE num = ?", req.params.id);
        res.json(rows);
    } catch (error) {
        console.error(`GET /noodle 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 불러오지 못했습니다.' });
    }
});
app.post('/noodle', async (req, res) => {
    try {
        const { name,company,kind, price,eDate  } = req.body;
        let date = eDate.replace(/-/g, '').trim();
        const result = await pool.query('Insert into noodle(name,company,kind, price,e_date) values(?,?,?,?,?)', [name,company,kind, price,date]);
        result.affectedRows > 0 ? res.json({success: true}) : res.json({success: false});

    } catch (error) {
        console.error(`POST /noodle 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품정보를 입력하지 못했습니다.' });
    }
})
app.delete('/noodle/:id', async (req, res) => {
    try{
        const id = req.params.id;
        const result = await pool.query("delete from noodle where num = ?", [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }
        res.json({success: true});

    }catch(error){

    }
})
app.put('/noodle/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { name,company,kind, price,eDate } = req.body;
        let date = eDate.replace(/-/g, '').trim();
        const [existingRows] = await pool.query('SELECT 1 FROM noodle WHERE num = ? LIMIT 1',[id]);
        if (existingRows.length === 0) {
            return res.status(404).json({ error: '해당 상품을 찾을 수 없습니다.' });
        }

        const [result] = await pool.query('UPDATE noodle SET name = ?, company = ?,kind = ?,price = ?, e_date =?  WHERE num = ?',[name,company,kind, price,date, id]);
        return res.json({ success: true, affectedRows: result.affectedRows });
    } catch (error) {
        console.error(`PUT /noodle/${req.params.id} 쿼리 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        res.status(500).json({ error: '상품 정보를 수정하지 못했습니다.' });
    }
});

app.post('/register', async (req, res) => {
    const { userName, password } = req.body || {};
    const username = typeof userName === 'string' ? userName.trim() : '';

    if (username.length < 4 || username.length > 100) {
        return res.status(400).json({ success: false, message: '아이디는 4자 이상 100자 이하로 입력해 주세요.' });
    }
    if (typeof password !== 'string' || password.length < 4) {
        return res.status(400).json({ success: false, message: '비밀번호는 4자 이상 입력해 주세요.' });
    }

    try {
        const hash = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO users (username, password) VALUES (?, ?)',
            [username, hash]
        );
        return res.status(201).json({
            success: true,
            message: '회원가입이 완료되었습니다.',
            affectedRows: result.affectedRows
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: '이미 사용 중인 아이디입니다.' });
        }
        console.error(`POST /register 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        return res.status(500).json({ success: false, message: '회원가입 처리 중 오류가 발생했습니다.' });
    }
})
app.post('/login', async (req, res) => {
    const { userName, password } = req.body || {};
    const username = typeof userName === 'string' ? userName.trim() : '';
    const userPassword = typeof password === 'string' ? password.trim() : '';
    const [result] = await pool.query("SELECT * FROM users WHERE username = ?", [username]);
    const isMatch = await bcrypt.compare(userPassword, result[0].password);

    if(result.length === 0 || !isMatch){
        return res.status(401).json({
            success: false,
            message: '아이디와 비밀번호를 확인해 주세요.',
            affectedRows: result.affectedRows
        });
    }else{
        const token = jwt.sign({ id: result[0].id, username: result[0].username }, SECRET_KEY, { expiresIn: '1h' });
        return res.status(201).json({
            token,
            success: true,
            message: '회원가입이 완료되었습니다.',
            affectedRows: result.affectedRows
        });
    }

})

app.post('/register2', async (req, res) => {
    const { username, password1,tel,email } = req.body || {};
    if(!username || !password1 || !tel || !email){
        return res.status(402).json({ error: '회원가입에 필요한 모든 내용을 작성해주세요.' })
    }
    try {
        const hash = await bcrypt.hash(password1, 10);
        const [result] = await pool.query(
            'INSERT INTO users2 (username, password,tel,email) VALUES (?, ? ,? ,?)',
            [username, hash,tel,email]
        );
        return res.status(201).json({
            success: true,
            message: '회원가입이 완료되었습니다.',
            affectedRows: result.affectedRows
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: '이미 사용 중인 아이디입니다.' });
        }
        console.error(`POST /register2 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
        return res.status(500).json({ success: false, message: '회원가입 처리 중 오류가 발생했습니다.' });
    }
})

app.post('/login2', async (req, res) => {
    const { username, password } = req.body || {};

    const [result] = await pool.query("SELECT * FROM users2 WHERE username = ?", [username]);
    const isMatch = await bcrypt.compare(password, result[0].password);
    if(result.length === 0 || !isMatch){
        return res.status(401).json({
            success: false,
            message: '아이디와 비밀번호를 확인해 주세요.',
            affectedRows: result.affectedRows
        });
    }else{
        const token = jwt.sign({ id: result[0].id, username: result[0].username }, SECRET_KEY, { expiresIn: '1h' });
        return res.status(201).json({token,success: true,message: '회원가입이 완료되었습니다.',affectedRows: result.affectedRows});
    }
})

//question 데이터 받아서 DB입력하기
app.post('/api/question', async (req, res) => {
    console.log(req.body);
    //1. 변수선언과 값 받아서 sql쿼리문으로 저장
    const {name, phone, email, content} = req.body;

    //2. 유효성검사
    if (!name || !phone || !email || !content) {
        //하나라도 없다면 에러를 띄웁니다.
        return res.status(400).json({error: '필수 항목이 누락되었습니다.'});
    }
    try {
        //3. 이상이 없다면 데이터베이스에 insert합니다.
        const [result] = await pool.query('INSERT INTO question(name, phone, email, content) VALUES(?, ?, ?, ?)', [name, phone, email, content]);
        return res.status(201).json({
            success: true,
            message: '문의사항 등록 완료.',
            affectedRows: result.affectedRows
        });
    } catch (error){
        return res.status(500).json({ success: false, message: 'error' });
    }
});

app.get('/api/question', async(req,res) =>{
    try{
        const data = await pool.query('SELECT id,name,email,phone,content,date FROM question');
        return res.status(200).json({success: true, data});
    }catch(error){
        return res.status(500).json({ success: false, message: 'error' });
    }
});

app.get('/api/question/count', async (req, res) => {
    try {
        const [[row]] = await pool.query('SELECT COUNT(*) AS count FROM question');
        res.json({count: row.count});
    } catch (error) {
        res.status(500).json({success: false});
    }
});

app.delete('/api/question/:id', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        jwt.verify(token, SECRET_KEY);
    } catch {
        return res.status(401).json({success: false, message: '로그인이 필요합니다.'});
    }

    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({success: false});
    }
    try {
        const [result] = await pool.query('DELETE FROM question WHERE id = ?', [id]);
        if (!result.affectedRows) return res.status(404).json({success: false});
        res.json({success: true});
    } catch (error) {
        res.status(500).json({success: false});
    }
});

// 서버 실행
app.listen(PORT, () => {
    console.log(`백엔드 서버 실행 중: http://localhost:${PORT}`);

    pool.getConnection().then((connection) => {
        connection.release();
        console.log('MySQL 데이터베이스 연결 성공');
    }).catch((error) => {
        console.error(`MySQL 데이터베이스 연결 실패 (${error.code || 'UNKNOWN'}): ${error.message}`);
    });
});
