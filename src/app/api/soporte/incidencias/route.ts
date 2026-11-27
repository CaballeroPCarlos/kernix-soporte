
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";


export async function GET(request: Request) {
    try {
        const url = new URL(request.url);

        if (url.searchParams.get("vista") === "listado") {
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
                            categoria: true,
                            prioridad: true,
                            estado: true,
                        },
                    },
                },
            });

            const idsTecnicos = [
                ...new Set(
                    incidencias
                        .map((incidencia) => incidencia.historial[0]?.id_tecnico)
                        .filter((id): id is number => id !== undefined),
                ),
            ];

            const tecnicos = idsTecnicos.length
                ? await prisma.personal.findMany({
                    where: {
                        id_personal: { in: idsTecnicos },
                    },
                    select: {
                        id_personal: true,
                        nombres: true,
                        apellidos: true,
                    },
                })
                : [];

            const tecnicosPorId = new Map(
                tecnicos.map((tecnico) => [tecnico.id_personal, tecnico]),
            );

            const resultado = incidencias.map((incidencia) => {
                const ultimoRegistro = incidencia.historial[0];
                const tecnico = ultimoRegistro
                    ? tecnicosPorId.get(ultimoRegistro.id_tecnico)
                    : undefined;

                return {
                    id_incidencia: incidencia.id_incidencia,
                    codigo: incidencia.codigo,
                    titulo: incidencia.titulo,
                    descripcion: incidencia.descripcion,
                    fecha_creacion: incidencia.fecha_creacion,
                    fecha_cierre: incidencia.fecha_cierre,
                    contacto: {
                        nombres: incidencia.contacto.nombres,
                        apellidos: incidencia.contacto.apellidos,
                        telefono: incidencia.contacto.telefono,
                        correo: incidencia.contacto.correo,
                    },
                    categoria: ultimoRegistro?.categoria.nombre ?? "Sin clasificar",
                    prioridad: ultimoRegistro?.prioridad.nombre ?? "Sin prioridad",
                    estado: ultimoRegistro?.estado.nombre ?? "Sin estado",
                    tecnico: tecnico
                        ? `${tecnico.nombres} ${tecnico.apellidos}`
                        : "Sin asignar",
                };
            });

            return NextResponse.json({ incidencias: resultado });
        }

        const [categorias, prioridades, tecnicos] = await Promise.all([
            prisma.categoria.findMany({
                orderBy: { nombre: "asc" },
                select: {
                    id_categoria: true,
                    nombre: true,
                },
            }),
            prisma.prioridad.findMany({
                orderBy: { id_prioridad: "asc" },
                select: {
                    id_prioridad: true,
                    nombre: true,
                },
            }),
            prisma.personal.findMany({
                where: {
                    activo: true,
                    rol: {
                        nombre: "Técnico Responsable",
                    },
                },
                orderBy: [{ apellidos: "asc" }, { nombres: "asc" }],
                select: {
                    id_personal: true,
                    nombres: true,
                    apellidos: true,
                },
            }),
        ]);

        return NextResponse.json({
            categorias,
            prioridades,
            tecnicos,
        });
    } catch (error) {
        console.error("Error al consultar incidencias:", error);

        return NextResponse.json(
            { error: "No se pudieron cargar los datos." },
            { status: 500 },
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const nombres = typeof body.nombres === "string"
            ? body.nombres.trim()
            : "";

        const apellidos = typeof body.apellidos === "string"
            ? body.apellidos.trim()
            : "";

        const telefono = typeof body.telefono === "string"
            ? body.telefono.trim()
            : "";

        const correo = typeof body.correo === "string"
            ? body.correo.trim().toLowerCase()
            : "";

        if (!telefono && !correo) {
            return NextResponse.json(
                { error: "Ingresa al menos un teléfono o correo electrónico del solicitante." },
                { status: 400 },
            );
        }

        const titulo = typeof body.titulo === "string"
            ? body.titulo.trim()
            : "";

        const descripcion = typeof body.descripcion === "string"
            ? body.descripcion.trim()
            : "";

        const id_categoria = Number(body.id_categoria);
        const id_prioridad = Number(body.id_prioridad);
        const id_tecnico = Number(body.id_tecnico);
        const id_personal = Number(body.id_personal);

        if (
            !nombres ||
            !apellidos ||
            !titulo ||
            !descripcion ||
            !Number.isInteger(id_categoria) ||
            id_categoria <= 0 ||
            !Number.isInteger(id_prioridad) ||
            id_prioridad <= 0 ||
            !Number.isInteger(id_tecnico) ||
            id_tecnico <= 0 ||
            !Number.isInteger(id_personal) ||
            id_personal <= 0
        ) {
            return NextResponse.json(
                { error: "Completa los campos obligatorios del formulario." },
                { status: 400 },
            );
        }

        if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            return NextResponse.json(
                { error: "Ingresa un correo válido." },
                { status: 400 },
            );
        }

        const usuario = await prisma.personal.findUnique({
            where: { id_personal },
            include: { rol: true },
        });

        if (
            !usuario ||
            !usuario.activo ||
            usuario.rol.nombre !== "Soporte Técnico"
        ) {
            return NextResponse.json(
                { error: "No tienes permiso para registrar incidencias." },
                { status: 403 },
            );
        }

        const resultado = await prisma.$transaction(async (tx) => {
            const [categoria, prioridad, tecnico, estado] = await Promise.all([
                tx.categoria.findUnique({
                    where: { id_categoria },
                }),
                tx.prioridad.findUnique({
                    where: { id_prioridad },
                }),
                tx.personal.findUnique({
                    where: { id_personal: id_tecnico },
                    include: { rol: true },
                }),
                tx.estado.findUnique({
                    where: { nombre: "Asignada" },
                }),
            ]);

            if (!categoria || !prioridad) {
                throw new Error("DATOS_CLASIFICACION_INVALIDOS");
            }

            if (
                !tecnico ||
                !tecnico.activo ||
                tecnico.rol.nombre !== "Técnico Responsable"
            ) {
                throw new Error("TECNICO_INVALIDO");
            }

            if (!estado) {
                throw new Error("ESTADO_ASIGNADA_NO_EXISTE");
            }

            const contacto = await tx.contacto.create({
                data: {
                    nombres,
                    apellidos,
                    telefono: telefono || null,
                    correo: correo || null,
                },
            });

            const cantidad = await tx.incidencia.count();
            const codigo = `INC-${String(cantidad + 1).padStart(4, "0")}`;

            const incidencia = await tx.incidencia.create({
                data: {
                    codigo,
                    titulo,
                    descripcion,
                    id_contacto: contacto.id_contacto,
                },
            });

            await tx.historial.create({
                data: {
                    id_estado: estado.id_estado,
                    id_prioridad: prioridad.id_prioridad,
                    id_categoria: categoria.id_categoria,
                    id_tecnico: tecnico.id_personal,
                    id_personal: usuario.id_personal,
                    id_incidencia: incidencia.id_incidencia,
                    motivo_registro: "Registro inicial de la incidencia",
                },
            });

            return {
                id_incidencia: incidencia.id_incidencia,
                codigo: incidencia.codigo,
            };
        });

        return NextResponse.json(resultado, { status: 201 });
    } catch (error) {
        console.error("Error al registrar la incidencia:", error);

        if (error instanceof Error) {
            const mensajes: Record<string, string> = {
                DATOS_CLASIFICACION_INVALIDOS:
                    "La categoría o prioridad seleccionada no es válida.",
                TECNICO_INVALIDO:
                    "El técnico seleccionado no está disponible.",
                ESTADO_ASIGNADA_NO_EXISTE:
                    'No existe el estado inicial "Asignada" en la base de datos.',
            };

            const mensaje = mensajes[error.message];

            if (mensaje) {
                return NextResponse.json({ error: mensaje }, { status: 400 });
            }
        }

        return NextResponse.json(
            { error: "Ocurrió un error al registrar la incidencia." },
            { status: 500 },
        );
    }
}
