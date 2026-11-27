
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        // Obtiene cada incidencia junto con su registro de historial más reciente.
        const incidencias = await prisma.incidencia.findMany({
            orderBy: {
                fecha_creacion: "desc",
            },
            include: {
                contacto: true,
                historial: {
                    orderBy: {
                        fecha_registro: "desc",
                    },
                    take: 1,
                    include: {
                        estado: true,
                        prioridad: true,
                        categoria: true,
                    },
                },
            },
        });

        // Recupera los nombres de los técnicos responsables.
        // Historial.id_tecnico no tiene una relación Prisma definida.
        const idsTecnicos = [
            ...new Set(
                incidencias
                    .map((incidencia) => incidencia.historial[0]?.id_tecnico)
                    .filter((id): id is number => id !== undefined)
            ),
        ];

        const tecnicos = await prisma.personal.findMany({
            where: {
                id_personal: {
                    in: idsTecnicos,
                },
            },
            select: {
                id_personal: true,
                nombres: true,
                apellidos: true,
            },
        });

        const nombreTecnico = new Map(
            tecnicos.map((tecnico) => [
                tecnico.id_personal,
                `${tecnico.nombres} ${tecnico.apellidos}`,
            ])
        );

        // Cada incidencia se contabiliza una sola vez,
        // utilizando su registro de historial más reciente.
        const datos = incidencias.map((incidencia) => {
            const ultimoRegistro = incidencia.historial[0];

            return {
                id_incidencia: incidencia.id_incidencia,
                codigo: incidencia.codigo,
                titulo: incidencia.titulo,
                fecha_creacion: incidencia.fecha_creacion,
                contacto:
                    `${incidencia.contacto.nombres} ${incidencia.contacto.apellidos}`,
                estado: ultimoRegistro?.estado.nombre ?? "Sin historial",
                prioridad: ultimoRegistro?.prioridad.nombre ?? "Sin historial",
                categoria: ultimoRegistro?.categoria.nombre ?? "Sin historial",
                tecnico: ultimoRegistro
                    ? nombreTecnico.get(ultimoRegistro.id_tecnico) ??
                    "No disponible"
                    : "Sin asignar",
            };
        });

        function agruparPor(
            campo: "estado" | "categoria" | "prioridad" | "tecnico"
        ) {
            const conteo = new Map<string, number>();

            for (const incidencia of datos) {
                const valor = incidencia[campo];
                conteo.set(valor, (conteo.get(valor) ?? 0) + 1);
            }

            return Array.from(conteo, ([nombre, cantidad]) => ({
                nombre,
                cantidad,
            })).sort((a, b) => b.cantidad - a.cantidad);
        }

        const conteoEstado = new Map(
            agruparPor("estado").map((item) => [
                item.nombre,
                item.cantidad,
            ])
        );

        // Incluye todos los estados conocidos, aunque tengan cero incidencias.
        const porEstado = [
            "Asignada",
            "En proceso",
            "Resuelta",
            "Cerrada",
        ].map((nombre) => ({
            nombre,
            cantidad: conteoEstado.get(nombre) ?? 0,
        }));

        const estadisticas = {
            total: datos.length,
            asignadas: conteoEstado.get("Asignada") ?? 0,
            enProceso: conteoEstado.get("En proceso") ?? 0,
            resueltas: conteoEstado.get("Resuelta") ?? 0,
            cerradas: conteoEstado.get("Cerrada") ?? 0,
        };

        return NextResponse.json({
            estadisticas,
            porEstado,
            porCategoria: agruparPor("categoria"),
            porPrioridad: agruparPor("prioridad"),
            porTecnico: agruparPor("tecnico"),
            recientes: datos.slice(0, 5),
        });
    } catch (error) {
        console.error("Error al consultar los indicadores:", error);

        return NextResponse.json(
            {
                error: "No se pudieron obtener los indicadores de incidencias.",
            },
            { status: 500 }
        );
    }
}
