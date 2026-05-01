import mqtt from 'mqtt';
import readline from 'readline';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const clientId = `provider_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
const brokerUrl = 'mqtt://localhost:1883';

const client = mqtt.connect(brokerUrl, {
    clientId: clientId,
    clean: true,
    connectTimeout: 5000,
    reconnectPeriod: 3000
});

let connected = false;
let currentTopic = null;

client.on('connect', () => {
    connected = true;
    console.log(`\n✅ Conectado al broker como: ${clientId}`);
    console.log('\n📝 Comandos disponibles:');
    console.log('   topic <nombre>     - Establecer canal de publicación');
    console.log('   send <mensaje>     - Enviar mensaje al canal actual');
    console.log('   status             - Ver estado actual');
    console.log('   exit               - Salir del programa');
    console.log('   help               - Mostrar esta ayuda\n');
    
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
    const topicDisplay = currentTopic ? `[${currentTopic}]` : '[sin canal]';
    rl.question(`\n📢 ${topicDisplay} > `, procesarComando);
}

function procesarComando(input) {
    const trimmed = input.trim();
    
    if (trimmed === 'exit') {
        console.log('👋 Cerrando proveedor...');
        client.end();
        rl.close();
        setTimeout(() => process.exit(0), 500);
        return;
    }
    
    if (trimmed === 'help') {
        console.log('\n📝 Comandos disponibles:');
        console.log('   topic <nombre>     - Establecer canal de publicación');
        console.log('   send <mensaje>     - Enviar mensaje al canal actual');
        console.log('   status             - Ver estado actual');
        console.log('   exit               - Salir del programa');
        console.log('   help               - Mostrar esta ayuda\n');
        mostrarPrompt();
        return;
    }
    
    if (trimmed === 'status') {
        console.log('\n📊 Estado actual:');
        console.log(`   ID del cliente: ${clientId}`);
        console.log(`   Conectado: ${connected ? '✅ Sí' : '❌ No'}`);
        console.log(`   Canal actual: ${currentTopic || '❌ Ninguno'}`);
        mostrarPrompt();
        return;
    }
    
    if (trimmed.startsWith('topic ')) {
        const newTopic = trimmed.substring(6).trim();
        if (newTopic) {
            currentTopic = newTopic;
            console.log(`✅ Canal establecido: ${currentTopic}`);
        } else {
            console.log('❌ Debes especificar un nombre de canal');
        }
        mostrarPrompt();
        return;
    }
    
    if (trimmed.startsWith('send ')) {
        if (!currentTopic) {
            console.log('❌ Primero debes establecer un canal con "topic <nombre>"');
            mostrarPrompt();
            return;
        }
        
        const message = trimmed.substring(5).trim();
        if (!message) {
            console.log('❌ Debes escribir un mensaje para enviar');
            mostrarPrompt();
            return;
        }
        
        if (!connected) {
            console.log('❌ No estás conectado al broker');
            mostrarPrompt();
            return;
        }
        
        const payload = JSON.stringify({
            from: clientId,
            timestamp: new Date().toISOString(),
            message: message,
            topic: currentTopic
        });
        
        client.publish(currentTopic, payload, { qos: 1, retain:true }, (error) => {
            if (error) {
                console.log(`❌ Error al publicar: ${error.message}`);
            } else {
                console.log(`✅ Mensaje enviado a "${currentTopic}": ${message}`);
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
    console.log('\n\n👋 Cerrando proveedor...');
    client.end();
    rl.close();
    setTimeout(() => process.exit(0), 500);
});