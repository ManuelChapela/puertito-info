/* Traducción de los códigos y grados que devuelve Open-Meteo a lo que se lee
   en pantalla. Cada estado lleva el nombre del icono que le corresponde en
   Icono.astro. */

export interface Estado {
	texto: string;
	icono: string;
}

/* Códigos WMO. Open-Meteo distingue intensidades que en una pantalla de bar no
   aportan (llovizna helada, lluvia helada), así que varias caen en el mismo
   estado. */
const ESTADOS: Record<number, Estado> = {
	0: { texto: 'Despejado', icono: 'sol' },
	1: { texto: 'Poco nuboso', icono: 'sol-nubes' },
	2: { texto: 'Nubes y claros', icono: 'sol-nubes' },
	3: { texto: 'Nuboso', icono: 'nube' },
	45: { texto: 'Niebla', icono: 'niebla' },
	48: { texto: 'Niebla helada', icono: 'niebla' },
	51: { texto: 'Llovizna débil', icono: 'llovizna' },
	53: { texto: 'Llovizna', icono: 'llovizna' },
	55: { texto: 'Llovizna intensa', icono: 'lluvia' },
	56: { texto: 'Llovizna helada', icono: 'llovizna' },
	57: { texto: 'Llovizna helada', icono: 'lluvia' },
	61: { texto: 'Lluvia débil', icono: 'lluvia' },
	63: { texto: 'Lluvia', icono: 'lluvia' },
	65: { texto: 'Lluvia fuerte', icono: 'lluvia-fuerte' },
	66: { texto: 'Lluvia helada', icono: 'lluvia' },
	67: { texto: 'Lluvia helada fuerte', icono: 'lluvia-fuerte' },
	71: { texto: 'Nieve débil', icono: 'nieve' },
	73: { texto: 'Nieve', icono: 'nieve' },
	75: { texto: 'Nieve fuerte', icono: 'nieve' },
	77: { texto: 'Granizo fino', icono: 'nieve' },
	80: { texto: 'Chubascos', icono: 'chubascos' },
	81: { texto: 'Chubascos', icono: 'chubascos' },
	82: { texto: 'Chubascos fuertes', icono: 'lluvia-fuerte' },
	85: { texto: 'Chubascos de nieve', icono: 'nieve' },
	86: { texto: 'Chubascos de nieve', icono: 'nieve' },
	95: { texto: 'Tormenta', icono: 'tormenta' },
	96: { texto: 'Tormenta con granizo', icono: 'tormenta' },
	99: { texto: 'Tormenta con granizo', icono: 'tormenta' },
};

export function estadoDelCielo(codigo: number | null | undefined, esDia = true): Estado {
	const estado = ESTADOS[codigo ?? -1] ?? { texto: 'Sin datos', icono: 'nube' };
	// De noche no hay sol que dibujar.
	if (!esDia && estado.icono === 'sol') return { ...estado, icono: 'luna-cielo' };
	if (!esDia && estado.icono === 'sol-nubes') return { ...estado, icono: 'luna-nubes' };
	return estado;
}

const RUMBOS = [
	'N',
	'NNE',
	'NE',
	'ENE',
	'E',
	'ESE',
	'SE',
	'SSE',
	'S',
	'SSO',
	'SO',
	'OSO',
	'O',
	'ONO',
	'NO',
	'NNO',
];

/** Grados de procedencia -> rumbo de 16 puntas ("NO"). */
export function rumbo(grados: number | null | undefined): string {
	if (grados === null || grados === undefined) return '—';
	const indice = Math.round((((grados % 360) + 360) % 360) / 22.5) % 16;
	return RUMBOS[indice];
}

/* Escala Beaufort en km/h, para poner nombre a la fuerza del viento. */
const BEAUFORT: [number, string][] = [
	[1, 'Calma'],
	[6, 'Ventolina'],
	[12, 'Brisa muy débil'],
	[20, 'Brisa débil'],
	[29, 'Brisa moderada'],
	[39, 'Brisa fresca'],
	[50, 'Brisa fuerte'],
	[62, 'Viento fuerte'],
	[75, 'Viento duro'],
	[89, 'Muy duro'],
	[103, 'Tempestad'],
	[118, 'Borrasca'],
];

export function fuerzaDelViento(kmh: number | null | undefined): string {
	if (kmh === null || kmh === undefined) return '—';
	const tramo = BEAUFORT.find(([limite]) => kmh < limite);
	return tramo ? tramo[1] : 'Huracán';
}
