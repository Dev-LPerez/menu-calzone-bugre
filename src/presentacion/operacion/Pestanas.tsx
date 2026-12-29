export function Pestanas<T extends string>({
  opciones,
  elegida,
  alElegir,
}: {
  opciones: Record<T, string>
  elegida: T
  alElegir: (v: T) => void
}) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {(Object.keys(opciones) as T[]).map((clave) => (
        <button
          key={clave}
          type="button"
          aria-pressed={clave === elegida}
          onClick={() => alElegir(clave)}
          className="min-h-11 rounded-full border border-[#b99b74] px-4 font-bold hover:bg-trigo-claro aria-pressed:border-trigo aria-pressed:bg-trigo"
        >
          {opciones[clave]}
        </button>
      ))}
    </div>
  )
}
