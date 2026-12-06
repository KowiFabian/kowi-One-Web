'use client';
import Link from 'next/link';
import {useState} from 'react';
const goals=[
{title:'Libertad económica',icon:'€',desc:'Ingresos sostenibles y estabilidad',agent:'Finanzas',step:'Identificar ingresos, gastos y oportunidades.',href:'/kowi'},
{title:'Libertad educativa',icon:'✧',desc:'Aprender y desarrollar capacidades',agent:'Tutor',step:'Elegir una habilidad y una ruta de aprendizaje.',href:'/school'},
{title:'Libertad laboral',icon:'↗',desc:'Elegir cómo y dónde trabajar',agent:'Carrera',step:'Definir capacidades y oportunidades profesionales.',href:'/kowi'},
{title:'Libertad creativa',icon:'◇',desc:'Convertir ideas en proyectos',agent:'Proyectos',step:'Validar una idea con una primera acción.',href:'/proyectos'},
{title:'Libertad geográfica',icon:'◎',desc:'Elegir dónde construir tu vida',agent:'Movilidad',step:'Comparar destinos, costes y requisitos.',href:'/kowi'},
{title:'Cooperación humana',icon:'◌',desc:'Compartir capacidades y oportunidades',agent:'Comunidad',step:'Identificar colaboraciones útiles.',href:'/comunidad'},
{title:'Soberanía tecnológica',icon:'✦',desc:'Controlar tus herramientas y datos',agent:'Tecnología',step:'Revisar permisos y herramientas necesarias.',href:'/builders'}
];
export default function HumanFirst(){
const [selected,setSelected]=useState<number[]>([]);
const [dream,setDream]=useState('');
const [planned,setPlanned]=useState(false);
const active=goals.filter((_,i)=>selected.includes(i));
return <section id="mi-futuro" className="mx-auto max-w-[1380px] px-5 py-20 md:px-10">
<p className="kowi-eyebrow">KOWI ONE · HUMAN-FIRST AI</p>
<h2 className="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">¿Qué quieres conseguir en tu vida?</h2>
<p className="mt-4 max-w-2xl text-[#c3d0ca]">La IA que impulsa a la humanidad. Elige las libertades que quieres desarrollar. Tu camino empieza contigo.</p>
<label htmlFor="human-dream" className="mt-8 block font-semibold">Tu sueño, idea u objetivo</label>
<textarea id="human-dream" value={dream} onChange={e=>{setDream(e.target.value);setPlanned(false)}} maxLength={1000} rows={3} className="mt-3 w-full rounded-2xl border border-white/25 bg-white/5 p-4 text-white" placeholder="Quiero construir un futuro en el que pueda..."/>
<div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Libertades humanas">{goals.map((g,i)=><button type="button" key={g.title} aria-pressed={selected.includes(i)} onClick={()=>{setSelected(s=>s.includes(i)?s.filter(n=>n!==i):[...s,i]);setPlanned(false)}} className="cosmos-tile rounded-2xl border p-5 text-left aria-pressed:border-emerald-400 aria-pressed:bg-emerald-900/40"><span className="text-2xl text-emerald-300">{g.icon}</span><h3 className="mt-3 font-semibold">{g.title}</h3><p className="mt-2 text-sm text-[#c3d0ca]">{g.desc}</p></button>)}</div>
<button type="button" disabled={!dream.trim()||!active.length} onClick={()=>setPlanned(true)} className="kowi-gold-btn mt-6 rounded-full px-6 py-3 font-semibold disabled:opacity-40">Construir mi camino</button>
<p className="mt-3 text-xs text-[#c3d0ca]">Exploración local: no se envía ni guarda tu texto. Tú decides qué compartir después.</p>
<div aria-live="polite">{planned&&<div className="cosmos-panel mt-8 rounded-3xl p-6"><p className="kowi-eyebrow">TU MAPA INICIAL · PROPUESTA ORIENTATIVA</p><h3 className="mt-3 break-words text-2xl font-semibold">{dream}</h3><p className="mt-3">Estas áreas pueden colaborar en tu objetivo. Los perfiles son propuestas, no agentes activados.</p><div className="mt-5 grid gap-3 md:grid-cols-2">{active.map(g=><article key={g.title} className="rounded-xl border border-white/15 p-4"><h4 className="font-semibold">{g.agent} · {g.title}</h4><p className="mt-2 text-sm">{g.step}</p><Link className="mt-3 inline-block text-emerald-300 underline" href={g.href}>Explorar herramientas</Link></article>)}</div><p className="mt-5 text-sm">Siguiente paso: priorizar una acción, definir una evidencia y revisar el avance. Ninguna acción externa se ejecuta sin autorización.</p><Link href="/kowi" className="kowi-gold-btn mt-5 inline-block rounded-full px-5 py-3">Continuar con KOWI</Link></div>}</div>
</section>
}
