const { Server } = require('ssh2');
const fs = require('fs');
const { generateKeyPairSync } = require('crypto');

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
        type: 'pkcs1',
        format: 'pem'
    },
    privateKeyEncoding: {
        type: 'pkcs1',
        format: 'pem'
    }
});

//fs.writeFileSync('host.key', privateKey);
//fs.writeFileSync('host.key.pub', publicKey);

const server = new Server({
    hostKeys: [privateKey]
}, (client) => {
    console.log('📡 Nueva conexión entrante');
    
    // Seguridad
    client.on('authentication', (ctx) => {
        if (ctx.method === 'password') {
            if (ctx.username === 'admin' && ctx.password === 'secreto') {
                ctx.accept();
                console.log(`✅ Usuario ${ctx.username} autenticado`);
            } else {
                ctx.reject();
                console.log(`❌ Autenticación fallida para ${ctx.username}`);
            }
        } else {
            ctx.reject();
        }
    });
    
    client.on('ready', () => {
        console.log('🎉 Sesión iniciada');
        
        client.on('session', (accept, reject) => {
            const session = accept();
            
            //Buscar informacion
            session.on('pty', (accept, reject, info) => {
                console.log('🖥️ Solicitud de pseudo-terminal:', info);
                console.log(`   Terminal: ${info.term}, Dimensiones: ${info.cols}x${info.rows}`);
                accept(); 
            });
            
            // Shell interactiva
            session.on('shell', (accept, reject) => {
                console.log('🐚 Solicitando shell interactiva');
                const stream = accept();

                stream.on('close', () => {
                    console.log('Shell cerrada');
                });
                
                stream.on('error', (err) => {
                    console.error('Error en shell:', err);
                });
                
                // Mostrar banner
                stream.write('\x1b[32m╔════════════════════════════════════╗\x1b[0m\n');
                stream.write('\x1b[32m║   Servidor SSH en Node.js          ║\x1b[0m\n');
                stream.write('\x1b[32m╚════════════════════════════════════╝\x1b[0m\n\n');
                stream.write('Comandos disponibles:\n');
                stream.write('  help    - Mostrar ayuda\n');
                stream.write('  uptime  - Tiempo de actividad\n');
                stream.write('  date    - Fecha y hora actual\n');
                stream.write('  echo    - Repite tu mensaje\n');
                stream.write('  whoami  - Nombre de usuario\n');
                stream.write('  clear   - Limpiar pantalla\n');
                stream.write('  exit    - Cerrar sesión\n\n');
                
                let currentLine = '';
                
                // Función para mostrar prompt
                const showPrompt = () => {
                    stream.write('\x1b[32m$\x1b[0m ');
                };
                
                showPrompt();
                
                stream.on('data', (data) => {
                    const input = data.toString();
                    
                    for (let i = 0; i < input.length; i++) {
                        const char = input[i];
                        
                        if (char === '\r' || char === '\n') {
                            // Procesar comando
                            const cmd = currentLine.trim();
                            
                            if (cmd) {
                                processCommand(cmd, stream);
                            }
                            
                            currentLine = '';
                            showPrompt();
                        } 
                        else if (char === '\x7f' || char === '\b') {
                            // Backspace
                            if (currentLine.length > 0) {
                                currentLine = currentLine.slice(0, -1);
                                stream.write('\b \b');
                            }
                        }
                        else {
                            currentLine += char;
                            stream.write(char);
                        }
                    }
                });
                
                // Función para procesar comandos
                function processCommand(cmd, stream) {
                    stream.write('\n');
                    
                    switch(cmd.toLowerCase()) {
                        case 'help':
                            stream.write('Comandos disponibles:\n');
                            stream.write('  help    - Mostrar esta ayuda\n');
                            stream.write('  uptime  - Mostrar tiempo de actividad\n');
                            stream.write('  date    - Mostrar fecha y hora\n');
                            stream.write('  echo    - Repetir mensaje\n');
                            stream.write('  whoami  - Mostrar usuario actual\n');
                            stream.write('  clear   - Limpiar pantalla\n');
                            stream.write('  exit    - Cerrar sesión\n');
                            break;
                            
                        case 'uptime':
                            const uptime = require('os').uptime();
                            const days = Math.floor(uptime / 86400);
                            const hours = Math.floor((uptime % 86400) / 3600);
                            const minutes = Math.floor((uptime % 3600) / 60);
                            stream.write(`Sistema activo: ${days}d ${hours}h ${minutes}m\n`);
                            break;
                            
                        case 'date':
                            stream.write(new Date().toString() + '\n');
                            break;
                            
                        case 'whoami':
                            stream.write(require('os').userInfo().username + '\n');
                            break;
                            
                        case 'clear':
                            stream.write('\x1b[2J\x1b[H');
                            break;
                            
                            
                        case 'exit':
                            stream.write('👋 Adiós!\n');
                            stream.end();
                            break;

                        default:
                            if (cmd.startsWith('echo ')) {
                                stream.write(cmd.substring(5) + '\n');
                            } else if (cmd) {
                                stream.write(`Comando no encontrado: ${cmd}\n`);
                            }
                    }
                }
            });
            
            // Ejecución de comandos individuales
            session.on('exec', (accept, reject, info) => {
                console.log(`📝 Comando a ejecutar: ${info.command}`);
                const stream = accept();
                
                const { exec } = require('child_process');
                exec(info.command, { timeout: 5000 }, (error, stdout, stderr) => {
                    if (error) {
                        stream.write(`Error: ${error.message}\n`);
                    }
                    if (stdout) stream.write(stdout);
                    if (stderr) stream.write(stderr);
                    stream.exit(0);
                    stream.end();
                });
            });
        });
    });
    
    client.on('close', () => {
        console.log('👋 Cliente desconectado');
    });
    
    client.on('error', (err) => {
        console.error('Error en cliente:', err);
    });
});

server.listen(2222, '0.0.0.0', () => {
    console.log('🚀 Servidor SSH escuchando en el puerto 2222');
    console.log('📋 Conéctate con: ssh admin@localhost -p 2222');
    console.log('🔑 Contraseña: secreto');
});

server.on('error', (err) => {
    console.error('Error en servidor:', err);
});