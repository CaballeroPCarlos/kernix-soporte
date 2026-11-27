"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/Auth";

import FiltrosIndicadores from "@/components/indicadores/FiltrosIndicadores";
import TarjetaIndicador from "@/components/indicadores/TarjetaIndicador";
import GraficoTemporal from "@/components/indicadores/GraficoTemporal";
import GraficoDistribucion from "@/components/indicadores/GraficoDistribucion";
import GraficoBarras from "@/components/indicadores/GraficoBarras";

import type {
    DatosAnalisis,
    OpcionesIndicadores,
} from "@/components/indicadores/types";

import "@/styles/indicadores.css";

type Filtros = {
    desde: string;
    hasta: string;
    tipo: "creadas" | "estados";
    agrupacion: "diaria" | "semanal" | "mensual";
    estado: string;
    categoria: string;
    prioridad: string;
    tecnico: string;
};

function obtenerFechaLocal(diasAtras = 0) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - diasAtras);

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

const filtrosIniciales: Filtros = {
    desde: obtenerFechaLocal(30),
    hasta: obtenerFechaLocal(),
    tipo: "creadas",
    agrupacion: "diaria",
    estado: "todos",
    categoria: "todas",
    prioridad: "todas",
    tecnico: "todos",
};

const opcionesVacias: OpcionesIndicadores = {
    estados: [],
    categorias: [],
    prioridades: [],
    tecnicos: [],
};

export default function IndicadoresPage() {
    const { usuario, cargando, cerrarSesion } = useAuth();
    const router = useRouter();

    const [filtros, setFiltros] = useState<Filtros>(filtrosIniciales);
    const [datos, setDatos] = useState<DatosAnalisis | null>(null);
    const [opciones, setOpciones] =
        useState<OpcionesIndicadores>(opcionesVacias);

    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (cargando) return;

        if (!usuario) {
            router.replace("/");
            return;
        }

        if (usuario.rol !== "Soporte Técnico") {
            router.replace("/tecnico");
        }
    }, [cargando, usuario, router]);

    const cargarDatos = useCallback(async () => {
        setCargandoDatos(true);
        setError("");

        try {
            const parametros = new URLSearchParams({
                desde: filtros.desde,
                hasta: filtros.hasta,
                tipo: filtros.tipo,
                agrupacion: filtros.agrupacion,
                estado: filtros.estado,
                categoria: filtros.categoria,
                prioridad: filtros.prioridad,
                tecnico: filtros.tecnico,
            });

            const respuesta = await fetch(
                `/api/soporte/indicadores/analisis?${parametros.toString()}`
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.error ??
                    "No se pudieron cargar los indicadores."
                );
            }

            setDatos(resultado as DatosAnalisis);
            setOpciones(resultado.opciones ?? opcionesVacias);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al consultar los indicadores."
            );
        } finally {
            setCargandoDatos(false);
        }
    }, [filtros]);

    useEffect(() => {
        if (
            cargando ||
            !usuario ||
            usuario.rol !== "Soporte Técnico"
        ) {
            return;
        }

        cargarDatos();
    }, [cargando, usuario, cargarDatos]);

    function cambiarFiltro(
        campo: keyof Filtros,
        valor: string
    ) {
        setFiltros((actual) => ({
            ...actual,
            [campo]: valor,
        }));
    }

    function limpiarFiltros() {
        setFiltros({
            ...filtrosIniciales,
            desde: obtenerFechaLocal(30),
            hasta: obtenerFechaLocal(),
        });
    }

    if (
        cargando ||
        !usuario ||
        usuario.rol !== "Soporte Técnico"
    ) {
        return (
            <main className="indicatorsLoading">
                Verificando sesión...
            </main>
        );
    }

    const resumen = datos?.resumen;

    return (
        <div className="indicatorsPage">
            <header className="indicatorsHeader">
                <Link href="/soporte" className="indicatorsBrand">
                    <span className="indicatorsBrandIcon">K</span>
                    <span>
                        <strong>Kernix</strong>
                        <small>Soporte TI</small>
                    </span>
                </Link>

                <div className="indicatorsUser">
                    <div>
                        <strong>
                            {usuario.nombres} {usuario.apellidos}
                        </strong>
                        <span>{usuario.rol}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            cerrarSesion();
                            router.replace("/");
                        }}
                    >
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <main className="indicatorsMain">
                <div className="indicatorsBreadcrumb">
                    <Link href="/soporte">Panel principal</Link>
                    <span>/</span>
                    <span>Indicadores</span>
                </div>

                <section className="indicatorsWelcome">
                    <div>
                        <p className="indicatorsEyebrow">
                            TABLERO DE CONTROL
                        </p>

                        <h1>Indicadores y estadísticas</h1>

                        <p>
                            Consulta el comportamiento de las incidencias
                            y revisa su distribución según los criterios
                            de gestión.
                        </p>
                    </div>

                    <Link href="/soporte" className="backButton">
                        Volver al panel
                    </Link>
                </section>

                <FiltrosIndicadores
                    filtros={filtros}
                    opciones={opciones}
                    onChange={cambiarFiltro}
                    onLimpiar={limpiarFiltros}
                />

                {error && (
                    <div className="indicatorsError" role="alert">
                        {error}
                        <button
                            type="button"
                            onClick={cargarDatos}
                        >
                            Reintentar
                        </button>
                    </div>
                )}

                <section className="indicatorSummary">
                    <div className="indicatorSectionHeading">
                        <div>
                            <h2>Resumen de incidencias</h2>
                            <p>
                                Estado actual de las incidencias creadas
                                dentro del periodo seleccionado.
                            </p>
                        </div>
                    </div>

                    <div className="indicatorCards">
                        <TarjetaIndicador
                            titulo="Total"
                            valor={resumen?.total ?? 0}
                            descripcion="Incidencias del periodo"
                            simbolo="≡"
                            color="#0d6efd"
                        />

                        <TarjetaIndicador
                            titulo="Asignadas"
                            valor={resumen?.asignadas ?? 0}
                            descripcion="Pendientes de atención"
                            simbolo="○"
                            color="#0d6efd"
                        />

                        <TarjetaIndicador
                            titulo="En proceso"
                            valor={resumen?.enProceso ?? 0}
                            descripcion="Actualmente en atención"
                            simbolo="◷"
                            color="#fd7e14"
                        />

                        <TarjetaIndicador
                            titulo="Resueltas"
                            valor={resumen?.resueltas ?? 0}
                            descripcion="Incidencias solucionadas"
                            simbolo="✓"
                            color="#198754"
                        />

                        <TarjetaIndicador
                            titulo="Cerradas"
                            valor={resumen?.cerradas ?? 0}
                            descripcion="Incidencias cerradas"
                            simbolo="■"
                            color="#6c757d"
                        />
                    </div>
                </section>

                {cargandoDatos ? (
                    <div className="indicatorsLoadingPanel">
                        Cargando información estadística...
                    </div>
                ) : datos ? (
                    <>
                        <section className="indicatorSection">
                            <div className="indicatorSectionHeading">
                                <div>
                                    <h2>Análisis temporal</h2>
                                    <p>
                                        Evolución de las incidencias según
                                        el periodo y los filtros aplicados.
                                    </p>
                                </div>
                            </div>

                            <GraficoTemporal
                                datos={datos.temporal}
                                tipo={filtros.tipo}
                            />
                        </section>

                        <section className="indicatorSection">
                            <div className="indicatorSectionHeading">
                                <div>
                                    <h2>Distribución de incidencias</h2>
                                    <p>
                                        Composición de las incidencias
                                        según su estado y prioridad actual.
                                    </p>
                                </div>
                            </div>

                            <div className="indicatorChartsGrid">
                                <GraficoDistribucion
                                    titulo="Incidencias por estado"
                                    descripcion="Distribución según el estado actual."
                                    datos={datos.porEstado}
                                />

                                <GraficoDistribucion
                                    titulo="Incidencias por prioridad"
                                    descripcion="Distribución según el nivel de prioridad."
                                    datos={datos.porPrioridad}
                                />
                            </div>
                        </section>

                        <section className="indicatorSection">
                            <div className="indicatorSectionHeading">
                                <div>
                                    <h2>Comparación por clasificación</h2>
                                    <p>
                                        Distribución de las incidencias
                                        según su categoría y técnico asignado.
                                    </p>
                                </div>
                            </div>

                            <div className="indicatorChartsGrid">
                                <GraficoBarras
                                    titulo="Incidencias por categoría"
                                    descripcion="Cantidad de reportes por tipo de incidencia."
                                    datos={datos.porCategoria}
                                />

                                <GraficoBarras
                                    titulo="Incidencias por técnico responsable"
                                    descripcion="Cantidad de incidencias según el técnico asignado."
                                    datos={datos.porTecnico}
                                    horizontal
                                />
                            </div>
                        </section>
                    </>
                ) : (
                    <div className="indicatorsLoadingPanel">
                        No se pudo obtener la información.
                    </div>
                )}

                <footer className="indicatorsFooter">
                    Kernix S.A.C. · Sistema de gestión de incidencias de TI
                </footer>
            </main>
        </div>
    );
}