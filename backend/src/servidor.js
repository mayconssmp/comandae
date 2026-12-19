import { criarApp } from "./app.js";

const app = criarApp();
const porta = Number(process.env.PORT) || 3000;
await app.listen({ port: porta, host: process.env.HOST || "0.0.0.0" });
