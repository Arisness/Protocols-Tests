// src/server.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "fs/promises";
// 1. Crear la instancia del servidor
const server = new McpServer({
    name: "hola-mundo-server",
    version: "1.0.0",
});
// 2. Registrar una herramienta de saludo personalizado
server.registerTool("saludar", {
    description: "Saluda a una persona con un mensaje personalizado",
    inputSchema: {
        nombre: z.string().describe("El nombre de la persona a saludar"),
        idioma: z.enum(["es", "en"]).optional().default("es").describe("Idioma del saludo (es/en)")
    }
}, async ({ nombre, idioma }) => {
    // Lógica de negocio: generar el saludo según el idioma
    const saludo = idioma === "es"
        ? `¡Hola, ${nombre}!, prueba de MCP`
        : `Hello, ${nombre}!, test from MCP`;
    return {
        content: [
            {
                type: "text",
                text: saludo
            }
        ]
    };
});
server.registerResource("test.txt", "file:///mi-archivo.txt", // O usa un URI más descriptivo como "texto://mi-archivo"
{
    description: "Contenido de un archivo de texto",
    mimeType: "text/plain"
}, async (uri) => {
    try {
        const filePath = '/home/arisness/Documents/test.txt';
        // Leer el archivo
        const fileContent = await fs.readFile(filePath, 'utf-8');
        return {
            contents: [
                {
                    uri: uri.toString(),
                    mimeType: "text/plain",
                    text: fileContent
                }
            ]
        };
    }
    catch (error) {
        // Manejar error si el archivo no existe o no se puede leer
        console.error(`Error al leer el archivo: ${error}`);
        return {
            contents: [
                {
                    uri: uri.toString(),
                    mimeType: "text/plain",
                    text: `Error: No se pudo leer el archivo. ${error instanceof Error ? error.message : 'Error desconocido'}`
                }
            ]
        };
    }
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Servidor MCP 'Hola Mundo' está corriendo y esperando conexiones...");
    console.error("Recursos disponibles:");
    console.error("- config://app/settings (JSON)");
    console.error("- saludo://bienvenida (Texto)");
    console.error("Herramientas disponibles:");
    console.error("- saludar (nombre, idioma)");
}
main().catch((error) => {
    console.error("Error fatal en el servidor:", error);
    process.exit(1);
});
