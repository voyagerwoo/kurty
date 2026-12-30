const $ = selector => document.querySelector(selector)
const main = $('main')
const key = 'kurty.logbook.mvp1'
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const primary = (label,id) => '<button class="primary" id="'+id+'">'+label+icon('arrow')+'</button>'
const segmenter = new Intl.Segmenter('ko')
const lengthOf = s => [...segmenter.segment(s.trim())].length
let state, timer, screen, warning, busy = false
function notify(msg) {
  $('#notice').textContent=msg
  clearTimeout(warning)
  warning=setTimeout(()=>$('#notice').textContent='',4000)
}
let memoryOnly = false
function read() {
  if(memoryOnly)return state
  try {return JSON.parse(localStorage.getItem(key))}
  catch {memoryOnly=true;notify('저장 공간을 사용할 수 없어 이 탭에서만 읽을 수 있어요.')}
}
function save() {
  if(memoryOnly)return
  try {
    const existing=read()
    if(existing?.id===state.id && existing.requested) state.requested=true
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    memoryOnly=true
    notify('저장 공간을 사용할 수 없어 이 탭에서만 기록돼요.')
  }
}
state=read()
history.scrollRestoration='manual'
function route(place,replace=false) {
  const entry={place,id:state?.id}
  if(replace) history.replaceState(entry,'')
  else history.pushState(entry,'')
  render(place)
}
window.onpopstate=({state:entry})=>render(state && entry?.id===state.id ? entry.place : 'home')
$('#home').onclick=()=>{if(screen!=='home') route('home')}
$('#guide').onclick=()=>{
  $('#reset').hidden=!state
  $('dialog').showModal()
}
$('#close').onclick=()=>$('dialog').close()
$('#reset').onclick=()=>{
  if(!confirm('이 브라우저의 별명, 읽던 위치와 6화 요청 기록을 지울까요?'))return
  try{localStorage.removeItem(key)}catch{}
  state=null
  $('dialog').close()
  route('home',true)
}
window.addEventListener('storage',evt=>{
  if(evt.key!==key)return
  const fresh=read()
  if(fresh?.id!==state?.id){state=fresh;route('home',true)}
  else if(fresh?.requested && state){state.requested=true;if(screen===5) requestPanel()}
})
function render(place){
  clearTimeout(timer)
  screen=place
  busy=false
  document.body.classList.toggle('reading',typeof place==='number')
  document.body.prepend($('#plate'))
  main.replaceChildren()
  window.scrollTo(0,0)
  if(!state) return landing()
  if(state.ready>Date.now() || place==='wait'){waiting();main.prepend($('#plate'));return}
  if(typeof place==='number') return reader(place)
  resume()
  main.prepend($("#plate"))
}
function select(first,values){
  return '<select><option value="">'+first+'</option>'+values.map(v=>'<option>'+v+'</option>').join('')+'</select>'
}
const mbti=select('모름','ISTJ ISFJ INFJ INTJ ISTP ISFP INFP INTP ESTP ESFP ENFP ENTP ESTJ ESFJ ENFJ ENTJ'.split(' '))
const relations=select('자동 설정',['소꿉친구','라이벌','생명의 은인','옛 원수'])
function landing(){
  main.innerHTML=`<div class="kicker">해양 모험 &nbsp; · &nbsp; 1~5화 무료</div>
    <h1>내가 해적왕이<br>된다면<span>?</span></h1>
    <p class="sub">“<b id="nickname"></b>선장, 배를 넘기실 겁니까?”</p>
    <form novalidate>
    <label for="captain">선장의 별명</label>
    <div class="field">${icon('pencil')}<input id="captain" placeholder="예) 노을" required autocomplete="off" aria-describedby="error"><span class="counter">0 / 12</span></div>
    <div role="alert" id="error" class="error" hidden></div>
    ${primary('1화 읽기','start')}
    <button type="button" id="toggle"  aria-controls="extra" aria-expanded="false">${icon('people')}<span>친구와 내 MBTI 설정 <small>(선택)</small></span>${icon('down')}</button>
    <div id="extra" hidden>
      <label>내 MBTI${mbti}</label>
      <div id="friends"></div>
      <button id="add" type="button">＋ 친구 추가 (0/3)</button>
      <p id="limit" hidden>친구는 3명까지 함께할 수 있어요.</p>
      <small>비워 둔 설정은 커티가 정해요.</small>
    </div>
    <small id="same" hidden>같은 별명은 이야기에서 직책으로 구분해요.</small>
    
    <div class="hint">${icon('mark')}${memoryOnly?'이 탭을 닫으면 기록이 사라져요.':'가입 없이 이 브라우저에서 이어 읽어요.'}</div>
    </form>`
  $('form').before($('#plate'))
  const captain=$('#captain'), extra=$('#extra'), friends=$('#friends')
  const cards=()=>[...friends.children]
  const crew=()=>cards().map(card=>({
    name:card.querySelector('input').value.trim(),
    relation:card.querySelector('select').value,
    type:card.querySelectorAll('select')[1].value
  })).filter(p=>p.name||p.relation||p.type)
  function update(){
    const n=cards().length
    cards().forEach((el,i)=>el.querySelector('strong').textContent='친구 '+(i+1))
    $('#add').hidden=n===3
    $('#limit').hidden=n!==3
    $('#add').textContent='＋ 친구 추가 ('+n+'/3)'
    const people=crew()
    const names=[captain.value.trim(),...people.map(p=>p.name)].filter(Boolean)
    $('#same').hidden=new Set(names).size===names.length
    $('#toggle span').innerHTML=extra.hidden && people.length ? '친구 '+people.length+'명 설정됨 · 수정':'친구와 내 MBTI 설정 <small>(선택)</small>'
    $('#nickname').textContent=lengthOf(captain.value)<=12 && captain.value.trim()?captain.value.trim()+' ':''
    $('.counter').textContent=lengthOf(captain.value)+' / 12'
    $('#error').hidden=true
    cards().forEach(el=>el.querySelector('.error').hidden=true)
  }
  $('form').oninput=update
  $('#toggle').onclick=()=>{
    extra.hidden=!extra.hidden
    $('#toggle').setAttribute('aria-expanded',!extra.hidden)
    update()
    if(!extra.hidden)extra.scrollIntoView({block:'nearest'})
  }
  $('#add').onclick=()=>{
    if(cards().length>=3)return
    const el=document.createElement('div')
    el.className='friend'
    el.innerHTML=`<div class="row"><strong></strong><button type="button">삭제</button></div>
      <label>별명<input placeholder="예) 모래" autocomplete="off"></label>
      <div class="error" role="alert" hidden></div>
      <div class="row"><label>관계${relations}</label><label>MBTI${mbti}</label></div>`
    el.querySelector('button').onclick=()=>{el.remove();update()}
    friends.append(el)
    update()
    el.scrollIntoView({block:'nearest'})
  }
  let composing=false
  $('form').oncompositionstart=()=>composing=true
  $('form').oncompositionend=()=>composing=false
  $('form').onsubmit=e=>{
    e.preventDefault()
    if(composing||busy)return
    for(const field of document.querySelectorAll('input')){
      const size=lengthOf(field.value)
      if(size>12||(!size && field===captain)){
        if(field!==captain && extra.hidden)$('#toggle').click()
        const err=field===captain?$('#error'):field.closest('.friend').querySelector('.error')
        err.textContent=size?'별명은 12자까지 쓸 수 있어요.':'선장 별명을 입력해 주세요.'
        err.hidden=false
        field.focus()
        return
      }
    }
    busy=true
    $('#start').disabled=true
    state={id:Date.now(),name:captain.value.trim(),type:$('#extra select').value,crew:crew(),ready:Date.now()+1600,positions:{},current:1}
    save()
    route('wait',true)
  }
}
function waiting(){
  main.innerHTML=`<section class="resume">${icon('star')}<h2>${esc(state.name)} 선장,<br>출항을 준비하고 있어요.</h2><p role="status">1화를 준비하고 있어요.</p></section>`
  $('.resume svg').classList.add('spin')
  timer=setTimeout(()=>route(1,true),Math.max(0,state.ready-Date.now()))
}
function resume(){
  const n=state.current
  const end=n===5 && state.positions[5]?.end
  main.innerHTML=`<section class="resume"><div class="kicker">내가 해적왕이 된다면?</div>
    <h2>${esc(state.name)} 선장의 이야기</h2>
    <p>${end?(state.requested?'6화 요청이 접수됐어요.':'5화까지 모두 읽었어요.'):n+'화를 읽고 있었어요.'}</p>
    ${primary(end?'5화 끝으로 돌아가기':n+'화 이어 읽기','continue')}
    <button class="again">1화부터 다시 읽기</button></section>`
  $('#continue').onclick=()=>route(n)
  $('.again').onclick=restart
}
function restart(){state.positions={};route(1)}
function remember(){
  if(!state||typeof screen!=='number'||!$('article'))return
  const lines=[...document.querySelectorAll('article p')]
  const top=lines.findLastIndex(el=>el.getBoundingClientRect().top<=76)
  const end=window.scrollY+innerHeight>=document.documentElement.scrollHeight-4
  state.positions[screen]={top,offset:top<0?window.scrollY:lines[top].getBoundingClientRect().top,end}
  state.current=screen
  $('progress').value=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)
  save()
}
window.addEventListener('scroll',remember,{passive:true})
window.addEventListener('pagehide',remember)
function reader(n){
  const [title,body]=story(state)[n-1]
  const pos=state.positions[n]
  main.innerHTML=`<progress max="1" aria-label="읽은 위치"></progress>
    <div class="kicker">${n}화 / 총 5화</div><h2 tabindex="-1">${title}</h2>
    <article>${body.split('\n\n').map(p=>'<p>'+esc(p)+'</p>').join('')}</article>
    <div class="end">${n}화 끝</div>
    <footer aria-live="polite">${n<5?primary((n+1)+'화 읽기','next'):''}</footer>
    <nav>${n>1?'<button id="prev">‹ 이전 화</button>':''}${n===5?'<button id="again">1화부터 다시 읽기</button>':''}</nav>`
  if(n===5){
    requestPanel()
    $('#again').onclick=restart
  } else $('#next').onclick=()=>{delete state.positions[n+1];route(n+1)}
  if(n>1)$('#prev').onclick=()=>route(n-1)
  $('h2').focus({preventScroll:true})
  if(pos?.end)window.scrollTo(0,document.documentElement.scrollHeight)
  else if(pos)window.scrollTo(0,pos.top<0?pos.offset:document.querySelectorAll('article p')[pos.top].getBoundingClientRect().top-pos.offset)
  remember()
}
function requestPanel(){
  if(state.requested){
    $('footer').innerHTML='<h3><em>✓ 6화 요청이 접수됐어요.</em></h3><p>다음 이야기를 기다려 주셔서 고마워요.<br>6화는 아직 준비 중입니다</p>'
    return
  }
  $('footer').innerHTML='<h3>6화는 아직 준비 중입니다</h3><p>다음 이야기를 읽고 싶다면<br>커티에 요청을 남겨 주세요.</p>'+primary('6화 요청하기','request')+'<small>체험용 요청은 '+(memoryOnly?'현재 탭에서만 기록돼요.':'이 브라우저에만 저장돼요.')+'</small>'
  $('#request').onclick=e=>{
    e.currentTarget.disabled=true
    e.currentTarget.textContent='요청 보내는 중…'
    state.requested=true
    save()
    timer=setTimeout(()=>{requestPanel();window.scrollTo(0,document.documentElement.scrollHeight);remember()},450)
  }
}
const reload=performance.getEntriesByType('navigation')[0]?.type==='reload'
route(reload && state?.id===history.state?.id && history.state?.place || 'home',true)
