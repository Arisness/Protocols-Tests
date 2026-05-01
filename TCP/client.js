const net = require('net');
const readline = require('readline');

const PORT = 8080
const IP = "127.0.0.1"

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function connect() {
    const client = net.connect(PORT, IP, () => {
        console.log('Link start');
        menu(client);
    });

    client.on('data', (data) => {
        console.log(`Server says: ${data.toString()}`);
        menu(client);
    });

    client.on('end', () => {
        console.log('Link out');
        rl.close();
    });
}

async function menu(client){
        console.log(`Menu:
        CREATE | file name >> create a file
        ADD | file name | content >> add content to a existing file
        DELETE | file name >> delete a file
        READ| file name >> read a file
        LIST >> list all files
        EXIT`);
        await sendCommand(client);

}

async function sendCommand(client) {
    const commandJSON = {
        action: '',
        filename: '',
        content: ''
    }
    await rl.question('action> ', async (action) => {
        if (action.toLowerCase() === 'exit') {
            client.end();
            return;
        }
        commandJSON.action = action

        if(action.toLowerCase() != 'list'){
            await rl.question('filename> ', (filename) =>{
                commandJSON.filename=filename
                if(action.toLowerCase() != 'add') client.write(JSON.stringify(commandJSON));
                else {
                    rl.question('content> ', (content) => {
                        commandJSON.content = content;
                        client.write(JSON.stringify(commandJSON));
                    })
                }
            })        
        } else{
                client.write(JSON.stringify(commandJSON));
        }
        
    });
}

connect();
