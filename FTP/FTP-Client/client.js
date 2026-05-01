import ftp from 'basic-ftp';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FTPClient {
    constructor(host, port, user, password) {
        this.host = host;
        this.port = port;
        this.user = user;
        this.password = password;
        this.client = new ftp.Client();
        this.client.ftp.verbose = true;
        this.connected = false;
        
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    async connect() {
        try {
            console.log('Conectando...');
            await this.client.access({
                host: this.host,
                port: this.port,
                user: this.user,
                password: this.password,
                secure: false
            });
            this.connected = true;
            console.log('Conectado exitosamente');
            return true;
        } catch (error) {
            console.error('Error de conexión:', error.message);
            return false;
        }
    }

    async list(path = '.') {
        try {
            const list = await this.client.list(path);
            console.log('\n Contenido:');
            list.forEach(item => {
                const type = item.isDirectory ? '📁' : '📄';
                const size = item.isDirectory ? '' : `(${item.size} bytes)`;
                console.log(`${type} ${item.name} ${size}`);
            });
        } catch (error) {
            console.error('Error al listar:', error.message);
        }
    }

    async upload(localPath, remotePath = '') {
        try {
            const localFile = path.resolve(localPath);
            if (!fs.existsSync(localFile)) {
                console.log('El archivo local no existe');
                return;
            }

            const remoteFile = remotePath || path.basename(localFile);
            console.log(`Subiendo ${localFile} -> ${remoteFile}`);
            
            await this.client.uploadFrom(localFile, remoteFile);
            console.log('Archivo subido exitosamente');
        } catch (error) {
            console.error('Error al subir:', error.message);
        }
    }

    async download(remotePath, localPath = '') {
        try {
            const localFile = localPath || path.basename(remotePath);
            console.log(`Descargando ${remotePath} -> ${localFile}`);
            
            await this.client.downloadTo(localFile, remotePath);
            console.log('Archivo descargado exitosamente');
        } catch (error) {
            console.error('Error al descargar:', error.message);
        }
    }

    async cd(path) {
        try {
            await this.client.ensureDir(path);
            const currentDir = await this.client.pwd();
            console.log(`Directorio actual: ${currentDir}`);
        } catch (error) {
            console.error('Error al cambiar directorio:', error.message);
        }
    }

    async pwd() {
        try {
            const currentDir = await this.client.pwd();
            console.log(`Directorio actual: ${currentDir}`);
            return currentDir;
        } catch (error) {
            console.error('Error:', error.message);
        }
    }

    async mkdir(dirname) {
        try {
            await this.client.ensureDir(dirname);
            console.log(`Directorio '${dirname}' creado`);
        } catch (error) {
            console.error('Error al crear directorio:', error.message);
        }
    }

    async delete(path) {
        try {
            await this.client.remove(path);
            console.log(`Archivo '${path}' eliminado`);
        } catch (error) {
            console.error('Error al eliminar:', error.message);
        }
    }

    async deleteDir(path) {
        try {
            await this.client.removeDir(path);
            console.log(`Directorio '${path}' eliminado`);
        } catch (error) {
            console.error('Error al eliminar directorio:', error.message);
        }
    }

    close() {
        this.client.close();
        this.connected = false;
        console.log('Conexión cerrada');
    }

    async interactive() {
        console.log('\nModo interactivo FTP');
        console.log('Comandos disponibles:');
        console.log('  ls                    - Listar archivos');
        console.log('  cd <dir>              - Cambiar directorio');
        console.log('  pwd                   - Directorio actual');
        console.log('  get <remote> [local]  - Descargar archivo');
        console.log('  put <local> [remote]  - Subir archivo');
        console.log('  mkdir <dir>           - Crear directorio');
        console.log('  del <file>            - Eliminar archivo');
        console.log('  rmdir <dir>           - Eliminar directorio');
        console.log('  exit                   - Salir\n');

        const askCommand = () => {
            this.rl.question('ftp> ', async (input) => {
                const [cmd, ...args] = input.trim().split(' ');
                
                switch(cmd.toLowerCase()) {
                    case 'ls':
                        await this.list();
                        break;
                    case 'pwd':
                        await this.pwd();
                        break;
                    case 'cd':
                        await this.cd(args[0] || '/');
                        break;
                    case 'get':
                        await this.download(args[0], args[1]);
                        break;
                    case 'put':
                        await this.upload(args[0], args[1]);
                        break;
                    case 'mkdir':
                        await this.mkdir(args[0]);
                        break;
                    case 'del':
                        await this.delete(args[0]);
                        break;
                    case 'rmdir':
                        await this.deleteDir(args[0]);
                        break;
                    case 'exit':
                        this.close();
                        this.rl.close();
                        return;
                    default:
                        console.log('Comando no reconocido');
                }
                
                if (this.connected) askCommand();
            });
        };

        askCommand();
    }
}

async function main() {
    const client = new FTPClient('127.0.0.1', 2121, 'admin', 'admin');
    
    if (await client.connect()) {
        await client.list();
        await client.pwd();
        
        await client.interactive();
    }
}

main().catch(console.error);