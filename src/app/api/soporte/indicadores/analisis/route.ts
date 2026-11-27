import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type TipoAnalisis = "creadas" | "estados";
type Agrupacion = "diaria" | "semanal" | "mensual";

function fechaLocal(fecha: Date) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Lima",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(fecha);
}

function obtenerPeriodo(fecha: Date, agrupacion: Agrupacion) {
    const fechaTexto = fechaLocal(fecha);
    const [anio, mes, dia] = fechaTexto.split("-").map(Number);

    if (agrupacion === "mensual") {
        return {
            clave: `${anio}-${String(mes).padStart(2, "0")}`,
            etiqueta: new Date(anio, mes - 1, 1).toLocaleDateString(
                "es-PE",
                { month: "short", year: "numeric" }
            ),
        };
    }

    if (agrupacion === "semanal") {
        const fechaUTC = new Date(Date.UTC(anio, mes - 1, dia));
        const diaSemana = fechaUTC.getUTCDay();
        const diferencia = diaSemana === 0 ? -6 : 1 - diaSemana;

        fechaUTC.setUTCDate(fechaUTC.getUTCDate() + diferencia);

        const inicio = fechaUTC.toISOString().slice(0, 10);

        return {
            clave: inicio,
            etiqueta: `Semana del ${new Date(
                `${inicio}T12:00:00`
            ).toLocaleDateString("es-PE", {
                day: "2-digit",
                month: "short",
            })}`,
        };
    }

    return {
        clave: fechaTexto,
        etiqueta: new Date(
            `${fechaTexto}T12:00:00`
        ).toLocaleDateString("es-PE", {
            day: "2-digit",
            month: "short",
        }),
    };
}

function dentroDelPeriodo(
    fecha: Date,
    desde: Date,
    hasta: Date
) {
    return fecha >= desde && fecha < hasta;
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        const hoy = fechaLocal(new Date());
        const fechaHasta = new Date(`${hoy}T00:00:00-05:00`);
        fechaHasta.setDate(fechaHasta.getDate() + 1);

        const fechaDesde = new Date(fechaHasta);
        fechaDesde.setDate(fechaDesde.getDate() - 30);

        const desdeTexto =
            searchParams.get("desde") ??
            fechaDesde.toISOString().slice(0, 10);

        const hastaTexto =
            searchParams.get("hasta") ?? hoy;

        const desde = new Date(`${desdeTexto}T00:00:00-05:00`);
        const hasta = new Date(`${hastaTexto}T00:00:00-05:00`);
        hasta.setDate(hasta.getDate() + 1);

        if (
            Number.isNaN(desde.getTime()) ||
            Number.isNaN(hasta.getTime()) ||
            desde >= hasta
        ) {
            return NextResponse.json(
                { error: "El periodo seleccionado no es válido." },
                { status: 400 }
            );
        }

        const tipo = (
            searchParams.get("tipo") ?? "creadas"
        ) as TipoAnalisis;

        const agrupacion = (
            searchParams.get("agrupacion") ?? "diaria"
        ) as Agrupacion;

        if (!["creadas", "estados"].includes(tipo)) {
            return NextResponse.json(
                { error: "El tipo de análisis no es válido." },
                { status: 400 }
            );
        }

        if (!["diaria", "semanal", "mensual"].includes(agrupacion)) {
            return NextResponse.json(
                { error: "La agrupación seleccionada no es válida." },
                { status: 400 }
            );
        }

        const filtroEstado = searchParams.get("estado") ?? "todos";
        const filtroCategoria = searchParams.get("categoria") ?? "todas";
        const filtroPrioridad = searchParams.get("prioridad") ?? "todas";
        const filtroTecnico = searchParams.get("tecnico") ?? "todos";

        const [incidencias, historial, tecnicos] = await Promise.all([
            prisma.incidencia.findMany({
                select: {
                    id_incidencia: true,
                    fecha_creacion: true,
                },
            }),

            prisma.historial.findMany({
                orderBy: [
                    { id_incidencia: "asc" },
                    { fecha_registro: "asc" },
                    { id_historial: "asc" },
                ],
                include: {
                    estado: true,
                    categoria: true,
                    prioridad: true,
                },
            }),

            prisma.personal.findMany({
                select: {
                    id_personal: true,
                    nombres: true,
                    apellidos: true,
                },
            }),
        ]);

        const nombreTecnico = new Map(
            tecnicos.map((tecnico) => [
                tecnico.id_personal,
                `${tecnico.nombres} ${tecnico.apellidos}`,
            ])
        );

        const historialPorIncidencia = new Map<
            number,
            typeof historial
        >();

        for (const registro of historial) {
            const lista =
                historialPorIncidencia.get(registro.id_incidencia) ?? [];

            lista.push(registro);
            historialPorIncidencia.set(registro.id_incidencia, lista);
        }

        const ultimoRegistro = new Map<
            number,
            (typeof historial)[number]
        >();

        for (const [id, registros] of historialPorIncidencia) {
            const ultimo = registros[registros.length - 1];

            if (ultimo) {
                ultimoRegistro.set(id, ultimo);
            }
        }

        function coincideConFiltros(registro: {
            estado: { nombre: string };
            categoria: { nombre: string };
            prioridad: { nombre: string };
            id_tecnico: number;
        }) {
            return (
                (filtroEstado === "todos" ||
                    registro.estado.nombre === filtroEstado) &&
                (filtroCategoria === "todas" ||
                    registro.categoria.nombre === filtroCategoria) &&
                (filtroPrioridad === "todas" ||
                    registro.prioridad.nombre === filtroPrioridad) &&
                (filtroTecnico === "todos" ||
                    registro.id_tecnico === Number(filtroTecnico))
            );
        }

        const incidenciasFiltradas = incidencias.filter((incidencia) => {
            const ultimo = ultimoRegistro.get(incidencia.id_incidencia);

            return (
                dentroDelPeriodo(
                    incidencia.fecha_creacion,
                    desde,
                    hasta
                ) &&
                (!ultimo || coincideConFiltros(ultimo))
            );
        });

        const conteoActual = new Map<string, number>();

        for (const incidencia of incidenciasFiltradas) {
            const estado =
                ultimoRegistro.get(incidencia.id_incidencia)?.estado.nombre ??
                "Sin historial";

            conteoActual.set(
                estado,
                (conteoActual.get(estado) ?? 0) + 1
            );
        }

        function agruparActual(
            campo: "estado" | "categoria" | "prioridad" | "tecnico"
        ) {
            const conteo = new Map<string, number>();

            for (const incidencia of incidenciasFiltradas) {
                const ultimo = ultimoRegistro.get(incidencia.id_incidencia);

                let nombre = "Sin historial";

                if (ultimo) {
                    if (campo === "estado") {
                        nombre = ultimo.estado.nombre;
                    } else if (campo === "categoria") {
                        nombre = ultimo.categoria.nombre;
                    } else if (campo === "prioridad") {
                        nombre = ultimo.prioridad.nombre;
                    } else {
                        nombre =
                            nombreTecnico.get(ultimo.id_tecnico) ??
                            "No disponible";
                    }
                }

                conteo.set(nombre, (conteo.get(nombre) ?? 0) + 1);
            }

            return Array.from(conteo, ([nombre, cantidad]) => ({
                nombre,
                cantidad,
            })).sort((a, b) => b.cantidad - a.cantidad);
        }

        const temporal = new Map<
            string,
            {
                fecha: string;
                etiqueta: string;
                total: number;
                asignadas: number;
                enProceso: number;
                resueltas: number;
                cerradas: number;
            }
        >();

        function obtenerPunto(fecha: Date) {
            const periodo = obtenerPeriodo(fecha, agrupacion);

            if (!temporal.has(periodo.clave)) {
                temporal.set(periodo.clave, {
                    fecha: periodo.clave,
                    etiqueta: periodo.etiqueta,
                    total: 0,
                    asignadas: 0,
                    enProceso: 0,
                    resueltas: 0,
                    cerradas: 0,
                });
            }

            return temporal.get(periodo.clave)!;
        }

        if (tipo === "creadas") {
            for (const incidencia of incidenciasFiltradas) {
                obtenerPunto(incidencia.fecha_creacion).total++;
            }
        } else {
            for (const registros of historialPorIncidencia.values()) {
                for (let i = 1; i < registros.length; i++) {
                    const anterior = registros[i - 1];
                    const actual = registros[i];

                    // Solo se consideran cambios reales de estado.
                    if (anterior.id_estado === actual.id_estado) {
                        continue;
                    }

                    if (
                        !dentroDelPeriodo(
                            actual.fecha_registro,
                            desde,
                            hasta
                        ) ||
                        !coincideConFiltros(actual)
                    ) {
                        continue;
                    }

                    const punto = obtenerPunto(actual.fecha_registro);

                    switch (actual.estado.nombre.toLowerCase()) {
                        case "asignada":
                            punto.asignadas++;
                            break;
                        case "en proceso":
                            punto.enProceso++;
                            break;
                        case "resuelta":
                            punto.resueltas++;
                            break;
                        case "cerrada":
                            punto.cerradas++;
                            break;
                    }

                    punto.total++;
                }
            }
        }

        const resumen = {
            total: incidenciasFiltradas.length,
            asignadas: conteoActual.get("Asignada") ?? 0,
            enProceso: conteoActual.get("En proceso") ?? 0,
            resueltas: conteoActual.get("Resuelta") ?? 0,
            cerradas: conteoActual.get("Cerrada") ?? 0,
        };

        return NextResponse.json({
            resumen,
            temporal: Array.from(temporal.values()).sort((a, b) =>
                a.fecha.localeCompare(b.fecha)
            ),
            porEstado: agruparActual("estado"),
            porCategoria: agruparActual("categoria"),
            porPrioridad: agruparActual("prioridad"),
            porTecnico: agruparActual("tecnico"),
            opciones: {
                estados: [
                    ...new Set(historial.map((item) => item.estado.nombre)),
                ],
                categorias: [
                    ...new Set(historial.map((item) => item.categoria.nombre)),
                ],
                prioridades: [
                    ...new Set(historial.map((item) => item.prioridad.nombre)),
                ],
                tecnicos: tecnicos.map((tecnico) => ({
                    id: tecnico.id_personal,
                    nombre: `${tecnico.nombres} ${tecnico.apellidos}`,
                })),
            },
        });
    } catch (error) {
        console.error("Error al generar el análisis de indicadores:", error);

        return NextResponse.json(
            {
                error: "No se pudo generar el análisis de indicadores.",
            },
            { status: 500 }
        );
    }
}