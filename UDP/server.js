const dgram = require('dgram');
const server = dgram.createSocket('udp4');
const nodemailer = require("nodemailer");
const fs = require('fs');

const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
        user: 'dariana.blick@ethereal.email',
        pass: 'tqKfqjHyBVfXStaQnc'
    }
});

let fileStream = null;

let sendMail = (sub, filepath ) =>{
    const mailOptions = {
        from: 'Yeh',
        to: 'destino@ejemplo.com',
        subject: sub,
        text: 'Este es el cuerpo en texto plano',
        html: sub,
        attachments: [{
            filename: 'archive.png',
            path: filepath
        }]
    };

    transporter.sendMail(mailOptions, (error) => {
        if (error) {console.error('Error al enviar', error);} 
        else {console.log('Email enviado');}
    });
}

server.on('message', (msg, rinfo) => {
    // Comprobar si es un fragmento de archivo (buscando el prefijo "FILE:")
    if (msg.slice(0, 5).toString() === "FILE:") {
        if (!fileStream) {
            const path = `./received_file.png`;
            fileStream = fs.createWriteStream(path);
            console.log(`Receiving file... saving to ${path}`);
        }
        // Escribimos solo los datos después de "FILE:"
        fileStream.write(msg.slice(5));
        return; 
    }

    // Comprobar si es el fin del archivo
    if (msg.toString() === "EOF_SIGNAL") {
        sendMail('archive', './received_file.png');
        if (fileStream) {
            fileStream.end();
            fileStream = null;
            console.log("File received and saved."); 
        }
        return;
    }

    // Si no es nada de lo anterior, es un mensaje de texto normal
    const textMsg = msg.toString('utf8');
    console.log(`Received message from ${rinfo.address}:${rinfo.port}: ${textMsg}`);
    server.send(msg, rinfo.port, rinfo.address);
    sendMail(textMsg, null);
});

server.on('listening', () => {
    const address = server.address();
    console.log(`UDP server listening on ${address.address}:${address.port}`);
});

server.bind(41234);