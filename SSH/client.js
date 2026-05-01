const { Client } = require('ssh2');
const fs = require('fs');
const readline = require('readline');

const conn = new Client();

const config = {
    host: '0.0.0.0',
    port: 2222,
    username: 'admin',
    password: 'secreto',
    // privateKey: fs.readFileSync('/ruta/a/id_rsa')
};

conn.on('ready', () => {
    console.log('✅ Conexión SSH establecida');
    
    conn.exec('pwd', (err, stream) => {
        if (err) throw err;
        
        stream.on('close', (code, signal) => {
            console.log(`Comando finalizado con código: ${code}`);
            //conn.end();
        }).on('data', (data) => {
            console.log('STDOUT: ' + data);
        }).stderr.on('data', (data) => {
            console.log('STDERR: ' + data);
        });
    });
    
    // Shell interactiva
    setTimeout(() => {
        conn.shell((err, stream) => {
            if (err) throw err;
            
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            rl.on('line', (line) => {
                stream.write(line + '\n');
            });
            
            stream.on('data', (data) => {
                process.stdout.write(data);
            });
            
            stream.on('close', () => {
                conn.end();
                rl.close();
            });
        });
    }, 1000);
});

conn.on('error', (err) => {
    console.error('❌ Error de conexión:', err.message);
});

conn.connect(config);