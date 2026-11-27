
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/consulta.module.css";

type Incidencia = {
    id_incidencia: number;
    codigo: string;
    titulo: string;
    descripcion: string;
    fecha_creacion: string;
    fecha_cierre: string | null;
    contacto: {
        nombres: string;
        apellidos: string;
        telefono: string | null;
        correo: string | null;
    };
    categoria: string;
    prioridad: string;
    estado: string;
    tecnico: string;
};

export default function ConsultarIncidenciasPage() {
    const { usuario, cargando } = useAuth();
    const router = useRouter();

    const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [error, setError] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("");
    const [filtroPrioridad, setFiltroPrioridad] = useState("");

    useEffect(() => {
        if (cargando) return;

        if (!usuario) {
            router.replace("/");
            return;
        }

        if (usuario.rol !== "Soporte Técnico") {
            router.replace("/tecnico");
            return;
        }

        let cancelado = false;

        async function cargarIncidencias() {
            try {
                const respuesta = await fetch(
                    "/api/soporte/incidencias?vista=listado",
                );
                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        datos.error ??
                        "No se pudieron consultar las incidencias.",
                    );
                }

                if (!cancelado) {
                    setIncidencias(datos.incidencias as Incidencia[]);
                }
            } catch (error) {
                if (!cancelado) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Ocurrió un error al consultar las incidencias.",
                    );
                }
            } finally {
                if (!cancelado) setCargandoDatos(false);
            }
        }

        void cargarIncidencias();

        return () => {
            cancelado = true;
        };
    }, [cargando, usuario, router]);

    const incidenciasFiltradas = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return incidencias.filter((incidencia) => {
            const coincideBusqueda =
                !termino ||
                [
                    incidencia.codigo,
                    incidencia.titulo,
                    incidencia.descripcion,
                    incidencia.contacto.nombres,
                    incidencia.contacto.apellidos,
                    incidencia.tecnico,
                ].some((valor) =>
                    valor.toLowerCase().includes(termino),
                );

            const coincideEstado =
                !filtroEstado || incidencia.estado === filtroEstado;

            const coincidePrioridad =
                !filtroPrioridad ||
                incidencia.prioridad === filtroPrioridad;

            return coincideBusqueda && coincideEstado && coincidePrioridad;
        });
    }, [incidencias, busqueda, filtroEstado, filtroPrioridad]);

    function formatoFecha(fecha: string) {
        return new Intl.DateTimeFormat("es-PE", {
            dateStyle: "short",
            timeStyle: "short",
        }).format(new Date(fecha));
    }

    function claseEstado(estado: string) {
        switch (estado.toLowerCase()) {
            case "asignada":
                return styles.statusAssigned;
            case "en proceso":
                return styles.statusProgress;
            case "resuelta":
                return styles.statusResolved;
            case "cerrada":
                return styles.statusClosed;
            default:
                return styles.statusUnknown;
        }
    }

    function limpiarFiltros() {
        setBusqueda("");
        setFiltroEstado("");
        setFiltroPrioridad("");
    }

    if (cargando || !usuario || usuario.rol !== "Soporte Técnico") {
        return <main className={styles.loading}>Cargando...</main>;
    }

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <Link href="/soporte" className={styles.brand}>
                    <span className={styles.brandIcon}>K</span>
                    <span>
                        <strong>Kernix</strong>
                        <small>Soporte TI</small>
                    </span>
                </Link>

                <div className={styles.headerRight}>
                    <span className={styles.userName}>
                        {usuario.nombres} {usuario.apellidos}
                    </span>
                    <Link href="/soporte" className={styles.backLink}>
                        Volver al inicio
                    </Link>
                </div>
            </header>

            <main className={styles.main}>
                <nav
                    className={styles.breadcrumb}
                    aria-label="Ruta de navegación"
                >
                    <Link href="/soporte">Inicio</Link>
                    <span>/</span>
                    <span>Incidencias</span>
                </nav>

                <div className={styles.pageHeading}>
                    <div>
                        <p className={styles.eyebrow}>
                            GESTIÓN DE INCIDENCIAS
                        </p>
                        <h1>Consultar incidencias</h1>
                        <p className={styles.subtitle}>
                            Busca y revisa las incidencias registradas en el
                            sistema.
                        </p>
                    </div>

                    <Link
                        href="/soporte/incidencias/nueva"
                        className={styles.primaryButton}
                    >
                        + Nueva incidencia
                    </Link>
                </div>

                <section className={styles.summary}>
                    <div className={styles.summaryItem}>
                        <span>Total de incidencias</span>
                        <strong>{incidencias.length}</strong>
                    </div>

                    <div className={styles.summaryItem}>
                        <span>Asignadas</span>
                        <strong>
                            {
                                incidencias.filter(
                                    (i) => i.estado === "Asignada",
                                ).length
                            }
                        </strong>
                    </div>

                    <div className={styles.summaryItem}>
                        <span>En proceso</span>
                        <strong>
                            {
                                incidencias.filter(
                                    (i) => i.estado === "En proceso",
                                ).length
                            }
                        </strong>
                    </div>

                    <div className={styles.summaryItem}>
                        <span>Resueltas</span>
                        <strong>
                            {
                                incidencias.filter(
                                    (i) => i.estado === "Resuelta",
                                ).length
                            }
                        </strong>
                    </div>
                </section>

                <section className={styles.listPanel}>
                    <div className={styles.panelHeading}>
                        <div>
                            <h2>Listado de incidencias</h2>
                            <p>
                                {incidenciasFiltradas.length} de{" "}
                                {incidencias.length} registros
                            </p>
                        </div>
                    </div>

                    <div className={styles.filters}>
                        <div className={styles.searchField}>
                            <label htmlFor="busqueda">Buscar</label>
                            <input
                                id="busqueda"
                                type="search"
                                placeholder="Código, título, solicitante o técnico..."
                                value={busqueda}
                                onChange={(e) =>
                                    setBusqueda(e.target.value)
                                }
                            />
                        </div>

                        <div className={styles.filterField}>
                            <label htmlFor="filtroEstado">Estado</label>
                            <select
                                id="filtroEstado"
                                value={filtroEstado}
                                onChange={(e) =>
                                    setFiltroEstado(e.target.value)
                                }
                            >
                                <option value="">Todos los estados</option>
                                <option value="Asignada">Asignada</option>
                                <option value="En proceso">En proceso</option>
                                <option value="Resuelta">Resuelta</option>
                                <option value="Cerrada">Cerrada</option>
                            </select>
                        </div>

                        <div className={styles.filterField}>
                            <label htmlFor="filtroPrioridad">
                                Prioridad
                            </label>
                            <select
                                id="filtroPrioridad"
                                value={filtroPrioridad}
                                onChange={(e) =>
                                    setFiltroPrioridad(e.target.value)
                                }
                            >
                                <option value="">Todas las prioridades</option>
                                <option value="Alta">Alta</option>
                                <option value="Media">Media</option>
                                <option value="Baja">Baja</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            className={styles.clearButton}
                            onClick={limpiarFiltros}
                        >
                            Limpiar
                        </button>
                    </div>

                    {error && (
                        <div className={styles.errorMessage} role="alert">
                            {error}
                        </div>
                    )}

                    {cargandoDatos ? (
                        <div className={styles.emptyState}>
                            Cargando incidencias...
                        </div>
                    ) : error ? null : incidenciasFiltradas.length === 0 ? (
                        <div className={styles.emptyState}>
                            <h3>
                                {incidencias.length === 0
                                    ? "Todavía no hay incidencias registradas"
                                    : "No se encontraron incidencias"}
                            </h3>
                            <p>
                                {incidencias.length === 0
                                    ? "Las incidencias registradas aparecerán en este listado."
                                    : "Prueba con otro término de búsqueda o limpia los filtros."}
                            </p>

                            {incidencias.length === 0 && (
                                <Link
                                    href="/soporte/incidencias/nueva"
                                    className={styles.primaryButton}
                                >
                                    Registrar incidencia
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Código / Fecha</th>
                                        <th>Incidencia</th>
                                        <th>Solicitante</th>
                                        <th>Prioridad</th>
                                        <th>Estado</th>
                                        <th>Técnico responsable</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {incidenciasFiltradas.map(
                                        (incidencia) => (
                                            <tr
                                                key={
                                                    incidencia.id_incidencia
                                                }
                                            >
                                                <td>
                                                    <strong
                                                        className={styles.code}
                                                    >
                                                        {incidencia.codigo}
                                                    </strong>
                                                    <span
                                                        className={
                                                            styles.secondaryText
                                                        }
                                                    >
                                                        {formatoFecha(
                                                            incidencia.fecha_creacion,
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <strong
                                                        className={
                                                            styles.incidentTitle
                                                        }
                                                    >
                                                        {incidencia.titulo}
                                                    </strong>
                                                    <span
                                                        className={
                                                            styles.secondaryText
                                                        }
                                                    >
                                                        {incidencia.categoria}
                                                    </span>
                                                </td>

                                                <td>
                                                    <strong>
                                                        {
                                                            incidencia.contacto
                                                                .nombres
                                                        }{" "}
                                                        {
                                                            incidencia.contacto
                                                                .apellidos
                                                        }
                                                    </strong>
                                                    <span
                                                        className={
                                                            styles.secondaryText
                                                        }
                                                    >
                                                        {incidencia.contacto
                                                            .telefono ||
                                                            incidencia.contacto
                                                                .correo ||
                                                            "Sin datos de contacto"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`${styles.priority} ${incidencia.prioridad ===
                                                                "Alta"
                                                                ? styles.priorityHigh
                                                                : incidencia.prioridad ===
                                                                    "Media"
                                                                    ? styles.priorityMedium
                                                                    : styles.priorityLow
                                                            }`}
                                                    >
                                                        {incidencia.prioridad}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`${styles.status
                                                            } ${claseEstado(
                                                                incidencia.estado,
                                                            )}`}
                                                    >
                                                        {incidencia.estado}
                                                    </span>
                                                </td>

                                                <td>{incidencia.tecnico}</td>

                                                <td>
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            flexDirection:
                                                                "column",
                                                            gap: "8px",
                                                            alignItems:
                                                                "flex-start",
                                                        }}
                                                    >
                                                        <Link
                                                            href={`/soporte/incidencias/historial?id_incidencia=${incidencia.id_incidencia}`}
                                                            className={
                                                                styles.primaryButton
                                                            }
                                                        >
                                                            Ver historial
                                                        </Link>

                                                        <Link
                                                            href={`/soporte/incidencias/editar?id_incidencia=${incidencia.id_incidencia}`}
                                                            className={
                                                                styles.primaryButton
                                                            }
                                                        >
                                                            Editar
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>

            <footer className={styles.footer}>
                Kernix S.A.C. · Sistema de gestión de incidencias de TI
            </footer>
        </div>
    );
}
