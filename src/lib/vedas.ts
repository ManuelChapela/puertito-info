/* Vedas y biotoxinas. Es el único bloque de la pantalla que no sale de ninguna
   API: los cierres por toxina se publican por polígono y por especie, cambian
   sin avisar y no hay un servicio abierto del que fiarse, así que se escriben
   aquí a mano.

   Para actualizar la tele se cambia SOLO este archivo y se sube; la pantalla lo
   coge en la siguiente recarga (cada diez minutos). No hace falta tocar nada
   más.

   Reglas para que siga cabiendo y leyéndose de lejos:
     · el titular, dos o tres palabras
     · el detalle, una línea corta (aquí es donde va la fecha del parte)
     · cinco avisos como máximo, y las notas cortas: "Sin toxinas", "Hasta 1 sep"

   El parte de biotoxinas de la Consellería do Mar (Intecmar) es el que manda
   sobre los cierres de la ría; las vedas por especie van en el plan de
   explotación de la cofradía. */

/** Verde, rojo y ámbar en la pantalla, por ese orden. */
export type EstadoVeda = 'abierta' | 'cerrada' | 'aviso';

export interface Aviso {
	/** Especie o zona: lo que va a la izquierda de la línea. */
	titulo: string;
	estado: EstadoVeda;
	/** Lo que va a la derecha, en corto. */
	nota: string;
}

export interface Vedas {
	/** El dato grande del bloque. */
	titular: string;
	/** Debajo del titular, en letra pequeña. */
	detalle: string;
	avisos: Aviso[];
}

/* OJO: lo de abajo es un ejemplo, puesto para ver el bloque colocado. Hay que
   sustituirlo por lo que diga el parte del día. */
export const VEDAS: Vedas = {
	titular: 'Zona abierta',
	detalle: 'Ría de Vigo · parte del 10 de noviembre',
	avisos: [
		{ titulo: 'Mejillón', estado: 'abierta', nota: 'Sin toxinas' },
		{ titulo: 'Berberecho', estado: 'abierta', nota: 'Sin toxinas' },
		{ titulo: 'Almeja babosa', estado: 'abierta', nota: 'Abierta' },
		{ titulo: 'Vieira', estado: 'cerrada', nota: 'Parada por desove' },
	],
};
