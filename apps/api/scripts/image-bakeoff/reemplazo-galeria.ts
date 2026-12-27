// La galería a ciegas del reemplazo de gpt-image-2 (reemplazo.ts). Una pantalla
// por caso, en tres modos:
// - "elegir": la mejor de cada caso, y cuáles no se publicarían. Es la prueba
//   que decide por fallas graves.
// - "notas": cada imagen del 1 al 5. Son pocas imágenes: el promedio orienta,
//   no mide diferencias finas.
// - "estilos": igual, y además si el estilo del caso entra al catálogo.

export type ModoDeGaleria = "elegir" | "notas" | "estilos";

export interface ImagenDeGaleria {
  model: string;
  /** Es de un candidato de esta ronda; las demás son de octubre o diciembre. */
  nueva: boolean;
  archivo: string | null;
  falla: string | null;
  medidas: string | null;
  /** Las medidas después de recortar a 4:5, si hizo falta. */
  recorte: string | null;
  segundos: number | null;
  costUsd: number | null;
  generadaEl: string | null;
  notas: string | null;
  salvedad: string | null;
}

export interface CasoDeGaleria {
  id: string;
  titulo: string;
  descripcion: string;
  mirar: string;
  base: { archivo: string; etiqueta: string } | null;
  imagenes: ImagenDeGaleria[];
}

const NOMBRES: Record<string, string> = {
  "openai:gpt-image-2": "GPT Image 2 (el de hoy)",
  "google:gemini-3.1-flash-image": "Nano Banana 2 (el respaldo de hoy)",
  "openai:gpt-image-2.6-sunburst": "GPT Image 2.6 Sunburst",
  "openai:gpt-image-2.6-flare": "GPT Image 2.6 Flare",
  "google:gemini-nano-banana-3": "Nano Banana 3",
};

// Página local, fuera del producto: estilos en línea, sin tokens ni build.
const ESTILOS = `
*{box-sizing:border-box}
body{font:15px/1.5 system-ui,sans-serif;margin:0;background:#f6f3f7;color:#2b1f30}
main{max-width:1500px;margin:0 auto;padding:20px 24px 110px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}
p{margin:0 0 6px}.gris{color:#66596c}
.base{display:flex;gap:14px;align-items:center;margin:14px 0 4px}.base img{width:190px;border-radius:8px;cursor:zoom-in}
.fila{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:16px;margin-top:16px}
.celda{background:#fff;border-radius:12px;padding:10px;border:3px solid transparent}
.celda.mejor{border-color:#3d2347}.celda.no{border-color:#c0392b}
.celda img{width:100%;display:block;border-radius:8px;cursor:zoom-in}
.fila.dos{max-width:1020px}.nota button{min-width:44px}.entra{margin:18px 0 0;padding:14px 16px;background:#fff;border-radius:12px;max-width:1020px}
.falla{aspect-ratio:4/5;display:grid;place-items:center;background:#eee6f0;border-radius:8px;color:#66596c;padding:16px;text-align:center}
.acciones{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
button{font:inherit;padding:8px 14px;border-radius:9px;border:1px solid #a99bb0;background:#fff;color:inherit;cursor:pointer}
button:focus-visible{outline:3px solid #b48cc4;outline-offset:2px}
button[aria-pressed=true]{background:#3d2347;color:#fff;border-color:#3d2347}
button.no[aria-pressed=true]{background:#c0392b;border-color:#c0392b}
.motivos{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}.motivos button{padding:4px 10px;font-size:13px}
input{font:inherit;width:100%;padding:7px 10px;border-radius:8px;border:1px solid #cfc4d4;margin-top:8px}
footer{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #ddd2e2;padding:12px 24px;display:flex;gap:12px;align-items:center;justify-content:center}
footer .principal{background:#3d2347;color:#fff;border-color:#3d2347}
table{border-collapse:collapse;width:100%;background:#fff;border-radius:10px;overflow:hidden}
td,th{padding:9px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #eee6f0}
td img{width:120px;border-radius:6px;cursor:zoom-in}
.tabla{overflow-x:auto}
dialog{border:0;padding:0;background:transparent}dialog img{max-width:94vw;max-height:94vh;border-radius:8px}
dialog::backdrop{background:rgba(20,10,25,.8)}
`;

/** Corre en el navegador. Los nombres de los modelos viajan en base64 para no leerlos sin querer. */
const PROGRAMA = `
const D=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(document.getElementById("datos").textContent),c=>c.charCodeAt(0))));
const MOTIVOS=["Marca de tercero","Texto mal escrito","Cuerpo deforme","Marco o corte","No es lo que se pidió"];
const LLAVE="reemplazo-gpt-image-2:"+D.huella;
let E={};try{E=JSON.parse(localStorage.getItem(LLAVE)||"{}")}catch{}
let i=0;
const app=document.getElementById("app"),pie=document.getElementById("pie"),zoom=document.getElementById("zoom");
const letra=j=>String.fromCharCode(65+j);
const nombre=m=>D.nombres[m]||m;
const guardar=()=>{try{localStorage.setItem(LLAVE,JSON.stringify(E))}catch{}};
const NOTAS=D.modo!=="elegir",ENTRA=D.modo==="estilos";
const de=c=>E[c.id]??={mejor:null,no:{},notas:{},entra:null};
function el(tag,props,...hijos){const n=document.createElement(tag);Object.assign(n,props||{});n.append(...hijos.filter(h=>h!=null));return n}
function boton(texto,puesto,alClic,clase){const b=el("button",{type:"button",textContent:texto,onclick:alClic,className:clase||""});b.setAttribute("aria-pressed",String(puesto));return b}
const foto=(src,alt)=>el("img",{src,alt,onclick:()=>{zoom.firstElementChild.src=src;zoom.showModal()}});
function caso(c,n){
  const r=de(c);
  const fila=el("div",{className:"fila"+(NOTAS?" dos":"")});
  c.imagenes.forEach((x,j)=>{
    const no=r.no[j];
    const celda=el("article",{className:"celda"+(r.mejor===j?" mejor":"")+(no?" no":"")},
      el("p",{},el("strong",{textContent:letra(j)})),
      x.archivo?foto(x.archivo,"Imagen "+letra(j)):el("div",{className:"falla",textContent:D.pagada?"No generó imagen":"Todavía no se genera"}));
    if(x.archivo&&NOTAS){
      const v=r.notas[j]??={valor:null,nota:""};
      const botones=el("div",{className:"acciones nota"},...[1,2,3,4,5].map(k=>{const b=boton(String(k),v.valor===k,()=>{v.valor=v.valor===k?null:k;guardar();pinta()});b.setAttribute("aria-label",k+" de 5 para la "+letra(j));return b}));
      const nota=el("input",{placeholder:"Qué te gustó o qué falló (opcional)",value:v.nota,oninput:e=>{v.nota=e.target.value;guardar()}});
      nota.setAttribute("aria-label","Comentario sobre la "+letra(j));
      celda.append(botones,nota);
    }else if(x.archivo){
      celda.append(el("div",{className:"acciones"},
        boton("La mejor",r.mejor===j,()=>{r.mejor=r.mejor===j?null:j;guardar();pinta()}),
        boton("No la publicaría",!!no,()=>{if(no)delete r.no[j];else r.no[j]={motivos:[],nota:""};guardar();pinta()},"no")));
      if(no){
        celda.append(el("div",{className:"motivos"},...MOTIVOS.map(m=>boton(m,no.motivos.includes(m),()=>{no.motivos=no.motivos.includes(m)?no.motivos.filter(x=>x!==m):[...no.motivos,m];guardar();pinta()},"no"))));
        const nota=el("input",{placeholder:"Otra razón (opcional)",value:no.nota,oninput:e=>{no.nota=e.target.value;guardar()}});
        nota.setAttribute("aria-label","Otra razón para no publicar la "+letra(j));
        celda.append(nota);
      }
    }
    fila.append(celda);
  });
  app.replaceChildren(
    el("p",{className:"gris",textContent:"Caso "+(n+1)+" de "+D.casos.length}),
    el("h1",{textContent:c.titulo}),
    el("p",{textContent:"Se pidió: "+c.descripcion}),
    el("p",{className:"gris",textContent:"Qué mirar: "+c.mirar}),
    ...(c.base?[el("div",{className:"base"},foto(c.base.archivo,c.base.etiqueta),el("p",{textContent:c.base.etiqueta}))]:[]),
    fila,
    ...(ENTRA?[el("div",{className:"entra"},el("strong",{textContent:"¿"+c.titulo+" entra a los estilos de Presencia?"}),
      el("div",{className:"acciones"},boton("Sí, entra",r.entra===true,()=>{r.entra=r.entra===true?null:true;guardar();pinta()}),boton("No",r.entra===false,()=>{r.entra=r.entra===false?null:false;guardar();pinta()},"no")))]:[]));
}
const plata=n=>n==null?"—":"$"+n.toFixed(3);
function resumen(){
  const t={};
  D.casos.forEach(c=>c.imagenes.forEach((x,j)=>{const r=de(c),m=t[x.model]??={mejor:0,no:0,fallas:0,s:[],usd:[],notas:[]};const v=r.notas?.[j]?.valor;if(v)m.notas.push(v);
    if(r.mejor===j)m.mejor++;if(r.no[j])m.no++;if(!x.archivo)m.fallas++;if(x.segundos!=null)m.s.push(x.segundos);if(x.costUsd!=null)m.usd.push(x.costUsd)}));
  return t;
}
function tabla(cabeza,filas){return el("div",{className:"tabla"},el("table",{},el("thead",{},el("tr",{},...cabeza.map(h=>el("th",{textContent:h})))),el("tbody",{},...filas.map(f=>el("tr",{},...f.map(v=>el("td",{},v instanceof Node?v:String(v))))))))}
const rango=a=>a.length?Math.round(Math.min(...a))+"–"+Math.round(Math.max(...a))+" s":"—";
const media=a=>a.length?plata(a.reduce((p,q)=>p+q,0)/a.length):"—";
function final(){
  const t=resumen();
  const bloques=D.casos.flatMap(c=>{const r=de(c);return[
    el("h2",{textContent:c.titulo+(ENTRA?r.entra===true?" · entra":r.entra===false?" · no entra":" · sin decidir":"")}),
    tabla(["","Generador","Tu respuesta","Medidas","Tiempo","Costo","Notas"],c.imagenes.map((x,j)=>{
      const no=r.no[j];
      const v=r.notas?.[j];
      const resp=NOTAS?[v?.valor?v.valor+" de 5":"Sin nota",v?.nota].filter(Boolean).join(". "):[r.mejor===j?"La mejor":"",no?"No la publicarías"+([...no.motivos,no.nota].filter(Boolean).length?": "+[...no.motivos,no.nota].filter(Boolean).join(", "):""):""].filter(Boolean).join(". ")||"—";
      const notas=[x.nueva?"Nueva.":"Del "+x.generadaEl.slice(0,10)+". Tu nota de entonces: "+x.notas,x.salvedad].filter(Boolean).join(" ");
      return[x.archivo?foto(x.archivo,nombre(x.model)):x.falla,letra(j)+" · "+nombre(x.model),resp,x.medidas?x.medidas+(x.recorte?" → "+x.recorte:""):"—",x.segundos==null?"—":x.segundos.toFixed(1)+" s",plata(x.costUsd),notas];
    }))]});
  const estado=el("span",{className:"gris"});estado.setAttribute("role","status");
  app.replaceChildren(el("h1",{textContent:"Quién es quién"}),
    el("p",{textContent:NOTAS?"Son pocas imágenes: el promedio orienta, no mide diferencias finas.":"Una imagen por caso sirve para detectar fallas graves, no diferencias finas."}),
    el("div",{className:"acciones"},el("button",{type:"button",textContent:"Copiar resultados",onclick:async()=>{
      const out=JSON.stringify(D.casos.map(c=>{const r=de(c);if(NOTAS)return{caso:c.id,...(ENTRA?{entra:r.entra}:{}),notas:c.imagenes.map((x,j)=>({model:x.model,nota:r.notas[j]?.valor??null,comentario:r.notas[j]?.nota||undefined}))};return{caso:c.id,mejor:r.mejor==null?null:c.imagenes[r.mejor].model,no:Object.entries(r.no).map(([j,v])=>({model:c.imagenes[j].model,...v}))}}),null,1);
      try{await navigator.clipboard.writeText(out);estado.textContent="Copiado. Pégalo en el chat."}
      catch{app.append(el("textarea",{value:out,rows:14,style:"width:100%"}));estado.textContent="No se pudo copiar solo: está al final de la página."}
    }}),estado),
    el("h2",{textContent:"Resumen"}),
    NOTAS?tabla(["Generador","Promedio","Notas","Sin imagen","Tiempo","Costo medio"],Object.entries(t).map(([m,v])=>[nombre(m),v.notas.length?(v.notas.reduce((p,q)=>p+q,0)/v.notas.length).toFixed(1):"—",v.notas.join(", ")||"—",v.fallas,rango(v.s),media(v.usd)]))
      :tabla(["Generador","La mejor","No la publicarías","Sin imagen","Tiempo","Costo medio"],Object.entries(t).map(([m,v])=>[nombre(m),v.mejor,v.no,v.fallas,rango(v.s),media(v.usd)])),
    ...bloques);
}
function pinta(){
  const fin=i>=D.casos.length;
  if(fin)final();else caso(D.casos[i],i);
  const ir=n=>()=>{i=n;pinta();scrollTo(0,0)};
  pie.replaceChildren(
    el("button",{type:"button",textContent:"Atrás",disabled:i===0,onclick:ir(i-1)}),
    ...(fin?[]:[el("button",{type:"button",className:"principal",textContent:i===D.casos.length-1?"Ver quién es quién":"Siguiente",onclick:ir(i+1)})]));
}
zoom.onclick=()=>zoom.close();
pinta();
`;

export function galeria(casos: CasoDeGaleria[], modo: ModoDeGaleria): string {
  const pagada = casos.every((c) =>
    c.imagenes.every((x) => x.archivo ?? x.falla !== "todavía no se genera"),
  );
  const datos = {
    casos,
    nombres: NOMBRES,
    modo,
    pagada,
    // Las respuestas se guardan por posición: si cambian las imágenes, las de
    // la galería anterior ya no aplican.
    huella: casos
      .flatMap((c) => c.imagenes.map((x) => `${x.model}@${x.generadaEl ?? ""}`))
      .join("|"),
  };
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reemplazo de GPT Image 2</title><style>${ESTILOS}</style></head><body>
<main id="app"></main><footer id="pie"></footer>
<dialog id="zoom"><img alt="Imagen ampliada"></dialog>
<script id="datos" type="text/plain">${Buffer.from(JSON.stringify(datos)).toString("base64")}</script>
<script>${PROGRAMA}</script></body></html>
`;
}
