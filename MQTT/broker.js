import {Aedes} from 'aedes';
import { createServer } from 'net';

const broker = await Aedes.createBroker();
const server = createServer(broker.handle);
const PORT = 1883;

broker.on('clientReady', (client) => {
    console.log(`✅ Cliente conectado: ${client.id}`);
});

broker.on('clientDisconnect', (client) => {
    console.log(`❌ Cliente desconectado: ${client.id}`);
});

broker.on('subscribe', (subscriptions, client) => {
    console.log(`📡 ${client.id} se suscribió a: ${subscriptions.map(s => s.topic).join(', ')}`);
});

broker.on('publish', (packet, client) => {
    if (client) {
        console.log(`📤 ${client.id} publicó en "${packet.topic}": ${packet.payload.toString()}`);
    }
});

server.listen(PORT, () => {
    console.log(`🚀 Broker MQTT corriendo en puerto ${PORT}`);
});

broker.on('connectionError', (client, err) => {
    console.error(`Error de conexión: ${err.message}`);
});