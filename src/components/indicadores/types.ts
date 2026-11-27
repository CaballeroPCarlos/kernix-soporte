export type Indicador = {
    nombre: string;
    cantidad: number;
};

export type PuntoTemporal = {
    fecha: string;
    etiqueta: string;
    total: number;
    asignadas: number;
    enProceso: number;
    resueltas: number;
    cerradas: number;
};

export type OpcionesIndicadores = {
    estados: string[];
    categorias: string[];
    prioridades: string[];
    tecnicos: {
        id: number;
        nombre: string;
    }[];
};

export type DatosAnalisis = {
    resumen: {
        total: number;
        asignadas: number;
        enProceso: number;
        resueltas: number;
        cerradas: number;
    };
    temporal: PuntoTemporal[];
    porEstado: Indicador[];
    porCategoria: Indicador[];
    porPrioridad: Indicador[];
    porTecnico: Indicador[];
    opciones: OpcionesIndicadores;
};