const dgram = require('dgram');
const client = dgram.createSocket('udp4');
const readline = require('readline');
const dialog = require('node-file-dialog');
const fs = require('fs');

const PORT = 41234;
const HOST = 'localhost';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function main (){
    console.log(`MENU
    01. Send Message
    02. Send Archive
    03. Exit`)
    rl.question('Select option >> ', (option)=>{
        option = Number(option);
        switch (option) {
            case 1:
                sendMail();
                break;
            case 2:
                sendFile();
                break;
            case 3:
                client.close();
                rl.close();
                process.exit();
        
            default:
                console.log('DBS! select a correct option');
                main();
                break;
        }
    })
}

async function sendMail(){
    rl.question('send a mail> ', (message) =>{
        client.send(message, PORT, HOST, (err) => {
            console.log('Message sent!');
            // No llamamos a main aquí porque la respuesta del server activa main()
        });
    })
}

async function sendFile() {
    try {
        const config = {type: 'open-file'};
        const dir = await dialog(config);
        const stream = fs.createReadStream(dir[0], { highWaterMark: 1400 });
        
        console.log('Sending file...');
        
        for await (const chunk of stream) {
            // Enviamos el prefijo 'FILE:' seguido de los datos binarios
            const header = Buffer.from("FILE:");
            const packet = Buffer.concat([header, chunk]);
            
            client.send(packet, 0, packet.length, PORT, HOST);
            // Pequeña pausa de 5ms para no saturar el buffer UDP
            await sleep(5);
        }

        // Enviamos señal de fin
        client.send(Buffer.from("EOF_SIGNAL"), PORT, HOST, () => {
            console.log('File sent completely');
            main();
        });
    } catch (err) {
        console.error(err);
        main();
    }
}

client.on('message', (msg, rinfo) => {
    console.log(`Received response from ${rinfo.address}:${rinfo.port}: ${msg}`);
    main();
});

main();