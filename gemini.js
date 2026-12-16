export async function generateLesson(grade, title) {
  const prompt = grade + ' сыныпқа қазақша сабақ жаз. Тақырып: ' + String(title).slice(0,250)
    + '. Түсіндірме, екі шешілген мысал және 5 тест сұрағы. Әр сұрақта төрт жауап болсын. answer — дұрыс жауаптың 0–3 индексі.';
  const responseSchema = {type:'OBJECT', required:['content','questions'], properties:{
    content:{type:'STRING'}, questions:{type:'ARRAY',items:{type:'OBJECT',required:['text','options','answer'],properties:{
      text:{type:'STRING'},options:{type:'ARRAY',items:{type:'STRING'}},answer:{type:'INTEGER'}
    }}}
  }};
  return requestStructured(prompt,responseSchema,lesson=>lesson.content && lesson.questions?.length===5 && lesson.questions.every(q=>q.text && q.options?.length===4 && Number.isInteger(q.answer) && q.answer>=0 && q.answer<4));
}

export async function generateLab(topic){
  const responseSchema={type:'OBJECT',required:['title','items'],properties:{
    title:{type:'STRING'},items:{type:'ARRAY',items:{type:'OBJECT',required:['label','icon'],properties:{label:{type:'STRING'},icon:{type:'STRING'}}}}
  }};
  const prompt='5–6 сынып оқушысына арналған логикалық зертхана. Тақырып: '+JSON.stringify(topic)+'. Қазақ тілінде қысқа атау және осы тақырыпқа тікелей байланысты бес түрлі нысан жаса. Әр нысанға қысқа қазақша атау мен бір сәйкес emoji бер. Орналасу ережесін бағдарлама жасайды.';
  const puzzle=await requestStructured(prompt,responseSchema,data=>typeof data.title==='string' && Array.isArray(data.items) && data.items.length===5 && data.items.every(x=>typeof x.label==='string' && x.label.trim() && x.label.length<=80 && typeof x.icon==='string' && x.icon.length<=16) && new Set(data.items.map(x=>x.label.trim())).size===5);
  const labels=puzzle.items.map(x=>x.label);
  puzzle.clues=[labels[2]+' ортада тұр.',labels[0]+' ең сол жақта тұр.',labels[3]+' — '+labels[2]+' нысанының оң жағындағы көршісі.',labels[1]+' — '+labels[0]+' нысанының оң жағындағы көршісі.'];
  return puzzle;
}

async function requestStructured(prompt,responseSchema,valid){
  const model=process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const models=[model,model==='gemini-flash-lite-latest'?'gemini-flash-latest':'gemini-flash-lite-latest',model];
  for (const [attempt, name] of models.entries()) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(name) + ':generateContent';
    const response = await fetch(url, {method:'POST',headers:{'content-type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',responseSchema}})});
    if (response.ok) {
      const data = await response.json();
      const lesson = JSON.parse(data.candidates[0].content.parts.at(-1).text);
      if (valid(lesson)) return lesson;
    } else if (![404,500,502,503,504].includes(response.status)) {
      throw Object.assign(Error('Gemini сұрауы орындалмады ('+response.status+')'),{status:502});
    }
    if (attempt<models.length-1) await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
  }
  throw Object.assign(Error('Gemini қазір қолжетімсіз. Сәл кейін қайталап көріңіз.'),{status:503});
}


