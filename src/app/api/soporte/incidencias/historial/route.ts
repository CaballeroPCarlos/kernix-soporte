
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const idParam = request.nextUrl.searchParams.get("id_incidencia");
        const idIncidencia = Number(idParam);

        if (!idParam || !Number.isInteger(idIncidencia) || idIncidencia <= 0) {
            return NextResponse.json(
                { error: "El identificador de la incidencia no es válido." },
                { status: 400 }
            );
        }

        const incidencia = await prisma.incidencia.findUnique({
            where: {
                id_incidencia: idIncidencia,
            },
            include: {
                contacto: true,
                historial: {
                    orderBy: {
                        fecha_registro: "desc",
                    },
                    include: {
                        estado: true,
                        prioridad: true,
                        categoria: true,
                    },
                },
            },
        });

        if (!incidencia) {
            return NextResponse.json(
                { error: "No se encontró la incidencia solicitada." },
                { status: 404 }
            );
        }

        const idsPersonal = [
            ...new Set(
                incidencia.historial.flatMap((registro) => [
                    registro.id_personal,
                    registro.id_tecnico,
                ])
            ),
        ];

        const personal = await prisma.personal.findMany({
            where: {
                id_personal: {
                    in: idsPersonal,
                },
            },
            select: {
                id_personal: true,
                nombres: true,
                apellidos: true,
            },
        });

        const personalPorId = new Map(
            personal.map((persona) => [
                persona.id_personal,
                `${persona.nombres} ${persona.apellidos}`,
            ])
        );

        const historial = incidencia.historial.map((registro) => ({
            id_historial: registro.id_historial,
            id_estado: registro.id_estado,
            id_prioridad: registro.id_prioridad,
            id_categoria: registro.id_categoria,
            id_tecnico: registro.id_tecnico,
            id_personal: registro.id_personal,
            id_incidencia: registro.id_incidencia,
            fecha_registro: registro.fecha_registro,
            estado: registro.estado.nombre,
            prioridad: registro.prioridad.nombre,
            categoria: registro.categoria.nombre,
            diagnostico: registro.diagnostico,
            solucion: registro.solucion,
            motivo_registro: registro.motivo_registro,
            tecnico: personalPorId.get(registro.id_tecnico) ?? "No disponible",
            registradoPor:
                personalPorId.get(registro.id_personal) ?? "No disponible",
        }));

        return NextResponse.json({
            incidencia: {
                id_incidencia: incidencia.id_incidencia,
                codigo: incidencia.codigo,
                titulo: incidencia.titulo,
                descripcion: incidencia.descripcion,
                fecha_creacion: incidencia.fecha_creacion,
                fecha_cierre: incidencia.fecha_cierre,
                id_contacto: incidencia.contacto.id_contacto,
                contacto: {
                    nombres: incidencia.contacto.nombres,
                    apellidos: incidencia.contacto.apellidos,
                    telefono: incidencia.contacto.telefono,
                    correo: incidencia.contacto.correo,
                },
            },
            historial,
        });
    } catch (error) {
        console.error("Error al consultar el historial:", error);

        return NextResponse.json(
            { error: "Ocurrió un error al consultar el historial de atención." },
            { status: 500 }
        );
    }
}
