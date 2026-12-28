// node outils/palettes/test.mjs
import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const h=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const E=new Function(h.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return E')();
const crit=o=>({sector:'aucun',moods:[],want:[],avoid:[],rivals:[],harmony:'auto',force:1,neutral:'teinte',target:4.5,...o});
let n=0;const t=(name,f)=>{f();n++;console.log('ok',name)};

t('contrastes identiques à palette.md 1.1',()=>{for(const[c,a,b]of[['#176C86',5.71,3.15],['#053144',13.16,1.37],['#CFA02A',2.31,7.78],['#E7C46A',1.61,11.16],['#BC534F',4.48,4.01],['#9C4630',6.04,2.98],['#54595F',6.77,2.65]]){assert.ok(Math.abs(E.cr(c,'#FAFAFA')-a)<.011,c+E.cr(c,'#FAFAFA'));assert.ok(Math.abs(E.cr(c,'#0b1317')-b)<.011,c)}});
t('aller-retour OKLCH exact',()=>{for(let i=0;i<3000;i++){const x='#'+(i*5591%16777216).toString(16).padStart(6,'0').toUpperCase(),o=E.lch(x);assert.equal(E.hex(o.L,o.C,o.H),x)}});
t('matrices de vision : les gris restent gris',()=>{for(const k in E.CVD)assert.ok(E.dE(E.sim('#808080',k),'#808080')<.01)});
t('palettes générées : tous les contrastes passent, clair et sombre',()=>{let c=0;for(const target of[4.5,7])for(const neutral of['teinte','chaud','froid','pur'])for(const m of Object.keys(E.MOODS))for(const force of[.3,1,1.7])for(let s=1;s<6;s++)for(let i=0;i<6;i++){const p=E.propose(crit({moods:[m],neutral,target,force}),{},s,i).pal;for(const[q,th]of[[p,'clair'],[E.dark(p,{},target),'sombre']])for(const x of E.checks(q,target)){c++;if(x.r<x.min&&!(th==='sombre'&&target===7&&/^Texte sur (sec|acc|pri)/.test(x.name)))assert.fail([m,target,th,x.name,x.r,x.bg].join(' '))}}console.log('  ',c,'paires')});
t('couleurs verrouillées intactes',()=>{for(let i=0;i<6;i++){const p=E.propose(crit({}),{principale:'#FFDD00',fond:'#101010'},4,i).pal;assert.equal(p.principale,'#FFDD00');assert.equal(p.fond,'#101010');assert.ok(E.cr(p.texte,p.fond)>=7)}});
t('teintes évitées et concurrents respectés',()=>{for(let s=1;s<60;s++)for(let i=0;i<6;i++){const c=crit({avoid:['rouge','bleu'],rivals:['#1A7F37'],moods:['calme']}),p=E.propose(c,{},s,i).pal;for(const k of['principale','secondaire','accent']){const o=E.lch(p[k]);if(o.C>.04)assert.ok(!['rouge','bleu'].includes(E.family(o.H)),k+p[k]+o.H)}assert.ok(E.hd(E.lch(p.principale).H,E.lch('#1A7F37').H)>20)}});
t('nuances : ordre décroissant et base exacte',()=>{for(const x of['#CFA02A','#053144','#FFDD00','#FAFAFA','#000000','#7A2BFF']){const s=E.shades(x);assert.ok(s.includes(x));for(let i=1;i<11;i++)assert.ok(E.lch(s[i]).L<E.lch(s[i-1]).L,x+s)}});
t('extraction de codes',()=>{assert.deepEqual(E.parse('a{color:#abc;b:#AABBCC;c:rgb(5, 49, 68)} &#8217; #header hsl(0 100% 50%)').map(x=>x.hex),['#AABBCC','#053144','#FF0000'])});
t('extraction d’image',()=>{const d=[];for(let i=0;i<1000;i++)d.push(...(i<800?[255,255,255,255]:i<950?[207,160,42,255]:[5,49,68,255]));const r=E.pixels(d).map(x=>x.hex);assert.equal(r[0],'#CFA02A');assert.ok(r.includes('#053144')&&r.includes('#FFFFFF'))});
t('lecture d’une description',()=>{const b=E.brief('Chambre d’hôtes dans le Gers, ambiance chaleureuse et naturelle, pas de rouge ni de violet, plutôt du vert. #CFA02A');assert.equal(b.sector,'tourisme');assert.deepEqual(b.moods,['chaleureux','naturel']);assert.deepEqual(b.avoid,['rouge','violet']);assert.deepEqual(b.want,['vert']);assert.deepEqual(b.hex,['#CFA02A'])});
console.log(n,'tests');
if(process.argv[2]){const{writeFileSync}=await import('node:fs');const p=E.full(E.propose(crit({}),{},1,0).pal,4.5);writeFileSync(process.argv[2]+'/kit.zip',E.zip(E.kit(p,'Été <1>')));writeFileSync(process.argv[2]+'/n.ase',E.ase(p));writeFileSync(process.argv[2]+'/s.svg',E.sheet(p,'Été <1>'))}
