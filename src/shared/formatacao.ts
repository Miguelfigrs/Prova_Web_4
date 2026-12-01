const formatadorData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** `2026-12-01` → `01/12/2026` (fuso America/Sao_Paulo). */
export function formatarData(data: string): string {
  const instante = Date.parse(`${data}T12:00:00-03:00`);
  return Number.isNaN(instante) ? data : formatadorData.format(instante);
}

const formatadorDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

/** ISO → `01/12/2026, 09:00` no fuso de São Paulo. */
export function formatarDataHora(iso: string): string {
  const instante = Date.parse(iso);
  return Number.isNaN(instante) ? iso : formatadorDataHora.format(instante);
}

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Centavos → `R$ 10,00`. */
export function formatarCentavos(centavos: number): string {
  return formatadorMoeda.format(centavos / 100).replace(/ /g, " ");
}
