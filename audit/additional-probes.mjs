import fs from 'node:fs';
import {Chess} from 'chess.js';
import ts from 'typescript';
import vm from 'node:vm';
const report={};
let sourceGame=new Chess(), copiedGame=new Chess();
for(const move of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8']){sourceGame.move(move);copiedGame=new Chess(copiedGame.fen());copiedGame.move(move);}
report.chessFenCloning={expectedHistory:sourceGame.history().length,actualHistory:copiedGame.history().length,expectedRepetition:sourceGame.isThreefoldRepetition(),actualRepetition:copiedGame.isThreefoldRepetition()};
const puzzlesSource=fs.readFileSync('src/utils/chessPuzzles.ts','utf8');
const puzzleJs=ts.transpileModule(puzzlesSource,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const puzzleContext={exports:{}};vm.runInNewContext(puzzleJs,puzzleContext);
report.puzzles=puzzleContext.exports.CHESS_PUZZLES_DATA.map(p=>{try{const game=new Chess(p.fen);for(const step of p.solutionMoves){game.move(step);if(step.expectedReply)game.move(step.expectedReply);}return {id:p.id,category:p.category,legalSequence:true,endsInCheck:game.inCheck(),endsInCheckmate:game.isCheckmate()};}catch(error){return {id:p.id,category:p.category,legalSequence:false,error:String(error)};}});
function getVariable(source,name){const file=ts.createSourceFile('probe.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let result;function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(file)===name)result=node.initializer?.getText(file);ts.forEachChild(node,visit);}visit(file);return result;}
const registrationSource=fs.readFileSync('src/components/RegistrationPage.tsx','utf8');
const registrationFunction=getVariable(registrationSource,'handleSubmit');
let profile,account,counter=1000;
class AuditDate extends Date{static now(){return ++counter;}}
const registrationContext={Date:AuditDate,formData:{name:'Audit',surname:'Only',email:'audit@example.invalid',role:'leader',city:'Damascus',mobileWhatsapp:'',nationalId:''},validate:()=>true,registerNewAccount:data=>{account={...data,id:`lead-${AuditDate.now()}`};return {success:true,account};},onRegisterComplete:value=>{profile=value;}};
vm.runInNewContext(ts.transpileModule(`const run = ${registrationFunction}; run({preventDefault(){}});`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,registrationContext);
report.registrationClockBoundary={profileId:profile.id,accountId:account.id,match:profile.id===account.id,usesDefaultPassword:account.password==='password123'};
registrationContext.registerNewAccount=()=>({success:false,error:'Email already registered'});profile=undefined;
vm.runInNewContext(ts.transpileModule(`(${registrationFunction})({preventDefault(){}});`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,registrationContext);
report.registrationIgnoresFailure=!!profile;
function lum(hex){let rgb=hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
report.contrast=[['778C8E','FFFFFF'],['3AA5AF','FFFFFF'],['3AA5AF','F4FAFC']].map(([fg,bg])=>({fg,bg,ratio:(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05)}));
const files=fs.readdirSync('src',{recursive:true}).filter(f=>/\.(tsx?|css)$/.test(f));
report.source={files:files.length,totalLines:files.reduce((sum,f)=>sum+fs.readFileSync('src/'+f,'utf8').split('\n').length,0),tsxFiles:files.filter(f=>f.endsWith('.tsx')).length};
report.boundedHttp=[];
for(const path of ['/api/health','/']){let next=0;const times=[],statuses=[];const start=performance.now();await Promise.all(Array.from({length:10},async()=>{while(next<100){next++;const t=performance.now();const response=await fetch('http://localhost:4173'+path);await response.arrayBuffer();times.push(performance.now()-t);statuses.push(response.status);}}));const elapsed=performance.now()-start;times.sort((a,b)=>a-b);report.boundedHttp.push({path,requests:100,concurrency:10,elapsedMs:elapsed,p50Ms:times[50],p95Ms:times[94],non200:statuses.filter(s=>s!==200).length});}
fs.writeFileSync('audit/additional-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
