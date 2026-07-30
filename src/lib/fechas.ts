/* Open-Meteo devuelve las horas ya convertidas al huso de Arcade, pero sin
   marca de zona ("2026-07-29T07:24"). Pasarlas por `new Date(iso)` las movería
   al huso del servidor (UTC en Vercel) y la pantalla mostraría dos horas de
   menos en verano. Así que aquí no se convierte nada: se leen los componentes
   del texto y se guardan con Date.UTC, que es aritmética pura sobre el
   calendario. El número resultante no es un instante real, es "la hora que
   marca el reloj de Arcade", y solo se lee de vuelta con los getters UTC. */

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre',
];

/** Convierte "2026-07-29T07:24" (o solo "2026-07-29") en hora de reloj. */
export function desdeIso(iso: string): number {
	const [fecha, hora = '00:00'] = iso.split('T');
	const [anho, mes, dia] = fecha.split('-').map(Number);
	const [horas, minutos] = hora.split(':').map(Number);
	return Date.UTC(anho, mes - 1, dia, horas, minutos);
}

export function aHora(reloj: number): string {
	const f = new Date(reloj);
	const h = String(f.getUTCHours()).padStart(2, '0');
	const m = String(f.getUTCMinutes()).padStart(2, '0');
	return `${h}:${m}`;
}

/** "Mié" — para la tira de los próximos días. */
export function aDiaCorto(reloj: number): string {
	return DIAS_CORTOS[new Date(reloj).getUTCDay()];
}

/** "miércoles, 29 de julio" — para la cabecera. */
export function aFechaLarga(reloj: number): string {
	const f = new Date(reloj);
	return `${DIAS[f.getUTCDay()]}, ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}`;
}

/** "12 ago" — para las lunas, que sí son instantes reales. */
export function aFechaCorta(instante: Date, zona = 'Europe/Madrid'): string {
	const partes = new Intl.DateTimeFormat('es-ES', {
		timeZone: zona,
		day: 'numeric',
		month: 'short',
	}).formatToParts(instante);
	const dia = partes.find((p) => p.type === 'day')?.value ?? '';
	// Intl añade punto en algunos meses ("sept."); en la pantalla estorba.
	const mes = (partes.find((p) => p.type === 'month')?.value ?? '').replace('.', '');
	return `${dia} ${mes}`;
}

export function aHoraReal(instante: Date, zona = 'Europe/Madrid'): string {
	return new Intl.DateTimeFormat('es-ES', {
		timeZone: zona,
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(instante);
}

/** Días entre hoy y una fecha futura, para el "en 11 días" de las lunas. */
export function diasHasta(instante: Date, ahora: Date): number {
	return Math.round((instante.getTime() - ahora.getTime()) / 86_400_000);
}
