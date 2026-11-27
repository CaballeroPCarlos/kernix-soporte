-- CreateTable
CREATE TABLE "roles" (
    "id_rol" SERIAL NOT NULL,
    "nombre" VARCHAR(50) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id_rol")
);

-- CreateTable
CREATE TABLE "personal" (
    "id_personal" SERIAL NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "correo" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "id_rol" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "personal_pkey" PRIMARY KEY ("id_personal")
);

-- CreateTable
CREATE TABLE "contacto" (
    "id_contacto" SERIAL NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "telefono" VARCHAR(30),
    "correo" VARCHAR(255),

    CONSTRAINT "contacto_pkey" PRIMARY KEY ("id_contacto")
);

-- CreateTable
CREATE TABLE "incidencia" (
    "id_incidencia" SERIAL NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_cierre" TIMESTAMP(3),
    "id_contacto" INTEGER NOT NULL,

    CONSTRAINT "incidencia_pkey" PRIMARY KEY ("id_incidencia")
);

-- CreateTable
CREATE TABLE "categoria" (
    "id_categoria" SERIAL NOT NULL,
    "nombre" VARCHAR(50) NOT NULL,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id_categoria")
);

-- CreateTable
CREATE TABLE "prioridad" (
    "id_prioridad" SERIAL NOT NULL,
    "nombre" VARCHAR(30) NOT NULL,

    CONSTRAINT "prioridad_pkey" PRIMARY KEY ("id_prioridad")
);

-- CreateTable
CREATE TABLE "estado" (
    "id_estado" SERIAL NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,

    CONSTRAINT "estado_pkey" PRIMARY KEY ("id_estado")
);

-- CreateTable
CREATE TABLE "historial" (
    "id_historial" SERIAL NOT NULL,
    "id_estado" INTEGER NOT NULL,
    "id_prioridad" INTEGER NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "id_tecnico" INTEGER NOT NULL,
    "diagnostico" TEXT,
    "solucion" TEXT,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo_registro" TEXT,
    "id_personal" INTEGER NOT NULL,
    "id_incidencia" INTEGER NOT NULL,

    CONSTRAINT "historial_pkey" PRIMARY KEY ("id_historial")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_nombre_key" ON "roles"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "personal_correo_key" ON "personal"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "incidencia_codigo_key" ON "incidencia"("codigo");

-- CreateIndex
CREATE INDEX "incidencia_fecha_creacion_idx" ON "incidencia"("fecha_creacion");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_nombre_key" ON "categoria"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "prioridad_nombre_key" ON "prioridad"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "estado_nombre_key" ON "estado"("nombre");

-- CreateIndex
CREATE INDEX "historial_fecha_registro_idx" ON "historial"("fecha_registro");

-- AddForeignKey
ALTER TABLE "personal" ADD CONSTRAINT "personal_id_rol_fkey" FOREIGN KEY ("id_rol") REFERENCES "roles"("id_rol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidencia" ADD CONSTRAINT "incidencia_id_contacto_fkey" FOREIGN KEY ("id_contacto") REFERENCES "contacto"("id_contacto") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial" ADD CONSTRAINT "historial_id_estado_fkey" FOREIGN KEY ("id_estado") REFERENCES "estado"("id_estado") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial" ADD CONSTRAINT "historial_id_prioridad_fkey" FOREIGN KEY ("id_prioridad") REFERENCES "prioridad"("id_prioridad") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial" ADD CONSTRAINT "historial_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial" ADD CONSTRAINT "historial_id_incidencia_fkey" FOREIGN KEY ("id_incidencia") REFERENCES "incidencia"("id_incidencia") ON DELETE RESTRICT ON UPDATE CASCADE;
