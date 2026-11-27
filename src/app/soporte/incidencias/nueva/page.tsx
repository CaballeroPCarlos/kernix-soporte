
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/registro.module.css";

type Categoria = {
    id_categoria: number;
    nombre: string;
};

type Prioridad = {
    id_prioridad: number;
    nombre: string;
};

type Tecnico = {
    id_personal: number;
    nombres: string;
    apellidos: string;
};

type DatosFormulario = {
    nombres: string;
    apellidos: string;
    telefono: string;
    correo: string;
    titulo: string;
    descripcion: string;
    id_categoria: string;
    id_prioridad: string;
    id_tecnico: string;
};

type IncidenciaRegistrada = {
    id_incidencia: number;
    codigo: string;
};

const formularioInicial: DatosFormulario = {
    nombres: "",
    apellidos: "",
    telefono: "",
    correo: "",
    titulo: "",
    descripcion: "",
    id_categoria: "",
    id_prioridad: "",
    id_tecnico: "",
};

export default function NuevaIncidenciaPage() {
    const { usuario, cargando } = useAuth();
    const router = useRouter();

    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [prioridades, setPrioridades] = useState<Prioridad[]>([]);
    const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
    const [formulario, setFormulario] = useState<DatosFormulario>(formularioInicial);

    const [cargandoOpciones, setCargandoOpciones] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [registrada, setRegistrada] = useState<IncidenciaRegistrada | null>(null);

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

        async function cargarOpciones() {
            try {
                const respuesta = await fetch("/api/soporte/incidencias");
                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        datos.error ?? "No se pudieron cargar las opciones.",
                    );
                }

                if (cancelado) return;

                setCategorias(datos.categorias);
                setPrioridades(datos.prioridades);
                setTecnicos(datos.tecnicos);
            } catch (error) {
                if (!cancelado) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "No se pudieron cargar las opciones del formulario.",
                    );
                }
            } finally {
                if (!cancelado) setCargandoOpciones(false);
            }
        }

        void cargarOpciones();

        return () => {
            cancelado = true;
        };
    }, [cargando, usuario, router]);

    function actualizarCampo(
        campo: keyof DatosFormulario,
        valor: string,
    ) {
        setFormulario((actual) => ({
            ...actual,
            [campo]: valor,
        }));
    }

    async function registrarIncidencia(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setError("");
        setGuardando(true);

        try {
            if (!usuario) {
                throw new Error("La sesión no está disponible.");
            }

            const respuesta = await fetch("/api/soporte/incidencias", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...formulario,
                    id_personal: usuario.id_personal,
                }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error ?? "No se pudo registrar la incidencia.",
                );
            }

            setRegistrada(datos as IncidenciaRegistrada);
            setFormulario(formularioInicial);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al registrar la incidencia.",
            );
        } finally {
            setGuardando(false);
        }
    }

    function registrarOtra() {
        setRegistrada(null);
        setError("");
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
                <nav className={styles.breadcrumb} aria-label="Ruta de navegación">
                    <Link href="/soporte">Inicio</Link>
                    <span>/</span>
                    <span>Nueva incidencia</span>
                </nav>

                <div className={styles.pageHeading}>
                    <div>
                        <p className={styles.eyebrow}>GESTIÓN DE INCIDENCIAS</p>
                        <h1>Registrar incidencia</h1>
                        <p className={styles.subtitle}>
                            Registra los datos del solicitante y la información del problema.
                        </p>
                    </div>
                </div>

                {registrada ? (
                    <section className={styles.successPanel} role="status">
                        <div className={styles.successIcon}>✓</div>
                        <h2>Incidencia registrada correctamente</h2>
                        <p>
                            Se registró la incidencia{" "}
                            <strong>{registrada.codigo}</strong> con estado inicial
                            <strong> Asignada</strong>.
                        </p>
                        <div className={styles.successActions}>
                            <button
                                type="button"
                                onClick={registrarOtra}
                                className={styles.secondaryButton}
                            >
                                Registrar otra incidencia
                            </button>
                            <Link href="/soporte" className={styles.primaryButton}>
                                Volver al inicio
                            </Link>
                        </div>
                    </section>
                ) : (
                    <form className={styles.form} onSubmit={registrarIncidencia}>
                        <section className={styles.section}>
                            <div className={styles.sectionHeading}>
                                <span className={styles.sectionNumber}>01</span>
                                <div>
                                    <h2>Datos del cliente</h2>
                                    <p>Información de contacto de quien reporta el problema.</p>
                                </div>
                            </div>

                            <div className={styles.fields}>
                                <div className={styles.field}>
                                    <label htmlFor="nombres">
                                        Nombres <span>*</span>
                                    </label>
                                    <input
                                        id="nombres"
                                        name="nombres"
                                        value={formulario.nombres}
                                        onChange={(e) =>
                                            actualizarCampo("nombres", e.target.value)
                                        }
                                        maxLength={100}
                                        autoComplete="given-name"
                                        required
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="apellidos">
                                        Apellidos <span>*</span>
                                    </label>
                                    <input
                                        id="apellidos"
                                        name="apellidos"
                                        value={formulario.apellidos}
                                        onChange={(e) =>
                                            actualizarCampo("apellidos", e.target.value)
                                        }
                                        maxLength={100}
                                        autoComplete="family-name"
                                        required
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="telefono">Teléfono</label>
                                    <input
                                        id="telefono"
                                        name="telefono"
                                        type="tel"
                                        value={formulario.telefono}
                                        onChange={(e) =>
                                            actualizarCampo("telefono", e.target.value)
                                        }
                                        maxLength={30}
                                        autoComplete="tel"
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="correo">Correo electrónico</label>
                                    <input
                                        id="correo"
                                        name="correo"
                                        type="email"
                                        value={formulario.correo}
                                        onChange={(e) =>
                                            actualizarCampo("correo", e.target.value)
                                        }
                                        maxLength={255}
                                        autoComplete="email"
                                    />
                                </div>
                                <p className={styles.fieldHint}>
                                    Se debe proporcionar al menos un medio de contacto: teléfono o correo electrónico.
                                </p>
                            </div>
                        </section>

                        <section className={styles.section}>
                            <div className={styles.sectionHeading}>
                                <span className={styles.sectionNumber}>02</span>
                                <div>
                                    <h2>Información de la incidencia</h2>
                                    <p>Describe el problema para facilitar su atención.</p>
                                </div>
                            </div>

                            <div className={styles.fields}>
                                <div className={`${styles.field} ${styles.fullWidth}`}>
                                    <label htmlFor="titulo">
                                        Título del problema <span>*</span>
                                    </label>
                                    <input
                                        id="titulo"
                                        name="titulo"
                                        value={formulario.titulo}
                                        onChange={(e) =>
                                            actualizarCampo("titulo", e.target.value)
                                        }
                                        maxLength={255}
                                        placeholder="Ej. Error al ingresar al sistema"
                                        required
                                    />
                                </div>

                                <div className={`${styles.field} ${styles.fullWidth}`}>
                                    <label htmlFor="descripcion">
                                        Descripción <span>*</span>
                                    </label>
                                    <textarea
                                        id="descripcion"
                                        name="descripcion"
                                        value={formulario.descripcion}
                                        onChange={(e) =>
                                            actualizarCampo("descripcion", e.target.value)
                                        }
                                        placeholder="Describe el problema, qué ocurre y en qué circunstancias."
                                        required
                                    />
                                </div>
                            </div>
                        </section>

                        <section className={styles.section}>
                            <div className={styles.sectionHeading}>
                                <span className={styles.sectionNumber}>03</span>
                                <div>
                                    <h2>Clasificación y asignación</h2>
                                    <p>Define la categoría, prioridad y técnico responsable.</p>
                                </div>
                            </div>

                            {cargandoOpciones ? (
                                <p className={styles.loadingOptions}>
                                    Cargando categorías, prioridades y técnicos...
                                </p>
                            ) : (
                                <div className={styles.fields}>
                                    <div className={styles.field}>
                                        <label htmlFor="id_categoria">
                                            Categoría <span>*</span>
                                        </label>
                                        <select
                                            id="id_categoria"
                                            name="id_categoria"
                                            value={formulario.id_categoria}
                                            onChange={(e) =>
                                                actualizarCampo("id_categoria", e.target.value)
                                            }
                                            required
                                        >
                                            <option value="">Seleccionar categoría</option>
                                            {categorias.map((categoria) => (
                                                <option
                                                    key={categoria.id_categoria}
                                                    value={categoria.id_categoria}
                                                >
                                                    {categoria.nombre}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className={styles.field}>
                                        <label htmlFor="id_prioridad">
                                            Prioridad <span>*</span>
                                        </label>
                                        <select
                                            id="id_prioridad"
                                            name="id_prioridad"
                                            value={formulario.id_prioridad}
                                            onChange={(e) =>
                                                actualizarCampo("id_prioridad", e.target.value)
                                            }
                                            required
                                        >
                                            <option value="">Seleccionar prioridad</option>
                                            {prioridades.map((prioridad) => (
                                                <option
                                                    key={prioridad.id_prioridad}
                                                    value={prioridad.id_prioridad}
                                                >
                                                    {prioridad.nombre}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className={`${styles.field} ${styles.fullWidth}`}>
                                        <label htmlFor="id_tecnico">
                                            Técnico responsable <span>*</span>
                                        </label>
                                        <select
                                            id="id_tecnico"
                                            name="id_tecnico"
                                            value={formulario.id_tecnico}
                                            onChange={(e) =>
                                                actualizarCampo("id_tecnico", e.target.value)
                                            }
                                            required
                                        >
                                            <option value="">Seleccionar técnico responsable</option>
                                            {tecnicos.map((tecnico) => (
                                                <option
                                                    key={tecnico.id_personal}
                                                    value={tecnico.id_personal}
                                                >
                                                    {tecnico.nombres} {tecnico.apellidos}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                            <div className={styles.initialStatus}>
                                <span className={styles.statusDot} />
                                <div>
                                    <strong>Estado inicial: Asignada</strong>
                                    <p>Se establece automáticamente al registrar la incidencia.</p>
                                </div>
                            </div>
                        </section>

                        {error && (
                            <div className={styles.errorMessage} role="alert">
                                {error}
                            </div>
                        )}

                        {!cargandoOpciones &&
                            (categorias.length === 0 ||
                                prioridades.length === 0 ||
                                tecnicos.length === 0) && (
                                <p className={styles.errorMessage} role="alert">
                                    Faltan categorías, prioridades o técnicos activos en la base
                                    de datos. No se puede completar el registro.
                                </p>
                            )}

                        <div className={styles.formActions}>
                            <Link href="/soporte" className={styles.cancelButton}>
                                Cancelar
                            </Link>
                            <button
                                type="submit"
                                className={styles.primaryButton}
                                disabled={
                                    guardando ||
                                    cargandoOpciones ||
                                    categorias.length === 0 ||
                                    prioridades.length === 0 ||
                                    tecnicos.length === 0
                                }
                            >
                                {guardando ? "Registrando..." : "Registrar incidencia"}
                            </button>
                        </div>
                    </form>
                )}
            </main>

            <footer className={styles.footer}>
                Kernix S.A.C. · Sistema de gestión de incidencias de TI
            </footer>
        </div>
    );
}
