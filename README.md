
Abrir PowerShell:

```bash
Shift + Click Derecho en una carpeta
```

Crear proyecto:

```bash
npx create-next-app@latest kernix-soporte
```

Ingresar en la carpeta creada:
```bash
cd kernix-soporte
```

Ejecutar:

```bash
npm run dev
```

Página:

```bash
http://localhost:3000
```

Detener Ejecución:

```bash
Ctrl + C
```

Instalar Prisma:

```bash
npm install prisma @prisma/client
npm install @prisma/adapter-pg pg
npx prisma init
```
Versión de prisma, prisma client y prisma adapter instalada en este proyecto: `7.10.1`

`npx prisma init` inicia prisma y genera las siguientes carpetas:
- `prisma/schema.prisma`
- `prisma7.config.ts`
- `.env`

> Aclaración: Se esta trabajando con la base de datos relacional: PostgreSQL alojada en Neon.

Una vez modelada la base de datos en `schema.prisma`, generamos el cliente:

```bash
npx prisma generate
```

Y creamos las tablas en Neon:

```bash
npx prisma migrate dev --name init
```

> Ambos se repiten para actualizar el cliente y las tablas en Neon.

Para desplegar el proyecto es necesario modificar el archivo `package.json` y agregar:
```
"scripts": {
    "build": "prisma generate && next build",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev"
  },
```