# Bingo 99 (Express + Socket.IO)

Aplicación simple para cantar números de bingo (1-99) y mostrarlos en tiempo real en todos los dispositivos conectados.

## Requisitos
- Node.js 18+

## Configuración
1. Copia `.env.example` a `.env` y ajusta si es necesario.
2. Instala dependencias:

```bash
npm install
```

## Ejecutar
- Desarrollo (con recarga):
```bash
npm run dev
```
- Producción:
```bash
npm start
```

Luego abre `http://localhost:3000`.

## Uso
- Página pública: muestra el número actual en grande y la grilla 1-99 marcada.
- Admin (`/admin.html`): login con usuario/clave del `.env`. Permite marcar un número (click en la grilla o ingresándolo) y se sincroniza en tiempo real con todos.

Nota: Navegadores pueden avisarte si usás una contraseña débil o filtrada (Password Checkup). Es normal si pones algo como `admin123`. Para evitar esto, usa una clave fuerte y única en `ADMIN_PASS` y un `SESSION_SECRET` robusto.

## Despliegue
- Puedes desplegar en un VPS o PaaS (Render, Railway, Fly.io). Define variables de entorno `PORT`, `SESSION_SECRET`, `ADMIN_USER`, `ADMIN_PASS`.
 - Si usas dominio distinto para frontend/backend, define `ORIGIN` y habilita `COOKIE_SECURE=true` detrás de HTTPS.
