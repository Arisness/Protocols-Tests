import FtpSrv from 'ftp-srv-esm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ftpServer = new FtpSrv({
    url: "ftp://0.0.0.0:2121",
    pasv_min: 3000,
    pasv_max: 3010,
    anonymous: false,
    pasv_hostname: "127.0.0.1"
});

const FTP_ROOT = path.join(__dirname, 'ftp_files');

if (!fs.existsSync(FTP_ROOT)) {
    fs.mkdirSync(FTP_ROOT, { recursive: true });
}

ftpServer.on('login', ({ username, password }, resolve, reject) => {
    if (username === 'admin' && password === 'admin') {
        return resolve({ 
            root: FTP_ROOT,
            cwd: '/'
        });
    }
    reject(new Error('Credenciales inválidas'));
});

await ftpServer.listen();
console.log(`Servidor FTP corriendo en ftp://localhost:2121`);
console.log(`Usuario: admin, Contraseña: admin`);