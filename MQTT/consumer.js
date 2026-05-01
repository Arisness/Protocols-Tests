import mqtt from 'mqtt';
import readline from 'readline';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const clientId = `consumer_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
const brokerUrl = 'mqtt://localhost:1883';

const client = mqtt.connect(brokerUrl, {
    clientId: clientId,
    clean: true,
    connectTimeout: 5000,
    reconnectPeriod: 3000
});

const subscriptions = new Map();

let connected = false;

client.on('connect', () => {
    connected = true;
    console.log(`\n✅ Conectado al broker como: ${clientId}`);
    console.log('\n📝 Comandos disponibles:');
    console.log('   subscribe <canal>   - Suscribirse a un canal');
    console.log('   unsubscribe <canal> - Cancelar suscripción de un canal');
    console.log('   list                - Listar canales suscritos');
    console.log('   status              - Ver estado actual');
    console.log('   exit                - Salir del programa');
    console.log('   help                - Mostrar esta ayuda');
    console.log('\n💡 Puedes usar wildcards:');
    console.log('   +  : Un solo nivel (ej: sensor/+/temperatura)');
    console.log('   #  : Múltiples niveles (ej: sensor/#)\n');
    
    mostrarPrompt();
});

client.on('message', (topic, message) => {
    try {
        const data = JSON.parse(message.toString());
        console.log(`\n📨 [${new Date().toLocaleTimeString()}] Mensaje recibido en "${topic}":`);
        console.log(`   De: ${data.from}`);
        console.log(`   Mensaje: ${data.message}`);
        console.log(`   Timestamp: ${data.timestamp}`);
    } catch (error) {
        // Si no es JSON, mostrar como texto plano
        console.log(`\n📨 [${new Date().toLocaleTimeString()}] Mensaje en "${topic}": ${message.toString()}`);
    }
    mostrarPrompt();
});

client.on('error', (error) => {
    console.error('❌ Error:', error.message);
    mostrarPrompt();
});

client.on('close', () => {
    if (connected) {
        console.log('🔌 Desconectado del broker');
        connected = false;
    }
});

function mostrarPrompt() {
    rl.question(`\n👂 ${clientId} > `, procesarComando);
}

function procesarComando(input) {
    const trimmed = input.trim();
    
    if (trimmed === 'exit') {
        console.log('👋 Cerrando consumidor...');
        client.end();
        rl.close();
        setTimeout(() => process.exit(0), 500);
        return;
    }
    
    if (trimmed === 'help') {
        console.log('\n📝 Comandos disponibles:');
        console.log('   subscribe <canal>   - Suscribirse a un canal');
        console.log('   unsubscribe <canal> - Cancelar suscripción de un canal');
        console.log('   list                - Listar canales suscritos');
        console.log('   status              - Ver estado actual');
        console.log('   exit                - Salir del programa');
        console.log('   help                - Mostrar esta ayuda');
        console.log('\n💡 Ejemplos de wildcards:');
        console.log('   subscribe sensor/+/temperatura  - Todos los sensores de temperatura');
        console.log('   subscribe #                     - Todos los canales');
        console.log('   subscribe +/estado              - Estado de cualquier dispositivo\n');
        mostrarPrompt();
        return;
    }
    
    if (trimmed === 'status') {
        console.log('\n📊 Estado actual:');
        console.log(`   ID del cliente: ${clientId}`);
        console.log(`   Conectado: ${connected ? '✅ Sí' : '❌ No'}`);
        console.log(`   Canales suscritos: ${subscriptions.size}`);
        if (subscriptions.size > 0) {
            console.log('   Lista de suscripciones:');
            subscriptions.forEach((qos, topic) => {
                console.log(`      - ${topic} (QoS: ${qos})`);
            });
        }
        mostrarPrompt();
        return;
    }
    
    if (trimmed === 'list') {
        if (subscriptions.size === 0) {
            console.log('📭 No estás suscrito a ningún canal');
        } else {
            console.log('\n📋 Canales suscritos:');
            subscriptions.forEach((qos, topic) => {
                console.log(`   • ${topic} (QoS: ${qos})`);
            });
        }
        mostrarPrompt();
        return;
    }
    
    if (trimmed.startsWith('subscribe ')) {
        const topic = trimmed.substring(10).trim();
        if (!topic) {
            console.log('❌ Debes especificar un canal para suscribirte');
            mostrarPrompt();
            return;
        }
        
        if (!connected) {
            console.log('❌ No estás conectado al broker');
            mostrarPrompt();
            return;
        }
        
        client.subscribe(topic, { qos: 1 }, (error, granted) => {
            if (error) {
                console.log(`❌ Error al suscribirse: ${error.message}`);
            } else {
                subscriptions.set(topic, granted[0].qos);
                console.log(`✅ Suscrito al canal: ${topic} (QoS: ${granted[0].qos})`);
            }
            mostrarPrompt();
        });
        return;
    }
    
    if (trimmed.startsWith('unsubscribe ')) {
        const topic = trimmed.substring(12).trim();
        if (!topic) {
            console.log('❌ Debes especificar un canal para cancelar suscripción');
            mostrarPrompt();
            return;
        }
        
        if (!subscriptions.has(topic)) {
            console.log(`⚠️ No estás suscrito al canal: ${topic}`);
            mostrarPrompt();
            return;
        }
        
        client.unsubscribe(topic, (error) => {
            if (error) {
                console.log(`❌ Error al cancelar suscripción: ${error.message}`);
            } else {
                subscriptions.delete(topic);
                console.log(`✅ Suscripción cancelada: ${topic}`);
            }
            mostrarPrompt();
        });
        return;
    }
    
    if (trimmed) {
        console.log('❌ Comando no reconocido. Usa "help" para ver los comandos disponibles');
    }
    mostrarPrompt();
}

process.on('SIGINT', () => {
    console.log('\n\n👋 Cerrando consumidor...');
    client.end();
    rl.close();
    setTimeout(() => process.exit(0), 500);
});