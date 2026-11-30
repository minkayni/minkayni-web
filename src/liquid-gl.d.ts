/* liquidGL no publica tipos. Frontera externa: se usa solo desde
   src/scripts/nav-liquid.ts, que comprueba lo que devuelve. */
declare module "liquid-gl" {
    const liquidGL: (options: Record<string, unknown>) => unknown;
    export default liquidGL;
}
