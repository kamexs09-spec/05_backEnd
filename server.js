const pool = require('./src/config/db');
const createApp = require('./src/app');

async function start() {
    const app = createApp(pool, process.env);
    await pool.query('SELECT 1');
    const port = process.env.PORT || 5000;
    const demo = process.env.DEMO_MODE === 'true';
    app.listen(port, demo ? '127.0.0.1' : '0.0.0.0', () => {
        console.log('API 준비 완료', port, demo ? '로컬 실습' : '관리자 권한 적용');
    });
}

start().catch(async error => {
    console.error('서버 시작 실패', error.code || '환경 설정 또는 DB 연결 확인');
    process.exitCode = 1;
    await pool.end();
});
