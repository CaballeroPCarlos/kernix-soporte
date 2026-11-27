import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
    try {
        const body = await request.json()

        const correo =
            typeof body.correo === "string"
                ? body.correo.trim().toLowerCase()
                : ""

        const password =
            typeof body.correo === "string"
                ? body.password
                : ""
        if (!correo || !password) {
            return NextResponse.json(
                { error: "Ingresa tu correo y contraseña." },
                { status: 400 }
            )
        }

        const personal = await prisma.personal.findUnique({
            where: { correo },
            include: { rol: true },
        })

        if (
            !personal ||
            !personal.activo ||
            personal.password !== password
        ) {
            return NextResponse.json(
                { error: "Correo o contraseña incorrectos." },
                { status: 401 },
            )
        }

        const rolesPermitidos = [
            "Soporte Técnico",
            "Técnico Responsable",
        ]

        if (!rolesPermitidos.includes(personal.rol.nombre)) {
            return NextResponse.json(
                { error: "El usuario no tiene un rol válido." },
                { status: 403 },
            )
        }

        return NextResponse.json({
            usuario: {
                id_personal: personal.id_personal,
                nombres: personal.nombres,
                apellidos: personal.apellidos,
                correo: personal.correo,
                rol: personal.rol.nombre,
            },
        })
    } catch (error) {
        console.error("Error al iniciar sesión:", error)

        return NextResponse.json(
            { error: "Ocurrió un error al iniciar sesión." },
            { status: 500 }
        )
    }
}