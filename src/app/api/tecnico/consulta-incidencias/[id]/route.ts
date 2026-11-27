
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type ContextoRuta = {
    params: Promise<{ id: string }>;
};

export async function GET(
    request: NextRequest,
    context: ContextoRuta
) {
    try {
        const { id } = await context.params;
        const idIncidencia = Number(id);
        const idPersonal = Number(
            request.nextUrl.searchParams.get("id_personal")
        );

        if (
            !Number.isInteger(idIncidencia) ||
            idIncidencia <= 0 ||
            !Number.isInteger(idPersonal) ||
            idPersonal <= 0
        ) {
            return NextResponse.json(
                { error: "Los identificadores proporcionados no son válidos." },
                { status: 400 }
            );
        }

        // Se verifica la existencia del usuario, sin validar su rol.
        const usuario = await prisma.personal.findFirst({
            where: {
                id_personal: idPersonal,
                activo: true,
            },
            select: { id_personal: true },
        });

        if (!usuario) {
            return NextResponse.json(
                { error: "El usuario no existe o está inactivo." },
                { status: 401 }
            );
        }

        const incidencia = await prisma.incidencia.findUnique({
            where: { id_incidencia: idIncidencia },
            include: {
                contacto: true,
                historial: {
                    orderBy: { fecha_registro: "desc" },
                    include: {
                        categoria: true,
                        prioridad: true,
                        estado: true,
                    },
                },
            },
        });

        if (!incidencia) {
            return NextResponse.json(
                { error: "La incidencia no existe." },
                { status: 404 }
            );
        }

        const idsPersonal = [
            ...new Set(
                incidencia.historial.flatMap((registro) => [
                    registro.id_tecnico,
                    registro.id_personal,
                ])
            ),
        ];

        const personas = idsPersonal.length
            ? await prisma.personal.findMany({
                where: { id_personal: { in: idsPersonal } },
                select: {
                    id_personal: true,
                    nombres: true,
                    apellidos: true,
                },
            })
            : [];

        const mapaPersonal = new Map(
            personas.map((persona) => [
                persona.id_personal,
                `${persona.nombres} ${persona.apellidos}`,
            ])
        );

        const historial = incidencia.historial.map((registro) => ({
            id_historial: registro.id_historial,
            fecha_registro: registro.fecha_registro,
            estado: registro.estado.nombre,
            prioridad: registro.prioridad.nombre,
            categoria: registro.categoria.nombre,
            id_tecnico: registro.id_tecnico,
            tecnico:
                mapaPersonal.get(registro.id_tecnico) ?? "Técnico no encontrado",
            id_personal: registro.id_personal,
            registradoPor:
                mapaPersonal.get(registro.id_personal) ?? "Usuario no encontrado",
            diagnostico: registro.diagnostico,
            solucion: registro.solucion,
            motivo_registro: registro.motivo_registro,
        }));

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

                ultimoHistorial: historial[0] ?? null,
                historial,
            },
        });
    } catch (error) {
        console.error("Error al consultar el detalle de la incidencia:", error);

        return NextResponse.json(
            { error: "No se pudo consultar el detalle de la incidencia." },
            { status: 500 }
        );
    }
}
