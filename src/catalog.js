// SQL 식별자는 이 파일의 고정 정의에서만 가져온다.
const resources = {
    goods: {list: '/getGoods', table: 'goods', id: 'g_code', fields: ['g_code','g_name','g_cost']},
    bookstore: {list: '/getBookStore', table: 'book_store', id: 'code',
        fields: ['name','area1','area2','area3','book_cnt','owner_nm','tel_num']},
    fruits: {list: '/getFruits', table: 'fruits', id: 'num', fields: ['name','price','color','country'],
        extra: ", DATE_FORMAT(reg_date, '%Y-%m-%d') AS regDate"},
    noodle: {list: '/getNoodle', table: 'noodle', id: 'num', fields: ['name','company','kind','price','e_date'],
        date: "DATE_FORMAT(STR_TO_DATE(REPLACE(e_date, '-', ''), '%Y%m%d'), '%Y-%m-%d') AS eDate"}
};

function validId(type, value) {
    return type === 'goods' ? !!value && !/[/?#]/.test(value) && !/^\.{1,2}$/.test(value)
        : /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

function parseFields(type, fields, body) {
    const values = [];
    for (const key of fields) {
        const field = key === 'e_date' ? 'eDate' : key;
        const raw = body?.[field];
        const numeric = ['g_cost','price','book_cnt'].includes(key);
        const value = typeof raw === 'string' || (numeric && typeof raw === 'number') ||
            (key === 'g_code' && typeof raw === 'number') ? String(raw).trim() : '';
        if (!value) return {field, message: '필수값을 입력해주세요.'};
        if (key === 'g_code' && !validId(type, value)) return {field, message: '상품 코드를 확인해주세요.'};
        if (numeric && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) ||
            (key === 'book_cnt' && Number(value) < 1))) {
            return {field, message: key === 'book_cnt' ? '1 이상의 정수를 입력해주세요.' : '0 이상의 정수를 입력해주세요.'};
        }
        if (key === 'tel_num' && !/^[0-9+() -]*\d[0-9() -]*$/.test(value)) return {field, message: '연락처를 확인해주세요.'};
        if (key === 'e_date' && (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
            !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value)) {
            return {field, message: '유효한 날짜를 입력해주세요.'};
        }
        values.push(key === 'e_date' ? value.replaceAll('-', '') : value);
    }
    return {values};
}

function registerCatalog(app, pool, manage) {
    for (const [type, config] of Object.entries(resources)) {
        const {table, id, fields, list, extra = '', date} = config;
        const read = type === 'bookstore' ? manage : (req, res, next) => next();
        const columns = [...new Set([id, ...fields])].map(k => k === 'e_date' ? date : k).join(', ');
        const select = 'SELECT ' + columns + extra + ' FROM ' + table;
        const base = '/' + type;
        const detail = base + '/:id';
        const where = ' WHERE ' + id + ' = ?';
        const missing = res => res.status(404).json({success:false, message:'해당 항목이 없습니다.'});
        const checkId = (req,res,next) => validId(type, req.params.id) ? next() :
            res.status(400).json({success:false, message:'잘못된 식별자입니다.'});

        app.get(list, read, async (req,res) => {
            const [rows] = await pool.query(select + ' ORDER BY ' + id);
            res.json(rows);
        });
        app.get(detail, read, checkId, async (req,res) => {
            const [rows] = await pool.query(select + where, [req.params.id]);
            if (!rows.length) return missing(res);
            res.json(rows);
        });
        app.post(base, manage, async (req,res) => {
            const parsed = parseFields(type, fields, req.body);
            if (!parsed.values) return res.status(400).json({success:false, ...parsed});
            const fruit = type === 'fruits';
            const names = fields.join(',') + (fruit ? ',reg_date' : '');
            const args = fields.map(() => '?').join(',') + (fruit ? ',NOW()' : '');
            const [result] = await pool.query('INSERT INTO ' + table + ' (' + names + ') VALUES (' + args + ')', parsed.values);
            if (result.affectedRows !== 1) throw new Error('insert');
            res.status(201).json({success:true, affectedRows:1});
        });
        app.put(detail, manage, checkId, async (req,res) => {
            const parsed = parseFields(type, fields, req.body);
            if (!parsed.values) return res.status(400).json({success:false, ...parsed});
            const assignments = fields.map(k => k + ' = ?').join(', ');
            const [result] = await pool.query('UPDATE ' + table + ' SET ' + assignments + where,
                [...parsed.values, req.params.id]);
            if (!result.affectedRows) {
                const [rows] = await pool.query('SELECT 1 FROM ' + table + where, [req.params.id]);
                if (!rows.length) return missing(res);
            }
            res.json({success:true, affectedRows:result.affectedRows});
        });
        app.delete(detail, manage, checkId, async (req,res) => {
            const [result] = await pool.query('DELETE FROM ' + table + where, [req.params.id]);
            if (!result.affectedRows) return missing(res);
            res.json({success:true});
        });
    }
}

module.exports = registerCatalog;
