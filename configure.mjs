import admin from 'firebase-admin';
import fs from 'node:fs';
const k=JSON.parse(fs.readFileSync('../math-genius-b495b-firebase-adminsdk-fbsvc-756f2a8309.json'));
const token=(await admin.credential.cert(k).getAccessToken()).access_token;
const base='https://firebase.googleapis.com/v1beta1/projects/'+k.project_id+'/webApps';
const get=async url=>{const r=await fetch(url,{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Google API HTTP '+r.status);return r.json()};
const api=async(url,method,body)=>{const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Google API HTTP '+r.status+' '+(await r.json()).error?.message);return r.json()};
let apps=await get(base);
if(!apps.apps?.length){let op=await api(base,'POST',{displayName:'Math Genius Web'});while(!op.done){await new Promise(r=>setTimeout(r,1000));op=await get('https://firebase.googleapis.com/v1beta1/'+op.name)}if(op.error)throw Error(op.error.message);apps=await get(base)}
if(apps.apps?.length){const cfg=await get('https://firebase.googleapis.com/v1beta1/'+apps.apps[0].name+'/config');if(cfg.apiKey)fs.writeFileSync('.env',fs.readFileSync('.env','utf8').replace(/^FIREBASE_API_KEY=$/m,'FIREBASE_API_KEY='+cfg.apiKey));console.log('Firebase web app config loaded')}else console.log('No registered web app');

const project='projects/'+k.project_id;
const authUrl='https://identitytoolkit.googleapis.com/admin/v2/'+project+'/config';
const settings=await get(authUrl);
if(!settings.signIn?.email?.enabled||!settings.signIn.email.passwordRequired)await api(authUrl+'?updateMask=signIn.email','PATCH',{signIn:{email:{enabled:true,passwordRequired:true}}});
console.log('Email/password enabled');
const firestore=admin.initializeApp({credential:admin.credential.cert(k)}).firestore();
await firestore.collection('mgLessons').limit(1).get();
console.log('Firestore read verified');
