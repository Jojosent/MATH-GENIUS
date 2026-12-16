const showTopicList = topics;
topics = function(){
  showTopicList();
  if(userProfile?.role!=='student')return;
  const panel=document.createElement('section');
  panel.className='progress-panel';
  document.querySelector('.shell .hero').after(panel);
  loadProgress(panel,grade);
};

async function loadProgress(panel,selectedGrade){
  panel.innerHTML='<h2>Менің нәтижелерім</h2><p role="status">Нәтижелер жүктелуде…</p>';
  try{
    const rows=await api('progress',{grade:selectedGrade});
    const scores=new Map(rows.map(({index,score})=>[index,score]));
    renderProgress(panel,lessons[selectedGrade],scores,0);
  }catch{
    panel.innerHTML='<h2>Менің нәтижелерім</h2><p>Нәтижелер жүктелмеді.</p><button class="secondary">Қайталау</button>';
    panel.querySelector('button').onclick=()=>loadProgress(panel,selectedGrade);
  }
}

function renderProgress(panel,titles,scores,page){
  const size=8, start=page*size, end=Math.min(start+size,titles.length);
  const chart=titles.slice(start,end).map((title,offset)=>{
    const i=start+offset, score=scores.get(i);
    const [points,total]=String(score||'').split('/').map(Number);
    const percent=total>0?Math.min(100,Math.max(0,100*points/total)):0;
    return '<li><div class="progress-label"><span><b>'+String(i+1).padStart(2,'0')+'</b> '+esc(title)+'</span><strong>'+esc(score??'Тапсырылмады')+'</strong></div><div aria-hidden="true" class="progress-track '+(score?'':'pending')+'"><i style="width:'+percent+'%"></i></div></li>';
  }).join('');
  panel.innerHTML='<header class="progress-heading"><div><h2>Менің нәтижелерім</h2><p>Әр сабақтағы тест балы</p></div><span>'+scores.size+' / '+titles.length+' тест тапсырылды</span></header><ol class="progress-chart">'+chart+'</ol><nav aria-label="Диаграмма беттері"><button class="secondary" '+(page===0?'disabled':'')+'>Алдыңғы</button><span>'+ (start+1)+'–'+end+' сабақ</span><button class="secondary" '+(end===titles.length?'disabled':'')+'>Келесі</button></nav>';
  const [prev,next]=panel.querySelectorAll('nav button');
  prev.onclick=()=>renderProgress(panel,titles,scores,page-1);
  next.onclick=()=>renderProgress(panel,titles,scores,page+1);
}
