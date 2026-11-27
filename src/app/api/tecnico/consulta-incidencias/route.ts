
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const params = request.nextUrl.searchParams;

        const idPersonal = Number(params.get("id_personal"));
        const q = (params.get("q") ?? "").trim().toLowerCase();
        const estadoFiltro = params.get("estado") ?? "";
        const prioridadFiltro = params.get("prioridad") ?? "";
        const categoriaFiltro = params.get("categoria") ?? "";

        if (!Number.isInteger(idPersonal) || idPersonal <= 0) {
            return NextResponse.json(
                { error: "Se requiere un identificador de usuario válido." },
                { status: 400 }
            );
        }

        // Se comprueba que el usuario exista y esté activo.
        // No se valida su rol, según lo solicitado.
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

        const incidencias = await prisma.incidencia.findMany({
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
            orderBy: { fecha_creacion: "desc" },
        });

        const idsTecnicos = [
            ...new Set(
                incidencias
                    .map((incidencia) => incidencia.historial[0]?.id_tecnico)
                    .filter((id): id is number => id !== undefined && id !== null)
            ),
        ];

        const tecnicos = idsTecnicos.length
            ? await prisma.personal.findMany({
                where: { id_personal: { in: idsTecnicos } },
                select: {
                    id_personal: true,
                    nombres: true,
                    apellidos: true,
                },
            })
            : [];

        const mapaTecnicos = new Map(
            tecnicos.map((tecnico) => [
                tecnico.id_personal,
                `${tecnico.nombres} ${tecnico.apellidos}`,
            ])
        );

        const registros = incidencias.map((incidencia) => {
            const ultimo = incidencia.historial[0];

            return {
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

                categoria: ultimo?.categoria.nombre ?? "Sin categoría",
                prioridad: ultimo?.prioridad.nombre ?? "Sin prioridad",
                estado: ultimo?.estado.nombre ?? "Sin estado",

                id_tecnico: ultimo?.id_tecnico ?? null,
                tecnico: ultimo
                    ? mapaTecnicos.get(ultimo.id_tecnico) ?? "Técnico no encontrado"
                    : "Sin asignar",

                fecha_ultimo_registro: ultimo?.fecha_registro ?? null,
            };
        });

        const filtradas = registros.filter((incidencia) => {
            const coincideEstado =
                !estadoFiltro || incidencia.estado === estadoFiltro;

            const coincidePrioridad =
                !prioridadFiltro || incidencia.prioridad === prioridadFiltro;

            const coincideCategoria =
                !categoriaFiltro || incidencia.categoria === categoriaFiltro;

            const texto = [
                incidencia.codigo,
                incidencia.titulo,
                incidencia.descripcion,
                incidencia.contacto.nombres,
                incidencia.contacto.apellidos,
                incidencia.contacto.telefono ?? "",
                incidencia.contacto.correo ?? "",
                incidencia.categoria,
                incidencia.prioridad,
                incidencia.estado,
                incidencia.tecnico,
            ]
                .join(" ")
                .toLowerCase();

            const coincideBusqueda = !q || texto.includes(q);

            return (
                coincideEstado &&
                coincidePrioridad &&
                coincideCategoria &&
                coincideBusqueda
            );
        });

        const resumen = {
            total: filtradas.length,
            asignadas: filtradas.filter((i) => i.estado === "Asignada").length,
            enProceso: filtradas.filter((i) => i.estado === "En proceso").length,
            resueltas: filtradas.filter((i) => i.estado === "Resuelta").length,
            cerradas: filtradas.filter((i) => i.estado === "Cerrada").length,
        };

        return NextResponse.json({
            incidencias: filtradas,
            resumen,
        });
    } catch (error) {
        console.error("Error al consultar incidencias:", error);

        return NextResponse.json(
            { error: "No se pudieron consultar las incidencias." },
            { status: 500 }
        );
    }
}
