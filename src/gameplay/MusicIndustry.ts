export type InstrumentCategory = 'guitar' | 'bass' | 'drums' | 'keys' | 'microphone' | 'amplifier' | 'recording' | 'effects';
export interface InstrumentProduct { id:string; category:InstrumentCategory; name:string; brand:string; quality:number; price:number; description:string; }
export interface OwnedInstrument extends InstrumentProduct { condition:number; acquiredDay:number; }
export const INSTRUMENT_CATALOG: InstrumentProduct[] = [
{id:'guitar-entry',category:'guitar',name:'Strato ST-1',brand:'Northline',quality:28,price:180,description:'Guitarra de entrada, versátil para os primeiros ensaios.'},
{id:'guitar-stage',category:'guitar',name:'Offset 62',brand:'Raven',quality:58,price:1850,description:'Boa definição e estabilidade para gravações.'},
{id:'guitar-pro',category:'guitar',name:'Valkyrie Custom',brand:'Aster',quality:88,price:6900,description:'Construção premium, ataque definido e ótima afinação.'},
{id:'bass-entry',category:'bass',name:'Precision B-4',brand:'Northline',quality:30,price:160,description:'Baixo sólido para começar.'},
{id:'bass-stage',category:'bass',name:'Jazz B-5',brand:'Raven',quality:63,price:2250,description:'Graves articulados e boa presença na mix.'},
{id:'bass-pro',category:'bass',name:'Low End Elite',brand:'Aster',quality:90,price:7200,description:'Baixo profissional com resposta consistente.'},
{id:'drums-entry',category:'drums',name:'Kit Garage',brand:'Beatcraft',quality:26,price:220,description:'Kit acústico básico para ensaio.'},
{id:'drums-stage',category:'drums',name:'Studio Maple',brand:'Beatcraft',quality:65,price:3100,description:'Tons equilibrados e boa projeção.'},
{id:'drums-pro',category:'drums',name:'Tour Birch Pro',brand:'Crown',quality:91,price:8900,description:'Kit de alto padrão, resposta precisa e dinâmica ampla.'},
{id:'keys-entry',category:'keys',name:'Keys 49',brand:'Sonora',quality:32,price:200,description:'Controlador compacto para arranjos básicos.'},
{id:'keys-stage',category:'keys',name:'Stage Piano 88',brand:'Sonora',quality:68,price:3450,description:'Teclas expressivas e timbres de palco.'},
{id:'keys-pro',category:'keys',name:'Grand Synth X',brand:'Aster',quality:92,price:9800,description:'Sintetizador profissional com ampla paleta sonora.'},
{id:'mic-entry',category:'microphone',name:'Dynamic 58',brand:'Voxline',quality:34,price:90,description:'Microfone dinâmico resistente para voz e amplificadores.'},
{id:'mic-stage',category:'microphone',name:'Studio Condenser',brand:'Voxline',quality:72,price:1850,description:'Condensador detalhado para captação vocal.'},
{id:'mic-pro',category:'microphone',name:'Ribbon Reference',brand:'Aster',quality:94,price:6400,description:'Captação de referência para sessões profissionais.'},
{id:'amp-entry',category:'amplifier',name:'Combo 30',brand:'Loudbox',quality:30,price:560,description:'Amplificador compacto para estudo.'},
{id:'amp-stage',category:'amplifier',name:'Valve 100',brand:'Loudbox',quality:70,price:2950,description:'Amplificador valvulado com resposta dinâmica.'},
{id:'amp-pro',category:'amplifier',name:'Vintage Stack',brand:'Crown',quality:93,price:8400,description:'Stack de palco com headroom e definição.'},
{id:'interface-entry',category:'recording',name:'Interface 2x2',brand:'Signal',quality:35,price:650,description:'Interface básica para gravações caseiras.'},
{id:'interface-pro',category:'recording',name:'Interface 8x8',brand:'Signal',quality:90,price:5200,description:'Pré-amplificadores limpos e conversão de alta qualidade.'},
{id:'pedal-drive',category:'effects',name:'Overdrive Classic',brand:'Toneworks',quality:52,price:740,description:'Drive orgânico para guitarras.'},
{id:'pedal-multi',category:'effects',name:'Multi FX Studio',brand:'Toneworks',quality:78,price:2300,description:'Processamento versátil para palco e estúdio.'}
];
export const ALBUM_BASE_PRODUCTION_COST = 6500;
export const ALBUM_PER_TRACK_PRODUCTION_COST = 1100;

/** Full production and launch price for a standard three-track album, by city and band fame level. */
export function getAlbumProductionCost(city: string, fameLevel: number): number {
 const cityBaseCosts: Record<string, number> = { hometown: 12000, 'porto-vesper': 18000, 'serra-brava': 27000 };
 const baseCost = cityBaseCosts[city] ?? cityBaseCosts.hometown;
 const level = Math.max(1, Math.min(10, Math.floor(Number.isFinite(fameLevel) ? fameLevel : 1)));
 const levelMultiplier = 1 + (level - 1) * 0.18;
 return Math.round((baseCost * levelMultiplier) / 100) * 100;
}
export const DEMO_RELEASE_COST = 250;
export const SINGLE_RELEASE_COST = 1250;

export function getProductionGrade(score:number):string {
 const n=Math.max(0,Math.min(100,Number.isFinite(score)?score:0));
 return n>=97?'S':n>=92?'A+':n>=86?'A':n>=80?'B+':n>=72?'B':n>=64?'C+':n>=55?'C':n>=42?'D':'E';
}
export function getEquipmentQuality(inventory:Array<{quality:number;condition:number}>,legacyIds:string[]=[]):number {
 if(!inventory.length) return legacyIds.length?30:22;
 const weighted=inventory.map(item=>Math.max(0,Math.min(100,item.quality))*(0.5+Math.max(0,Math.min(100,item.condition))/200));
 return Math.round(weighted.reduce((a,b)=>a+b,0)/weighted.length);
}
export function getProductionEquipmentBonus(inventory:Array<{id?:string;quality:number;condition:number}>,legacyIds:string[]=[],preferredId?:string):number {
 const selected = preferredId ? inventory.find(item=>item.id===preferredId) : undefined;
 const effective = selected ? [selected] : inventory;
 return Math.max(-9,Math.min(13,Math.round((getEquipmentQuality(effective,legacyIds)-42)*0.22)));
}
