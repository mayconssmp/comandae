import { criarApp } from "./app.js";

const app = criarApp();
const porta = Number(process.env.PORT) || 3000;
await app.listen({ port: porta, host: "127.0.0.1" });
