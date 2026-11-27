
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function esIdValido(valor: number) {
    return Number.isInteger(valor) && valor > 0;
}

function textoOpcional(valor: unknown): string | null {
    if (typeof valor !== "string") return null;

    const texto = valor.trim();
    return texto.length > 0 ? texto : null;
}

export async function GET(request: NextRequest) {
    try {
        const parametro = request.nextUrl.searchParams.get("id_incidencia");
        const idIncidencia = Number(parametro);

        if (!parametro || !esIdValido(idIncidencia)) {
            return NextResponse.json(
                { error: "El identificador de la incidencia no es válido." },
                { status: 400 },
            );
        }

        const incidencia = await prisma.incidencia.findUnique({
            where: { id_incidencia: idIncidencia },
            include: {
                contacto: true,
                historial: {
                    orderBy: { fecha_registro: "desc" },
                    take: 1,
                },
            },
        });

        if (!incidencia) {
            return NextResponse.json(
                { error: "No se encontró la incidencia." },
                { status: 404 },
            );
        }

        const ultimoHistorial = incidencia.historial[0];

        if (!ultimoHistorial) {
            return NextResponse.json(
                {
                    error:
                        "La incidencia no tiene registros en su historial.",
                },
                { status: 404 },
            );
        }

        const [categorias, prioridades, estados, tecnicos] =
            await Promise.all([
                prisma.categoria.findMany({
                    orderBy: { nombre: "asc" },
                }),
                prisma.prioridad.findMany({
                    orderBy: { nombre: "asc" },
                }),
                prisma.estado.findMany({
                    orderBy: { id_estado: "asc" },
                }),
                prisma.personal.findMany({
                    where: {
                        activo: true,
                        rol: {
                            nombre: "Técnico Responsable",
                        },
                    },
                    select: {
                        id_personal: true,
                        nombres: true,
                        apellidos: true,
                    },
                    orderBy: { nombres: "asc" },
                }),
            ]);

        return NextResponse.json({
            incidencia: {
                id_incidencia: incidencia.id_incidencia,
                codigo: incidencia.codigo,
                titulo: incidencia.titulo,
                descripcion: incidencia.descripcion,
                fecha_creacion: incidencia.fecha_creacion,
                fecha_cierre: incidencia.fecha_cierre,
                contacto: {
                    id_contacto: incidencia.contacto.id_contacto,
                    nombres: incidencia.contacto.nombres,
                    apellidos: incidencia.contacto.apellidos,
                    telefono: incidencia.contacto.telefono,
                    correo: incidencia.contacto.correo,
                },
                historial: {
                    id_estado: ultimoHistorial.id_estado,
                    id_prioridad: ultimoHistorial.id_prioridad,
                    id_categoria: ultimoHistorial.id_categoria,
                    id_tecnico: ultimoHistorial.id_tecnico,
                    diagnostico: ultimoHistorial.diagnostico,
                    solucion: ultimoHistorial.solucion,
                    motivo_registro: ultimoHistorial.motivo_registro,
                    fecha_registro: ultimoHistorial.fecha_registro,
                },
            },
            opciones: {
                categorias,
                prioridades,
                estados,
                tecnicos,
            },
        });
    } catch (error) {
        console.error("Error al cargar la edición de la incidencia:", error);

        return NextResponse.json(
            { error: "No se pudieron cargar los datos de la incidencia." },
            { status: 500 },
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const cuerpo = await request.json();

        const idIncidencia = Number(cuerpo.id_incidencia);
        const idPersonal = Number(cuerpo.id_personal);
        const idEstado = Number(cuerpo.id_estado);
        const idPrioridad = Number(cuerpo.id_prioridad);
        const idCategoria = Number(cuerpo.id_categoria);
        const idTecnico = Number(cuerpo.id_tecnico);

        if (
            !esIdValido(idIncidencia) ||
            !esIdValido(idPersonal) ||
            !esIdValido(idEstado) ||
            !esIdValido(idPrioridad) ||
            !esIdValido(idCategoria) ||
            !esIdValido(idTecnico)
        ) {
            return NextResponse.json(
                { error: "Uno o más identificadores no son válidos." },
                { status: 400 },
            );
        }

        const nombres = textoOpcional(cuerpo.nombres);
        const apellidos = textoOpcional(cuerpo.apellidos);
        const telefono = textoOpcional(cuerpo.telefono);
        const correo = textoOpcional(cuerpo.correo);

        if (!telefono && !correo) {
            return NextResponse.json(
                {
                    error: "Debes registrar al menos un teléfono o un correo electrónico del contacto.",
                },
                { status: 400 },
            );
        }

        const diagnostico = textoOpcional(cuerpo.diagnostico);
        const solucion = textoOpcional(cuerpo.solucion);

        const motivoRegistro = textoOpcional(cuerpo.motivo_registro);

        if (!motivoRegistro) {
            return NextResponse.json(
                { error: "El motivo del registro es obligatorio." },
                { status: 400 },
            );
        }

        if (!nombres || !apellidos) {
            return NextResponse.json(
                {
                    error: "Los nombres y apellidos del contacto son obligatorios.",
                },
                { status: 400 },
            );
        }

        if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            return NextResponse.json(
                { error: "El correo electrónico no tiene un formato válido." },
                { status: 400 },
            );
        }

        const resultado = await prisma.$transaction(async (tx) => {
            const personal = await tx.personal.findUnique({
                where: { id_personal: idPersonal },
                include: { rol: true },
            });

            if (
                !personal ||
                !personal.activo ||
                personal.rol.nombre !== "Soporte Técnico"
            ) {
                throw new Error(
                    "El usuario que registra los cambios no es válido.",
                );
            }

            const incidencia = await tx.incidencia.findUnique({
                where: { id_incidencia: idIncidencia },
                include: {
                    historial: {
                        orderBy: { fecha_registro: "desc" },
                        take: 1,
                    },
                },
            });

            if (!incidencia) {
                throw new Error("No se encontró la incidencia.");
            }

            if (incidencia.historial.length === 0) {
                throw new Error(
                    "La incidencia no tiene registros en su historial.",
                );
            }

            const [estado, prioridad, categoria, tecnico] =
                await Promise.all([
                    tx.estado.findUnique({
                        where: { id_estado: idEstado },
                    }),
                    tx.prioridad.findUnique({
                        where: { id_prioridad: idPrioridad },
                    }),
                    tx.categoria.findUnique({
                        where: { id_categoria: idCategoria },
                    }),
                    tx.personal.findUnique({
                        where: { id_personal: idTecnico },
                        include: { rol: true },
                    }),
                ]);

            if (!estado || !prioridad || !categoria) {
                throw new Error(
                    "El estado, la prioridad o la categoría seleccionados no existen.",
                );
            }

            if (
                !tecnico ||
                !tecnico.activo ||
                tecnico.rol.nombre !== "Técnico Responsable"
            ) {
                throw new Error(
                    "El técnico responsable seleccionado no es válido.",
                );
            }

            // Se corrigen los datos del contacto asociado a la incidencia.
            await tx.contacto.update({
                where: {
                    id_contacto: incidencia.id_contacto,
                },
                data: {
                    nombres,
                    apellidos,
                    telefono,
                    correo,
                },
            });

            // Se crea un registro nuevo sin modificar el historial anterior.
            // Prisma genera el id_historial y la fecha_registro.
            const nuevoHistorial = await tx.historial.create({
                data: {
                    id_estado: idEstado,
                    id_prioridad: idPrioridad,
                    id_categoria: idCategoria,
                    id_tecnico: idTecnico,
                    diagnostico,
                    solucion,
                    motivo_registro: motivoRegistro,
                    id_personal: idPersonal,
                    id_incidencia: incidencia.id_incidencia,
                },
            });

            return {
                id_incidencia: incidencia.id_incidencia,
                id_historial: nuevoHistorial.id_historial,
            };
        });

        return NextResponse.json({
            mensaje: "Los cambios se guardaron correctamente.",
            ...resultado,
        });
    } catch (error) {
        console.error("Error al guardar la edición de la incidencia:", error);

        const mensaje =
            error instanceof Error
                ? error.message
                : "No se pudieron guardar los cambios.";

        const erroresValidacion = [
            "El usuario que registra los cambios no es válido.",
            "No se encontró la incidencia.",
            "La incidencia no tiene registros en su historial.",
            "El estado, la prioridad o la categoría seleccionados no existen.",
            "El técnico responsable seleccionado no es válido.",
        ];

        const esErrorValidacion =
            erroresValidacion.includes(mensaje);

        return NextResponse.json(
            { error: mensaje },
            { status: esErrorValidacion ? 400 : 500 },
        );
    }
}
