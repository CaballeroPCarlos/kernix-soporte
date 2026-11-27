
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const idPersonal = Number(
      request.nextUrl.searchParams.get("id_personal"),
    );

    if (!Number.isInteger(idPersonal) || idPersonal <= 0) {
      return NextResponse.json(
        { error: "El identificador del técnico no es válido." },
        { status: 400 },
      );
    }

    const tecnico = await prisma.personal.findUnique({
      where: { id_personal: idPersonal },
      include: { rol: true },
    });

    if (
      !tecnico ||
      !tecnico.activo ||
      tecnico.rol.nombre !== "Técnico Responsable"
    ) {
      return NextResponse.json(
        { error: "No tienes permiso para consultar estas incidencias." },
        { status: 403 },
      );
    }

    const incidencias = await prisma.incidencia.findMany({
      orderBy: { fecha_creacion: "desc" },
      include: {
        contacto: true,
        historial: {
          orderBy: { fecha_registro: "desc" },
          take: 1,
          include: {
            categoria: true,
            prioridad: true,
            estado: true,
          },
        },
      },
    });

    const asignadas = incidencias
      .filter(
        (incidencia) =>
          incidencia.historial[0]?.id_tecnico === idPersonal,
      )
      .map((incidencia) => {
        const ultimoRegistro = incidencia.historial[0];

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
          categoria: ultimoRegistro?.categoria.nombre ?? "Sin categoría",
          prioridad: ultimoRegistro?.prioridad.nombre ?? "Sin prioridad",
          estado: ultimoRegistro?.estado.nombre ?? "Sin estado",
          diagnostico: ultimoRegistro?.diagnostico ?? "",
          solucion: ultimoRegistro?.solucion ?? "",
        };
      });

    return NextResponse.json({ incidencias: asignadas });
  } catch (error) {
    console.error("Error al consultar incidencias del técnico:", error);

    return NextResponse.json(
      { error: "No se pudieron cargar las incidencias." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    const idPersonal = Number(body.id_personal);
    const idIncidencia = Number(body.id_incidencia);
    const accion = String(body.accion ?? "").trim();
    const diagnostico = String(body.diagnostico ?? "").trim();
    const solucion = String(body.solucion ?? "").trim();
    const motivoRegistro = String(body.motivo_registro ?? "").trim();
    const estadoFinal = String(body.estado_final ?? "").trim();

    if (
      !Number.isInteger(idPersonal) ||
      idPersonal <= 0 ||
      !Number.isInteger(idIncidencia) ||
      idIncidencia <= 0
    ) {
      return NextResponse.json(
        { error: "Los identificadores enviados no son válidos." },
        { status: 400 },
      );
    }

    if (!["iniciar", "actualizar", "terminar"].includes(accion)) {
      return NextResponse.json(
        { error: "La acción solicitada no es válida." },
        { status: 400 },
      );
    }

    if (!motivoRegistro) {
      return NextResponse.json(
        { error: "Debes indicar la razón de la actualización." },
        { status: 400 },
      );
    }

    if (accion === "actualizar" && !diagnostico) {
      return NextResponse.json(
        {
          error:
            "Debes completar el diagnóstico para registrar una actualización.",
        },
        { status: 400 },
      );
    }

    if (accion === "terminar" && !solucion) {
      return NextResponse.json(
        {
          error:
            "Debes registrar la solución antes de finalizar la incidencia.",
        },
        { status: 400 },
      );
    }

    if (
      accion === "terminar" &&
      !["Resuelta", "Cerrada"].includes(estadoFinal)
    ) {
      return NextResponse.json(
        {
          error:
            "Debes seleccionar un estado final válido: Terminado o Cerrado.",
        },
        { status: 400 },
      );
    }

    const tecnico = await prisma.personal.findUnique({
      where: { id_personal: idPersonal },
      include: { rol: true },
    });

    if (
      !tecnico ||
      !tecnico.activo ||
      tecnico.rol.nombre !== "Técnico Responsable"
    ) {
      return NextResponse.json(
        { error: "No tienes permiso para actualizar incidencias." },
        { status: 403 },
      );
    }

    const incidencia = await prisma.incidencia.findUnique({
      where: { id_incidencia: idIncidencia },
      include: {
        historial: {
          orderBy: { fecha_registro: "desc" },
          take: 1,
        },
      },
    });

    if (!incidencia || incidencia.historial.length === 0) {
      return NextResponse.json(
        { error: "No se encontró la incidencia o su historial." },
        { status: 404 },
      );
    }

    const ultimoRegistro = incidencia.historial[0];

    if (ultimoRegistro.id_tecnico !== idPersonal) {
      return NextResponse.json(
        { error: "La incidencia no está asignada a tu usuario." },
        { status: 403 },
      );
    }

    const estadoActual = await prisma.estado.findUnique({
      where: { id_estado: ultimoRegistro.id_estado },
    });

    if (!estadoActual) {
      return NextResponse.json(
        { error: "No se encontró el estado actual de la incidencia." },
        { status: 400 },
      );
    }

    let nuevoEstado: string;

    if (accion === "iniciar") {
      if (estadoActual.nombre !== "Asignada") {
        return NextResponse.json(
          {
            error:
              "Solo puedes iniciar una incidencia que esté asignada.",
          },
          { status: 400 },
        );
      }

      nuevoEstado = "En proceso";
    } else if (accion === "actualizar") {
      if (estadoActual.nombre !== "En proceso") {
        return NextResponse.json(
          {
            error:
              "Solo puedes registrar actualizaciones cuando la incidencia está en proceso.",
          },
          { status: 400 },
        );
      }

      nuevoEstado = "En proceso";
    } else {
      if (estadoActual.nombre !== "En proceso") {
        return NextResponse.json(
          {
            error:
              "Solo puedes finalizar una incidencia que esté en proceso.",
          },
          { status: 400 },
        );
      }

      nuevoEstado = estadoFinal;
    }

    const estado = await prisma.estado.findUnique({
      where: { nombre: nuevoEstado },
    });

    if (!estado) {
      return NextResponse.json(
        { error: `No se encontró el estado "${nuevoEstado}".` },
        { status: 400 },
      );
    }

    // Conserva los datos anteriores que no cambian en esta operación.
    // La solución solo se modifica al finalizar la incidencia.
    const nuevoDiagnostico =
      accion === "actualizar"
        ? diagnostico
        : ultimoRegistro.diagnostico;

    const nuevaSolucion =
      accion === "terminar"
        ? solucion
        : ultimoRegistro.solucion;

    const fechaCierre =
      accion === "terminar" ? new Date() : null;

    await prisma.$transaction([
      prisma.historial.create({
        data: {
          id_estado: estado.id_estado,
          id_prioridad: ultimoRegistro.id_prioridad,
          id_categoria: ultimoRegistro.id_categoria,
          id_tecnico: idPersonal,
          id_personal: idPersonal,
          id_incidencia: idIncidencia,
          diagnostico: nuevoDiagnostico,
          solucion: nuevaSolucion,
          motivo_registro: motivoRegistro,
        },
      }),
      prisma.incidencia.update({
        where: { id_incidencia: idIncidencia },
        data: { fecha_cierre: fechaCierre },
      }),
    ]);

    const nombreEstadoFinal =
      nuevoEstado === "Resuelta" ? "Terminado" : "Cerrado";

    return NextResponse.json({
      mensaje:
        accion === "terminar"
          ? `La incidencia se marcó como "${nombreEstadoFinal}" correctamente.`
          : accion === "iniciar"
            ? "La atención de la incidencia ha comenzado."
            : "La actualización se registró correctamente.",
      estado: nuevoEstado,
      estado_visible:
        accion === "terminar" ? nombreEstadoFinal : nuevoEstado,
    });
  } catch (error) {
    console.error("Error al actualizar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la actualización." },
      { status: 500 },
    );
  }
}
