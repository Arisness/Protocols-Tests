const net = require('net');
const fs = require('fs');

const PORT = 8080;
const IP = "0.0.0.0"

const server = net.createServer((socket) => {
    socket.on('data', (data) => {
        // if data isnt parsed, its binary data
        const command = JSON.parse(data);
        console.log(command);
        switch (command.action) {
            case 'create':
                if (fs.existsSync(`./files/${command.filename}`)){
                    console.log("ERROR: File exists")
                    socket.write('ERROR: File exits');
                    return;
                }
                fs.writeFile(`./files/${command.filename}`, '', (err) => {
                    if (err) {
                        console.log("ERROR: " + err.message)
                        socket.write('ERROR: ' + err.message);
                        return;
                    }
                    socket.write('File created');
                });
                break;
            case 'add':
                fs.appendFile(`./files/${command.filename}`, command.content, (err) => {
                    if (err) {
                        console.log("ERROR: " + err.message)
                        socket.write('ERROR: ' + err.message);
                        return;
                    }
                    socket.write('Content added');
                });
                break;
            case 'delete':
                fs.unlink(`./files/${command.filename}`, (err) => {
                    if (err) {
                        console.log("ERROR: " + err.message)
                        socket.write('ERROR: ' + err.message);
                        return;
                    }
                    socket.write('File deleted');
                });
                break;
            case 'read':
                fs.readFile(`./files/${command.filename}`, 'utf8', (err, data) => {
                    if (err) {
                        console.log("ERROR: " + err.message)
                        socket.write('ERROR: ' + err.message);
                        return;
                    }
                    if (data == "")socket.write("~File is empty~")
                    socket.write(data);
                });
                break;
            case 'list':
                fs.readdir('./files/', async (err, files) => {
                    if (err) {
                        socket.write('ERROR: ' + err.message);
                        return;
                    }
                    
                    // Only get files
                    const filesSaved = await files.filter(async file => {
                        try {
                            const fileStats = await fs.statSync(`./files/${file}`);
                            return fileStats.isFile();
                        } catch {
                            return false;
                        }
                    });
                    
                    let response = ""
                    Object.values(filesSaved).forEach((value) =>{response+=value+"\n"})
                    
                    socket.write(Buffer.from(response));
                });
                break;
            default:
                socket.write('Command not asignated');
        }
    });
});

server.listen(PORT, IP, () => {
    console.log('Active server in port ' + PORT);
});
