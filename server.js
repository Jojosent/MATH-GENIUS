import {lessonVideoId} from './videos.js';
import {generateLesson,generateLab} from './gemini.js';
import express from 'express';
import admin from 'firebase-admin';
import fs from 'node:fs';
import dotenv from 'dotenv';
import {fileURLToPath} from 'node:url';
const projectId = process.env.FIREBASE_PROJECT_ID || 'math-genius-b495b';
const localKey = new URL('../math-genius-b495b-firebase-adminsdk-fbsvc-756f2a8309.json', import.meta.url);
dotenv.config({path:fileURLToPath(new URL('.env', import.meta.url))});
function database(){
 if(!admin.apps.length){
  try{
   const raw = process.env.FIREBASE_ADMIN_JSON || fs.readFileSync(localKey,'utf8');
   const key = JSON.parse(raw);
   admin.initializeApp({credential:admin.credential.cert(key),projectId:key.project_id});
  }catch{fail(503,'Firebase Admin бапталмаған: FIREBASE_ADMIN_JSON мәнін тексеріңіз.')}
 }
 return admin.firestore();
}
const app=express();
app.use(express.json({limit:'128kb'}),express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.get('/config',async(req,res)=>{
 let apiKey=process.env.FIREBASE_API_KEY;
 if(!apiKey)try{const response=await fetch('https://'+projectId+'.firebaseapp.com/__/firebase/init.json');apiKey=(await response.json()).apiKey}catch{}
 res.json({apiKey,projectId,authDomain:projectId+'.firebaseapp.com'});
});
function fail(status,message){throw Object.assign(Error(message),{status})}
app.post('/api/:action',async(req,res)=>{try{
 dotenv.config({override:true});
 const db=database();
 const token=await admin.auth().verifyIdToken((req.headers.authorization||'').replace(/^Bearer /,'')).catch(()=>fail(401,'Жүйеге кіріңіз'));
 const profile=db.collection('mgUsers').doc(token.uid), b=req.body, action=req.params.action;
 if(action==='register'){
 if(!['student','teacher'].includes(b.role)||!String(b.name||'').trim())fail(400,'Аты-жөніңізді енгізіңіз');
 if(b.role==='teacher'&&(!process.env.TEACHER_CODE||b.code!==process.env.TEACHER_CODE))fail(403,'Мұғалім коды жарамсыз');
 await db.runTransaction(async tx=>{if(!(await tx.get(profile)).exists)tx.create(profile,{role:b.role,name:b.name.slice(0,100)})});
 }
 const p=(await profile.get()).data();
 if(action==='profile'||action==='register')return res.json(p||null);
 if(!p)fail(403,'Тіркелуді аяқтаңыз');
 const teacher=p.role==='teacher';
 if(['journal','generate','publish'].includes(action)&&!teacher)fail(403,'Тек мұғалімге қолжетімді');
 if(action==='lab'){
  if(p.role!=='student')fail(403,'Тек оқушыға қолжетімді');
  if(typeof b.topic!=='string'||!b.topic.trim()||b.topic.length>120)fail(400,'Қысқа тақырып енгізіңіз');
  if(!process.env.GEMINI_API_KEY)fail(503,'Gemini бапталмаған');
  const quota=db.collection('mgLabUsage').doc(token.uid);
  await db.runTransaction(async tx=>{
   const previous=(await tx.get(quota)).data(),now=Date.now();
   const today=new Date(now).toISOString().slice(0,10);
   const count=previous?.day===today?previous.count:0;
   if(count>=20||now-(previous?.last||0)<10000)fail(429,'Сұрау шегіне жеттіңіз. Кейін қайталаңыз.');
   tx.set(quota,{day:today,count:count+1,last:now});
  });
  return res.json(await generateLab(b.topic.trim()));
 }
 if(action==='progress'){
  if(p.role!=='student')fail(403,'Тек оқушыға қолжетімді');
  if(![5,6].includes(b.grade))fail(400,'Сыныпты таңдаңыз');
  const refs=Array.from({length:34},(_,i)=>db.collection('mgResults').doc(token.uid+'-'+b.grade+'-'+i));
  const results=await db.getAll(...refs,{fieldMask:['index','score']});
  return res.json(results.filter(result=>result.exists).map(result=>result.data()));
 }
 if(action==='journal'){const docs=await db.collection('mgResults').where('grade','==',b.grade).select('name','grade','index','score').get();return res.json(docs.docs.map(d=>d.data()))}
 if(![5,6].includes(b.grade)||!Number.isInteger(b.index)||b.index<0||b.index>33)fail(400,'Тақырып жарамсыз');
 const ref=db.collection('mgLessons').doc(b.grade+'-'+b.index);
 if(action==='generate'){
 if(!process.env.GEMINI_API_KEY)fail(503,'Серверде GEMINI_API_KEY толтырыңыз');
 b.lesson=await generateLesson(b.grade,b.title);
 b.lesson.videoId=lessonVideoId(b.grade,b.index);
 }
 if(['generate','publish'].includes(action)){const l=b.lesson;
 if(!l?.content?.trim()||!Array.isArray(l.questions)||!l.questions.length||!l.questions.every(q=>q.text?.trim()&&q.options?.length===4&&q.options.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4))fail(400,'Тест форматын тексеріңіз');
 l.videoId=lessonVideoId(b.grade,b.index);
 if(action==='publish')await ref.set({...l,version:Date.now()});return res.json(l)}
 const l=(await ref.get()).data();
 if(l)l.videoId ||= lessonVideoId(b.grade,b.index);
 const resultRef=db.collection('mgResults').doc(token.uid+'-'+ref.id);
 if(action==='lesson')return res.json(!l||teacher?l||null:{submittedScore:(await resultRef.get()).get('score')??null,videoId:l.videoId,content:l.content,version:l.version,questions:l.questions.map(({text,options})=>({text,options}))});
 if(action==='submit'){if(teacher||!l||b.version!==l.version)fail(409,'Сабақты қайта ашыңыз');if(b.answers?.length!==l.questions.length||!b.answers.every(a=>Number.isInteger(a)&&a>=0&&a<4))fail(400,'Барлық сұрақтарға жауап беріңіз');
 const answers=l.questions.map((q,i)=>({question:q.text,selected:q.options[b.answers[i]],correct:q.answer===b.answers[i]}));
 const score=answers.filter(a=>a.correct).length+'/'+answers.length;
 try{await resultRef.create({name:p.name,grade:b.grade,index:b.index,answers,score})}catch(error){if(error.code!==6)throw error;return res.status(409).json({error:'Тест тапсырылған',submittedScore:(await resultRef.get()).get('score')})}return res.json({score})}
 fail(404,'Белгісіз әрекет');
 }catch(e){res.status(e.status||500).json({error:e.status?e.message:'Firebase немесе Gemini қызметін тексеріңіз'})}});
export default app;
if (!process.env.VERCEL) app.listen(process.env.PORT||3000,process.env.RENDER ? '0.0.0.0' : '127.0.0.1',()=>console.log('http://localhost:'+(process.env.PORT||3000)));










