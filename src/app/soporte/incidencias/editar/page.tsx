"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/consulta.module.css";
import stylesEditar from "@/styles/editar.module.css";

type Opcion = {
    id_estado?: number;
    id_prioridad?: number;
    id_categoria?: number;
    id_personal?: number;
    nombre?: string;
    nombres?: string;
    apellidos?: string;
};

type DatosEdicion = {
    incidencia: {
        id_incidencia: number;
        codigo: string;
        titulo: string;
        descripcion: string;
        fecha_creacion: string;
        fecha_cierre: string | null;
        contacto: {
            id_contacto: number;
            nombres: string;
            apellidos: string;
            telefono: string | null;
            correo: string | null;
        };
        historial: {
            id_estado: number;
            id_prioridad: number;
            id_categoria: number;
            id_tecnico: number;
            diagnostico: string | null;
            solucion: string | null;
            motivo_registro: string | null;
            fecha_registro: string;
        };
    };
    opciones: {
        categorias: Opcion[];
        prioridades: Opcion[];
        estados: Opcion[];
        tecnicos: Opcion[];
    };
};

type Formulario = {
    nombres: string;
    apellidos: string;
    telefono: string;
    correo: string;
    id_estado: string;
    id_prioridad: string;
    id_categoria: string;
    id_tecnico: string;
    diagnostico: string;
    solucion: string;
    motivo_registro: string;
};

export default function EditarIncidenciaPage() {
    const { usuario, cargando } = useAuth();
    const router = useRouter();

    const [datos, setDatos] = useState<DatosEdicion | null>(null);
    const [formulario, setFormulario] = useState<Formulario>({
        nombres: "",
        apellidos: "",
        telefono: "",
        correo: "",
        id_estado: "",
        id_prioridad: "",
        id_categoria: "",
        id_tecnico: "",
        diagnostico: "",
        solucion: "",
        motivo_registro: "",
    });

    const [idIncidencia, setIdIncidencia] = useState<number | null>(null);
    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    useEffect(() => {
        const parametro = new URLSearchParams(
            window.location.search,
        ).get("id_incidencia");

        const id = Number(parametro);

        if (parametro && Number.isInteger(id) && id > 0) {
            setIdIncidencia(id);
        } else {
            setError("El identificador de la incidencia no es válido.");
            setCargandoDatos(false);
        }
    }, []);

    useEffect(() => {
        if (cargando || idIncidencia === null) return;

        if (!usuario) {
            router.replace("/");
            return;
        }

        if (usuario.rol !== "Soporte Técnico") {
            router.replace("/tecnico");
            return;
        }

        let cancelado = false;

        async function cargarDatos() {
            try {
                setCargandoDatos(true);
                setError("");

                const respuesta = await fetch(
                    `/api/soporte/incidencias/editar?id_incidencia=${idIncidencia}`,
                );

                const resultado = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        resultado.error ??
                        "No se pudieron cargar los datos.",
                    );
                }

                if (cancelado) return;

                const datosCargados = resultado as DatosEdicion;
                const incidencia = datosCargados.incidencia;
                const contacto = incidencia.contacto;
                const historial = incidencia.historial;

                setDatos(datosCargados);

                setFormulario({
                    nombres: contacto.nombres,
                    apellidos: contacto.apellidos,
                    telefono: contacto.telefono ?? "",
                    correo: contacto.correo ?? "",
                    id_estado: String(historial.id_estado),
                    id_prioridad: String(historial.id_prioridad),
                    id_categoria: String(historial.id_categoria),
                    id_tecnico: String(historial.id_tecnico),
                    diagnostico: historial.diagnostico ?? "",
                    solucion: historial.solucion ?? "",
                    motivo_registro: historial.motivo_registro ?? "",
                });
            } catch (error) {
                if (!cancelado) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Ocurrió un error al cargar los datos.",
                    );
                }
            } finally {
                if (!cancelado) setCargandoDatos(false);
            }
        }

        void cargarDatos();

        return () => {
            cancelado = true;
        };
    }, [cargando, usuario, router, idIncidencia]);

    function cambiarCampo(nombre: keyof Formulario, valor: string) {
        setFormulario((actual) => ({
            ...actual,
            [nombre]: valor,
        }));
    }

    function formatoFecha(fecha: string) {
        return new Intl.DateTimeFormat("es-PE", {
            dateStyle: "short",
            timeStyle: "short",
        }).format(new Date(fecha));
    }

    async function guardarCambios(
        evento: FormEvent<HTMLFormElement>,
    ) {
        evento.preventDefault();

        if (!datos || !usuario || idIncidencia === null) return;

        setError("");
        setMensaje("");

        if (
            !formulario.telefono.trim() &&
            !formulario.correo.trim()
        ) {
            setError(
                "Debes registrar al menos un teléfono o un correo electrónico del contacto.",
            );
            return;
        }

        if (!formulario.motivo_registro.trim()) {
            setError("El motivo del registro es obligatorio.");
            return;
        }

        setGuardando(true);

        try {
            const respuesta = await fetch(
                "/api/soporte/incidencias/editar",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        id_incidencia: idIncidencia,
                        id_personal: usuario.id_personal,
                        nombres: formulario.nombres,
                        apellidos: formulario.apellidos,
                        telefono: formulario.telefono,
                        correo: formulario.correo,
                        id_estado: Number(formulario.id_estado),
                        id_prioridad: Number(formulario.id_prioridad),
                        id_categoria: Number(formulario.id_categoria),
                        id_tecnico: Number(formulario.id_tecnico),
                        diagnostico: formulario.diagnostico,
                        solucion: formulario.solucion,
                        motivo_registro: formulario.motivo_registro,
                    }),
                },
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.error ??
                    "No se pudieron guardar los cambios.",
                );
            }

            setMensaje(resultado.mensaje);

            router.push(
                `/soporte/incidencias/historial?id_incidencia=${idIncidencia}`,
            );
            router.refresh();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al guardar los cambios.",
            );
        } finally {
            setGuardando(false);
        }
    }

    if (cargando || !usuario || usuario.rol !== "Soporte Técnico") {
        return <main className={styles.loading}>Cargando...</main>;
    }

    if (cargandoDatos) {
        return (
            <main className={styles.loading}>
                Cargando incidencia...
            </main>
        );
    }

    if (!datos) {
        return (
            <main
                className={`${styles.main} ${stylesEditar.mainError}`}
            >
                <div className={styles.errorMessage} role="alert">
                    {error ||
                        "No se pudieron cargar los datos de la incidencia."}
                </div>

                <Link
                    href="/soporte/incidencias"
                    className={styles.primaryButton}
                >
                    Volver a incidencias
                </Link>
            </main>
        );
    }

    const incidencia = datos.incidencia;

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

            <main
                className={`${styles.main} ${stylesEditar.mainEdicion}`}
            >
                <nav
                    className={styles.breadcrumb}
                    aria-label="Ruta de navegación"
                >
                    <Link href="/soporte">Inicio</Link>
                    <span>/</span>
                    <Link href="/soporte/incidencias">
                        Incidencias
                    </Link>
                    <span>/</span>
                    <span>Editar registro</span>
                </nav>

                <div className={styles.pageHeading}>
                    <div>
                        <p className={styles.eyebrow}>
                            GESTIÓN DE INCIDENCIAS
                        </p>

                        <h1>Editar registro de incidencia</h1>

                        <p className={styles.subtitle}>
                            Corrige los datos del contacto y registra los
                            cambios en el historial de atención.
                        </p>
                    </div>
                </div>

                {mensaje && (
                    <div
                        role="status"
                        className={stylesEditar.mensajeExito}
                    >
                        {mensaje}
                    </div>
                )}

                <form onSubmit={guardarCambios}>
                    <section className={stylesEditar.seccion}>
                        <h2 className={stylesEditar.tituloSeccion}>
                            Datos de la incidencia
                        </h2>

                        <p className={stylesEditar.textoInformativo}>
                            Estos datos son informativos y no se modificarán.
                        </p>

                        <div className={stylesEditar.cuadrilla}>
                            <div className={stylesEditar.grupo}>
                                <label className={stylesEditar.etiqueta}>
                                    Código
                                </label>

                                <input
                                    className={stylesEditar.campo}
                                    value={incidencia.codigo}
                                    readOnly
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label className={stylesEditar.etiqueta}>
                                    Fecha de creación
                                </label>

                                <input
                                    className={stylesEditar.campo}
                                    value={formatoFecha(
                                        incidencia.fecha_creacion,
                                    )}
                                    readOnly
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label className={stylesEditar.etiqueta}>
                                    Fecha de cierre
                                </label>

                                <input
                                    className={stylesEditar.campo}
                                    value={
                                        incidencia.fecha_cierre
                                            ? formatoFecha(
                                                incidencia.fecha_cierre,
                                            )
                                            : "Sin fecha de cierre"
                                    }
                                    readOnly
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label className={stylesEditar.etiqueta}>
                                    Título
                                </label>

                                <input
                                    className={stylesEditar.campo}
                                    value={incidencia.titulo}
                                    readOnly
                                />
                            </div>

                            <div
                                className={`${stylesEditar.grupo} ${stylesEditar.grupoCompleto}`}
                            >
                                <label className={stylesEditar.etiqueta}>
                                    Descripción
                                </label>

                                <textarea
                                    className={`${stylesEditar.campo} ${stylesEditar.textareaDescripcion}`}
                                    value={incidencia.descripcion}
                                    readOnly
                                />
                            </div>
                        </div>
                    </section>

                    <section className={stylesEditar.seccion}>
                        <h2 className={stylesEditar.tituloSeccion}>
                            Datos del contacto
                        </h2>

                        <p className={stylesEditar.textoInformativo}>
                            Los cambios en esta sección actualizarán los datos
                            del contacto asociado a la incidencia.
                        </p>

                        <div className={stylesEditar.cuadrilla}>
                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="nombres"
                                    className={stylesEditar.etiqueta}
                                >
                                    Nombres *
                                </label>

                                <input
                                    id="nombres"
                                    className={stylesEditar.campo}
                                    value={formulario.nombres}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "nombres",
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="apellidos"
                                    className={stylesEditar.etiqueta}
                                >
                                    Apellidos *
                                </label>

                                <input
                                    id="apellidos"
                                    className={stylesEditar.campo}
                                    value={formulario.apellidos}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "apellidos",
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="telefono"
                                    className={stylesEditar.etiqueta}
                                >
                                    Teléfono
                                </label>

                                <input
                                    id="telefono"
                                    type="tel"
                                    className={stylesEditar.campo}
                                    value={formulario.telefono}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "telefono",
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="correo"
                                    className={stylesEditar.etiqueta}
                                >
                                    Correo electrónico
                                </label>

                                <input
                                    id="correo"
                                    type="email"
                                    className={stylesEditar.campo}
                                    value={formulario.correo}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "correo",
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </section>

                    <section className={stylesEditar.seccion}>
                        <h2 className={stylesEditar.tituloSeccion}>
                            Nuevo registro de atención
                        </h2>

                        <p className={stylesEditar.textoInformativo}>
                            Los valores se cargan desde el historial más
                            reciente. Al guardar, se crea un nuevo registro y
                            se conserva el anterior.
                        </p>

                        <div className={stylesEditar.cuadrilla}>
                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="estado"
                                    className={stylesEditar.etiqueta}
                                >
                                    Estado *
                                </label>

                                <select
                                    id="estado"
                                    className={stylesEditar.campo}
                                    value={formulario.id_estado}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "id_estado",
                                            e.target.value,
                                        )
                                    }
                                    required
                                >
                                    {datos.opciones.estados.map((opcion) => (
                                        <option
                                            key={opcion.id_estado}
                                            value={opcion.id_estado}
                                        >
                                            {opcion.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="prioridad"
                                    className={stylesEditar.etiqueta}
                                >
                                    Prioridad *
                                </label>

                                <select
                                    id="prioridad"
                                    className={stylesEditar.campo}
                                    value={formulario.id_prioridad}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "id_prioridad",
                                            e.target.value,
                                        )
                                    }
                                    required
                                >
                                    {datos.opciones.prioridades.map(
                                        (opcion) => (
                                            <option
                                                key={opcion.id_prioridad}
                                                value={opcion.id_prioridad}
                                            >
                                                {opcion.nombre}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="categoria"
                                    className={stylesEditar.etiqueta}
                                >
                                    Categoría *
                                </label>

                                <select
                                    id="categoria"
                                    className={stylesEditar.campo}
                                    value={formulario.id_categoria}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "id_categoria",
                                            e.target.value,
                                        )
                                    }
                                    required
                                >
                                    {datos.opciones.categorias.map(
                                        (opcion) => (
                                            <option
                                                key={opcion.id_categoria}
                                                value={opcion.id_categoria}
                                            >
                                                {opcion.nombre}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </div>

                            <div className={stylesEditar.grupo}>
                                <label
                                    htmlFor="tecnico"
                                    className={stylesEditar.etiqueta}
                                >
                                    Técnico responsable *
                                </label>

                                <select
                                    id="tecnico"
                                    className={stylesEditar.campo}
                                    value={formulario.id_tecnico}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "id_tecnico",
                                            e.target.value,
                                        )
                                    }
                                    required
                                >
                                    {datos.opciones.tecnicos.map((opcion) => (
                                        <option
                                            key={opcion.id_personal}
                                            value={opcion.id_personal}
                                        >
                                            {opcion.nombres}{" "}
                                            {opcion.apellidos}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div
                                className={`${stylesEditar.grupo} ${stylesEditar.grupoCompleto}`}
                            >
                                <label
                                    htmlFor="diagnostico"
                                    className={stylesEditar.etiqueta}
                                >
                                    Diagnóstico
                                </label>

                                <textarea
                                    id="diagnostico"
                                    className={`${stylesEditar.campo} ${stylesEditar.textareaGrande}`}
                                    value={formulario.diagnostico}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "diagnostico",
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div
                                className={`${stylesEditar.grupo} ${stylesEditar.grupoCompleto}`}
                            >
                                <label
                                    htmlFor="solucion"
                                    className={stylesEditar.etiqueta}
                                >
                                    Solución o acciones realizadas
                                </label>

                                <textarea
                                    id="solucion"
                                    className={`${stylesEditar.campo} ${stylesEditar.textareaGrande}`}
                                    value={formulario.solucion}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "solucion",
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div
                                className={`${stylesEditar.grupo} ${stylesEditar.grupoCompleto}`}
                            >
                                <label
                                    htmlFor="motivo_registro"
                                    className={stylesEditar.etiqueta}
                                >
                                    Motivo del registro
                                </label>

                                <textarea
                                    id="motivo_registro"
                                    className={`${stylesEditar.campo} ${stylesEditar.textareaMotivo}`}
                                    onChange={(e) =>
                                        cambiarCampo(
                                            "motivo_registro",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Describe el motivo de esta actualización."
                                    required
                                />
                            </div>
                        </div>
                    </section>

                    <div className={stylesEditar.acciones}>
                        <button
                            type="submit"
                            className={styles.primaryButton}
                            disabled={guardando}
                        >
                            {guardando
                                ? "Guardando cambios..."
                                : "Guardar cambios"}
                        </button>

                        <Link
                            href="/soporte/incidencias"
                            className={`${styles.backLink} ${stylesEditar.cancelarLink}`}
                        >
                            Cancelar
                        </Link>
                    </div>
                </form>

                {error && (
                    <div
                        className={`${styles.errorMessage} ${stylesEditar.errorFinal}`}
                        role="alert"
                    >
                        {error}
                    </div>
                )}
            </main>

            <footer className={styles.footer}>
                Kernix S.A.C. · Sistema de gestión de incidencias de TI
            </footer>
        </div>
    );
}