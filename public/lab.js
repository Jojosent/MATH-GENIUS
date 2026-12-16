const labExamples=[
 {title:'Ғарыш айлағы',items:[['🛰️','Серік'],['🚀','Зымыран'],['🛸','Кеме'],['🔭','Телескоп']],clues:['Зымыран сол жақтан екінші тұр.','Серік зымыранның сол жағында.','Телескоп кеменің оң жағында.']},
 {title:'Бөлшектер көпірі',items:[['🍕','1/6'],['🥧','1/4'],['🍉','1/3'],['🍊','1/2'],['🍰','3/4']],clues:['Бөлшектерді солдан оңға қарай ең кішісінен ең үлкеніне дейін орналастыр.']},
 {title:'Құпия сандар',items:[['🔑','3 + 2'],['🔐','2 × 5'],['💎','30 ÷ 2'],['🧩','4 × 5']],clues:['Өрнектердің мәнін есепте.','Бірінші мән — 5. Әр келесі мән алдыңғысынан 5-ке артық.']}
].map(p=>({...p,items:p.items.map(([icon,label])=>({icon,label}))}));

function openLab(){
 if(userProfile?.role!=='student')return;
 screen('<button class="back" onclick="home()">← Сыныптар</button><div class="lab-head"><h1>Логикалық зертхана</h1><p>Тәжірибені таңда: таразыны теңестір, тортты бөліс немесе өз есебіңді жаса.</p></div><div id="labExamples" class="row"></div><section class="lab-board" id="labBoard"></section><form class="lab-create" id="labForm"><h2>Өз есебіңді жаса</h2><label>Тақырып<input id="labTopic" required maxlength="120" placeholder="Мысалы: мұхит жануарлары"></label><button class="primary">✦ Gemini арқылы жасау</button><p role="status" id="labStatus"></p></form>');
 const board=el('labBoard'),form=el('labForm'),status=el('labStatus');
 let generation=0;
 for(const [kind,label] of [['apple','Алма таразысы'],['cake','Торт шеберханасы']]){
  const tab=document.createElement('button');
  tab.className='secondary';tab.textContent=label;
  tab.onclick=()=>{generation++;form.querySelector('button').disabled=false;status.textContent='';startWorkshop(board,kind)};
  el('labExamples').append(tab);
 }
 for(const [title,start] of [['Логикалық лабиринт',mazeGame],['Жасырын санды тап',numberGame],['Геометриялық фигуралар әлемі',shapeGame],['Сиқырлы шаршы · 15',squareGame]]){
  const tab=document.createElement('button');
  tab.className='secondary'; tab.textContent=title;
  tab.onclick=()=>{generation++;form.querySelector('button').disabled=false;status.textContent='';start(board)};
  el('labExamples').append(tab);
 }
 labExamples.forEach((p,i)=>{
  const button=document.createElement('button');
  button.className='secondary';button.textContent=p.title;
  button.onclick=()=>{generation++;form.querySelector('button').disabled=false;status.textContent='';playPuzzle(board,p)};
  el('labExamples').append(button);
 });
 startWorkshop(board,'apple');
 form.onsubmit=async event=>{
  event.preventDefault();
  const current=++generation,button=form.querySelector('button');
  button.disabled=true;status.textContent='Gemini нысандарды дайындап жатыр…';
  try{
   const puzzle=await api('lab',{topic:el('labTopic').value.trim()});
   if(current!==generation||!board.isConnected)return;
   playPuzzle(board,puzzle);status.textContent='Жаңа тапсырма дайын.';board.scrollIntoView({block:'start'});
  }catch(error){if(current===generation)status.textContent=error.message}
  finally{if(current===generation)button.disabled=false}
 };
}

function playPuzzle(board,puzzle){
 let order=[],selected=null;
 function shuffle(){
  order=puzzle.items.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  if(order.every((id,i)=>id===i))order.push(order.shift());
  selected=null;draw();
 }
 function swap(from,to){
  if(!Number.isInteger(from)||from<0||from>=order.length||from===to)return;
  [order[from],order[to]]=[order[to],order[from]];
  selected=null;draw();board.querySelectorAll('.lab-piece')[to].focus();
 }
 function draw(){
  board.innerHTML='<h2>'+esc(puzzle.title)+'</h2><ul>'+puzzle.clues.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul><p>Карточканы сүйре немесе орындарын ауыстыру үшін екі карточканы кезекпен таңда.</p><div class="lab-pieces">'+order.map((id,i)=>'<button type="button" class="lab-piece" draggable="true" aria-pressed="'+(selected===i)+'"><small>'+ (i+1)+'-орын</small><span aria-hidden="true">'+esc(puzzle.items[id].icon)+'</span>'+esc(puzzle.items[id].label)+'</button>').join('')+'</div><div class="row"><button class="primary" data-check>Тексеру</button><button class="secondary" data-shuffle>Араластыру</button></div><p role="status" class="lab-result"></p>';
  const pieces=[...board.querySelectorAll('.lab-piece')];
  let dragged=null;
  pieces.forEach((button,i)=>{
   button.onclick=()=>{
    if(selected!==null && selected!==i)return swap(selected,i);
    selected=selected===i?null:i;pieces.forEach((p,n)=>p.setAttribute('aria-pressed',String(n===selected)));
   };
   button.ondragstart=e=>{dragged=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));button.classList.add('moving')};
   button.ondragend=()=>{dragged=null;button.classList.remove('moving')};
   button.ondragover=e=>{if(dragged!==null)e.preventDefault()};
   button.ondrop=e=>{e.preventDefault();swap(dragged,i)};
  });
  board.querySelector('[data-shuffle]').onclick=shuffle;
  board.querySelector('[data-check]').onclick=()=>{
   const correct=order.filter((id,i)=>id===i).length;
   board.querySelector('.lab-result').textContent=correct===order.length?'Дұрыс! Барлық нысан өз орнында.':'Дұрыс орындағы нысандар: '+correct+' / '+order.length+'. Шарттарды қайта қарап көр.';
  };
 }
 shuffle();
}

const workshopLevels={
 apple:[
  {values:[1,2,3,4],target:5,count:2},
  {values:[1,2,3,3,4,5],target:9,count:3},
  {values:[1,2,3,4,5,6,7,8],target:12,count:3}
 ],
 cake:[
  {values:[1,1,2,3,4],target:4,count:2},
  {values:[1,2,2,3,4],target:6,count:3},
  {values:[1,2,3,3,4,5],target:8,count:3}
 ]
};
function startWorkshop(board,kind){
 const apples=kind==='apple',levels=workshopLevels[kind];
 let level=0,places=[],history=[],selected=null,dragged=null,feedback='',won=false;
 function reset(){
  places=levels[level].values.map(()=>0); history=[];selected=null;feedback='';won=false;draw();
 }
 function move(id,dest){
  if(won||!Number.isInteger(id)||id<0||id>=places.length||places[id]===dest)return;
  history.push([...places]);places[id]=dest;selected=null;feedback='';draw();
 }
 function draw(){
  const {values,target,count}=levels[level];
  const sum=n=>values.reduce((v,w,i)=>v+(places[i]===n?w:0),0);
  const left=sum(1),right=sum(2),weight=n=>n*50+' г';
  const format=n=>apples?weight(n):n+'/8';
  const item=(v,i)=>'<button class="specimen '+(apples?'fruit':'slice')+'" style="--h:'+([3,85,350,32][i%4])+';--angle:'+v*45+'deg" draggable="'+!won+'" data-id="'+i+'" aria-label="'+(apples?'Алма ':'Торт бөлігі ')+format(v)+'" aria-pressed="'+(selected===i)+'"><i aria-hidden="true"></i><strong>'+format(v)+'</strong></button>';
  const contents=n=>values.map((v,i)=>places[i]===n?item(v,i):'').join('');
  const zone=(n,title)=>'<div class="station" data-zone="'+n+'"><button class="station-label" data-place="'+n+'">'+title+'</button><div class="cargo">'+contents(n)+'</div></div>';
  const plate='<div class="plate" style="--served:'+Math.min(8,left)*45+'deg"><span>'+left+'/8</span></div>';
  const tilt=Math.max(-12,Math.min(12,(right-left)*1.8));
  board.innerHTML='<article class="experiment '+kind+'"><div class="exp-title"><div><small>Тәжірибе '+(level+1)+' / 3</small><h2>'+(apples?'Алма таразысы':'Торт шеберханасы')+'</h2></div><b>'+format(target)+'</b></div><p class="mission">'+(apples?'Әр табаққа '+count+' алмадан салып, екі жақты да '+weight(target)+' етіп теңестір.':'Тура '+count+' бөлікпен торттың '+target+'/8 бөлігін жина.')+'</p><div class="apparatus">'+(apples?'<div class="meter"><b>'+weight(left)+'</b><div class="beam" style="transform:rotate('+tilt+'deg)"></div><b>'+weight(right)+'</b></div><div class="pan-pair">'+zone(1,'Сол табақ')+zone(2,'Оң табақ')+'</div>':plate+zone(1,'Торт табағы'))+'</div>'+zone(0,apples?'Алма себеті':'Бөліктер науасы')+'<p>Нысанды сүйреп апар немесе оны таңдап, керекті табақты бас.</p><div class="row"><button class="primary" data-check>Тексеру</button><button class="secondary" data-undo '+(!history.length?'disabled':'')+'>Бір қадам кері</button>'+(won?'<button class="primary" data-next>'+(level===2?'Қайта бастау':'Келесі тәжірибе')+'</button>':'')+'</div><p class="verdict" role="status">'+feedback+'</p></article>';
  board.querySelectorAll('[data-id]').forEach(button=>{
   const id=Number(button.dataset.id);
   button.onclick=e=>{e.stopPropagation();if(won)return;selected=selected===id?null:id;board.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===selected)))};
   button.ondragstart=e=>{dragged=id;e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='move'};
   button.ondragend=()=>{dragged=null};
  });
  board.querySelectorAll('[data-zone]').forEach(z=>{
   const n=Number(z.dataset.zone);
   z.onclick=()=>move(selected,n);
   z.ondragover=e=>{if(dragged!==null)e.preventDefault()};
   z.ondrop=e=>{e.preventDefault();move(dragged,n);dragged=null};
  });
  board.querySelector('[data-undo]').onclick=()=>{places=history.pop();selected=null;won=false;feedback='';draw()};
  board.querySelector('[data-check]').onclick=()=>{
   won=left===target && places.filter(x=>x===1).length===count && (!apples||(right===target&&places.filter(x=>x===2).length===count));
   feedback=won?'Дұрыс! Тәжірибе сәтті аяқталды.':left===target && (!apples||right===target)?'Мөлшері дұрыс. Нысандар санын тексер.':apples?'Әр табақтың салмағын мақсатпен салыстыр.':'Табақтағы үлестерді қосып көр.';
   draw();
  };
  if(won)board.querySelector('[data-next]').onclick=()=>{level=(level+1)%levels.length;reset()};
 }
 reset();
}


function gameScene(board,title,rule,body){
 board.innerHTML='<article class="logic-scene"><h2>'+title+'</h2><p>'+rule+'</p>'+body+'<p class="logic-note" role="status"></p></article>';
 return text=>{board.querySelector('.logic-note').textContent=text};
}

function mazeGame(board){
 const map=['#########','#S..#..E#','###.#.#.#','#...#.#.#','#.###.#.#','#...K...#','#########'];
 let pos=[1,1],key=false,won=false,steps=0;
 const directions=[[-1,0,'↑','Жоғары'],[0,-1,'←','Солға'],[1,0,'↓','Төмен'],[0,1,'→','Оңға']];
 const note=gameScene(board,'Логикалық лабиринт','Кілтті тауып, қақпаға жет. Бағыт батырмаларын немесе пернетақтадағы көрсеткілерді қолдан.',
 '<div class="maze-map" tabindex="0" role="group" aria-label="Лабиринт"></div><div class="logic-controls">'+directions.map((d,i)=>'<button data-dir="'+i+'" aria-label="'+d[3]+'">'+d[2]+'</button>').join('')+'</div><button class="secondary" data-reset>Қайта бастау</button>');
 const grid=board.querySelector('.maze-map');
 function draw(){grid.innerHTML=map.flatMap((row,r)=>Array.from(row,(c,k)=>'<span class="'+(c==='#'?'wall':'path')+'">'+(pos[0]===r&&pos[1]===k?'🧭':c==='K'&&!key?'🔑':c==='E'?'🚪':'')+'</span>')).join('')}
 function move(i){
  if(won)return;
  const [dy,dx]=directions[i],next=[pos[0]+dy,pos[1]+dx],cell=map[next[0]][next[1]];
  if(cell==='#')return note('Қабырға! Басқа жолды таңда.');
  if(cell==='E'&&!key)return note('Қақпаны ашу үшін кілт қажет.');
  pos=next;steps++;if(cell==='K')key=true;won=cell==='E';draw();
  note(won?'Қақпа ашылды! Қадам саны: '+steps:(key?'Кілт қолыңда. ':'')+'Қадам: '+steps);
 }
 board.querySelectorAll('[data-dir]').forEach((b,i)=>b.onclick=()=>move(i));
 grid.onkeydown=e=>{const i=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].indexOf(e.key);if(i!==-1){e.preventDefault();move(i)}};
 board.querySelector('[data-reset]').onclick=()=>mazeGame(board);draw();grid.focus({preventScroll:true});
}

function numberGame(board){
 const tens=2+Math.floor(Math.random()*7),units=Math.floor(Math.random()*10),secret=tens*10+units;
 let attempts=0;
 const note=gameScene(board,'Жасырын санды тап','Екі таңбалы санды анықта. Екі шарт та орындалуы керек.',
 '<div class="clue-box"><strong>?</strong><ul><li>Сан '+(tens*10-1)+' санынан үлкен, '+((tens+1)*10)+' санынан кіші.</li><li>Цифрларының қосындысы '+(tens+units)+'.</li></ul></div><form><label>Жауабың<input type="number" min="10" max="99" required></label><button class="primary">Тексеру</button></form><button class="secondary" data-new>Жаңа сан</button>');
 const form=board.querySelector('form');
 form.onsubmit=e=>{e.preventDefault();const n=form.querySelector('input').valueAsNumber;attempts++;
 if(n===secret){form.querySelector('button').disabled=true;form.querySelector('input').disabled=true;note('Дұрыс! Жасырын сан — '+secret+'. Әрекет саны: '+attempts)}
 else note(n<secret?'Жасырын сан бұдан үлкен.':'Жасырын сан бұдан кіші.')};
 board.querySelector('[data-new]').onclick=()=>numberGame(board);
}

function shapeGame(board){
 const figures=[['triangle','Үшбұрыш',3],['square','Шаршы',4],['pentagon','Бесбұрыш',5],['diamond','Ромб',4],['hexagon','Алтыбұрыш',6]];
 const deck=[...figures];
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 let index=0;
 const note=gameScene(board,'Геометриялық фигуралар әлемі','Фигураны қабырғаларының санына сәйкес ұяшыққа апар немесе керекті санды бас.',
 '<div class="shape-stage"><div draggable="true" class="shape-object" role="img"></div></div><div class="logic-controls">'+[3,4,5,6].map(n=>'<button data-sides="'+n+'">'+n+' қабырға</button>').join('')+'</div><button class="secondary" data-reset>Қайта араластыру</button>');
 const obj=board.querySelector('.shape-object');
 function draw(){obj.dataset.shape=deck[index][0];obj.setAttribute('aria-label',deck[index][1]);}
 function place(n){if(index===deck.length)return;const [,name,sides]=deck[index];
 if(n!==sides)return note('Бұрыштарын айналдыра санап көр.');
 index++;note(name+' — '+sides+' қабырға. '+index+' / '+deck.length+(index===deck.length?' · Барлығы дұрыс!':''));
 if(index===deck.length)obj.hidden=true;else draw()}
 obj.ondragstart=e=>e.dataTransfer.setData('text/plain','logic-shape');
 board.querySelectorAll('[data-sides]').forEach(b=>{b.onclick=()=>place(Number(b.dataset.sides));b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')==='logic-shape')b.click()}});
 board.querySelector('[data-reset]').onclick=()=>shapeGame(board);draw();
}

function squareGame(board){
 const fixed=[8,0,0,0,5,0,0,0,2],lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const note=gameScene(board,'Сиқырлы шаршы · 15','Бос ұяшықтарға 1–9 сандарын қайталамай орналастыр. Әр қатардың, бағанның және екі диагональдың қосындысы 15 болсын.',
 '<div class="magic-grid">'+fixed.map((v,i)=>v?'<b>'+v+'</b>':'<input type="text" maxlength="1" inputmode="numeric" aria-label="'+(Math.floor(i/3)+1)+'-қатар, '+(i%3+1)+'-баған">').join('')+'</div><p data-sums></p><div class="row"><button class="primary" data-check>Тексеру</button><button class="secondary" data-reset>Тазарту</button></div>');
 const cells=[...board.querySelector('.magic-grid').children];
 function values(){return cells.map((c,i)=>fixed[i]||Number(c.value)||0)}
 function sums(v){return lines.map(line=>line.every(i=>v[i])?line.reduce((s,i)=>s+v[i],0):'–')}
 function update(){const a=sums(values());board.querySelector('[data-sums]').textContent='Қатарлар: '+a.slice(0,3).join(' · ')+'   |   Бағандар: '+a.slice(3,6).join(' · ')+'   |   Диагональдар: '+a.slice(6).join(' · ')}
 cells.filter(c=>c.tagName==='INPUT').forEach(c=>c.oninput=()=>{c.value=c.value.replace(/[^1-9]/g,'');note('');update()});
 board.querySelector('[data-check]').onclick=()=>{const v=values();note(v.includes(0)?'Бос ұяшықтарды толтыр.':new Set(v).size!==9?'Әр сан бір рет қана жазылады.':sums(v).every(n=>n===15)?'Дұрыс! Сегіз қосындының бәрі 15.':'Қосындыларды тексер: әрқайсысы 15 болуы керек.')};
 board.querySelector('[data-reset]').onclick=()=>squareGame(board);update();
}
