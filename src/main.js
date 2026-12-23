import './style.css'
import {createElement, Sun,Sunrise,Sunset,Moon,ChevronDown,Clock3,Box,Grid2X2,Network,Maximize,Minimize,CircleHelp,PanelLeftClose,
  PanelLeftOpen,Tag,Waypoints,Scan,Plus,Minus, Warehouse,Package,FlaskConical,Wrench,
  ShoppingCart,UsersRound,Landmark,Monitor,Presentation,ChevronLeft,ChevronRight,X,ArrowLeft,MoveUpRight,
  Layers,Pause,Play,Building2,Map as MapIcon,Truck,LocateFixed,FastForward,ChevronRight as Next} from 'lucide'
import {departments,executives,management,reportingPath,spaces,mezzanine,meetingRoom,meetingSeats} from './departments'
import {languages,translator} from './i18n'
import {viewport} from './view.jsx'
import {inspections} from './production.js'
import {plantViews,valveTags,mixingDrainViews} from './estate.js'
import scadaURL from '../TKN-SCADA-Control-Room.png?inline'
import packingURL from '../Packing Machines.jpeg?inline'
import welcomeURL from '../blender/Welcome.png?inline'
import treatmentReference from '../blender/TreatmentReference.jpeg?inline'

const interiors={1:{title:'packingLine',url:packingURL},2:{title:'controlRoom',url:scadaURL},5:{title:'lobbyView',url:welcomeURL}}
import {clockText,localMinutes,lightAt} from './lighting'
import {freightColors,dispatchAt,mod} from './freight'

const icons={Sun,Sunrise,Sunset,Moon,ChevronDown,Clock3,Box,Grid2X2,Network,Maximize,Minimize,CircleHelp,PanelLeftClose,
  PanelLeftOpen,Tag,Waypoints,Scan,Plus,Minus,Warehouse,Package,FlaskConical,Wrench,
  ShoppingCart,UsersRound,Landmark,Monitor,Presentation,ChevronLeft,ChevronRight,X,ArrowLeft,MoveUpRight,
  Layers,Pause,Play,Building2,Map:MapIcon,Truck,LocateFixed,FastForward,Next}
const $=s=>document.querySelector(s)
const body=document.body, dialog=$('#modal'),detail=$('#detail'),labels=$('#labels')
const compact=matchMedia('(max-width:1000px)')
const mobile=matchMedia('(max-width:760px)')
const valveStates=new Map(valveTags.map(tag=>[tag,true]))
const state={drainOpen:true,floor:0,id:-1,top:false,exploded:false,lines:false,inspect:false,inside:false,estate:false,logistics:true,follow:false}
const codes=Object.keys(freightColors)
let speed=2,simulation=474
let saved
try{saved=localStorage.getItem('tkn.language')}catch{}
let lang=languages.includes(saved)?saved:'EN',t=translator(lang)
let tags=true,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
let collapsed=compact.matches,view,positions,chartRoom=0,role='operators'
const floorKeys=['all','ground','mezzanine','bridge']
const icon=name=>`<i data-icon="${name}"></i>`
const button=(symbol,key,id,pressed)=>`<button class="icon" aria-label="${t(key)}" title="${t(key)}" id="${id}"
  ${pressed===undefined?'':'aria-pressed="'+pressed+'"'}>${icon(symbol)}</button>`
function decorate(){
  document.querySelectorAll('[data-icon]').forEach(node=>{
    const svg=createElement(icons[node.dataset.icon])
    svg.setAttribute('aria-hidden','true')
    node.replaceWith(svg)
  })
}
const clock=$('#clock'),timePanel=$('#timePanel')
const presets={dawn:[360,'Sunrise'],daylight:[720,'Sun'],dusk:[1080,'Sunset'],night:[1320,'Moon']}
let preview=null,minutes=simulation
function showTime(){
  const {phase,daylight,amber}=lightAt(minutes)
  const text=clockText(minutes)
  const live=!state.logistics&&preview===null
  clock.innerHTML=icon(presets[phase][1])+'<time>'+text+'</time>'+icon('ChevronDown')
  clock.title=t('lighting')+' · '+t(state.logistics?'timelapse':live?'localTime':'previewTime')
  clock.setAttribute('aria-label',clock.title+' '+text)
  clock.classList.toggle('manual',!live)
  $('#timeReadout').textContent=text
  $('#timeSlider').value=minutes
  $('#timeSlider').setAttribute('aria-valuetext',text)
  $('#localTime').setAttribute('aria-pressed',live)
  if(state.logistics)updateDispatch()
  for(const el of timePanel.querySelectorAll('[data-minute]')){
    el.setAttribute('aria-pressed',!live&&+el.dataset.minute===minutes)
  }
  body.style.setProperty('--night',1-daylight)
  body.style.setProperty('--sunset',amber)
  body.classList.toggle('morning',minutes<720)
  body.classList.toggle('dark',daylight<.42)
  decorate()
}
function updateTime(value){
  if(state.logistics&&value!==null){view?.seek(value);return}
  if(state.logistics)reset()
  preview=value
  minutes=value??localMinutes()
  showTime()
  view?.setTime(minutes)
}
function initClock(){
  timePanel.innerHTML=`<div class="timeHead"><h2>${t('lighting')}</h2>${button('X','close','closeClock')}</div>
    <div class="timeHead"><output id="timeReadout" for="timeSlider"></output>
    <button id="localTime">${icon('Clock3')}${t('localTime')}</button></div>
    <input id="timeSlider" type="range" min="0" max="1439" step="1" aria-label="${t('previewTime')}">
    <div class="ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    <div class="presets">${Object.entries(presets).map(([name,[value,symbol]])=>
      `<button data-minute="${value}">${icon(symbol)}${t(name)}</button>`).join('')}</div>`
  $('#timeSlider').oninput=e=>updateTime(+e.target.value)
  showTime()
}
function openClock(open){
  timePanel.hidden=!open
  clock.setAttribute('aria-expanded',open)
}
function syncTime(){
  if(!state.logistics && preview===null && localMinutes()!==minutes)updateTime(null)
}
setInterval(syncTime,1000)
document.addEventListener('visibilitychange',syncTime)
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#lighting'))openClock(false)
})
document.addEventListener('focusin',e=>{
  if(!e.target.closest('#lighting'))openClock(false)
})
function controls(){
  $('.toggles').innerHTML=button('Waypoints',state.lines?'hideLines':'showLines','lines',state.lines)
    +button('Layers',state.exploded?'stack':'explode','explode',state.exploded)
    +button(playing?'Pause':'Play',playing?'pause':'play','play')
    +button('Tag',tags?'hideTags':'showTags','tags',tags)
  $('.languages').innerHTML=languages.map(l=>`<button lang="${l}" data-lang="${l}" aria-pressed="${lang===l}">${l}</button>`).join('')
  $('.languages').setAttribute('aria-label',t('language'))
  $('#org').innerHTML=icon('Network')+`<span>${t('org')}</span>`
  $('#org').setAttribute('aria-label',t('org'))
  $('#stage').setAttribute('aria-label',t('model'))
  $('#tools').innerHTML=button('CircleHelp','help','help')+
    (document.fullscreenEnabled?button(document.fullscreenElement?'Minimize':'Maximize',document.fullscreenElement?'exit':'fullscreen','fullscreen'):'')+
    button('Scan','reset','reset')+`<div class="panel">${button('Plus','plus','plus')}${button('Minus','minus','minus')}</div>`
  $('.views').innerHTML=`<button id="perspective" aria-pressed="${!state.top&&!state.estate&&!state.logistics}">${icon('Box')}${t('view')}</button>
    <button id="plan" aria-pressed="${state.top}">${icon('Grid2X2')}${t('top')}</button>
    <button id="estate" aria-pressed="${state.estate}">${icon('Map')}${t('estate')}</button>
    <button id="logistics" aria-pressed="${state.logistics}">${icon('Truck')}${t('logistics')}</button>`
  $('#expand').innerHTML=icon('PanelLeftOpen')
  $('#expand').setAttribute('aria-label',t('expand'))
}
function updateDispatch(){
  if(!$('#dispatch'))return
  $('#simTime').textContent=clockText(minutes)
  for(const code of codes){
    const job=dispatchAt(minutes,code),row=$('[data-trip="'+code+'"]')
    row.classList.toggle('active',job.active)
    row.querySelector('small').textContent=job.active?t(job.stage):t('scheduled')+' '+clockText(job.next)
  }
}
function plantLink(){
  return `<button class="plantLink" data-plant="overview">${icon('Building2')}${t('wastewater')}${icon('ChevronRight')}</button>`
}
function dispatchMenu(){
  $('#menu').innerHTML=`<div id="dispatch">
    <div class="heading"><h2>${t('timelapse')}</h2>${button('PanelLeftClose','collapse','collapse')}</div>
    <div class="playback"><time id="simTime"></time>${button(playing?'Pause':'Play',playing?'pause':'play','simPlay')}</div>
    <div class="rates">${[1,2,4].map(n=>`<button data-rate="${n}" aria-pressed="${speed===n}">${n*60}×</button>`).join('')}</div>
    <div class="haul">${t('city')} → TKN <span>${t('hourly')}</span></div>
    ${codes.map(code=>`${code==='FG'?`<div class="haul">TKN → ${t('cargoPort')} <span>${t('eightHours')}</span></div>`:''}
      <button data-trip="${code}" title="${t('jump')} · ${t(code)}" style="--c:${freightColors[code]}">
        <b>${code}</b><span>${t(code)}<small></small></span>${icon('FastForward')}</button>`).join('')}
    <button id="follow" aria-pressed="${state.follow}">${icon('LocateFixed')}${t('follow')}</button>
    <button id="factoryMenu">${icon('Building2')}${t('all')}${icon('ChevronRight')}</button>
    ${plantLink()}
  </div>`
  updateDispatch()
}
function menu(){
  if(state.logistics)return dispatchMenu()
  if(valveStates.has(state.plant)){
    $('#menu').innerHTML=`<div class="heading"><h2>${t('processValves')}</h2>${button('PanelLeftClose','collapse','collapse')}</div>
      <div id="floors">${valveTags.map(tag=>`<button data-plant="${tag}" aria-pressed="${state.plant===tag}">
        <span>${tag} · ${t(tag)}</span><small class="valveStatus" data-open="${valveStates.get(tag)}">${t(valveStates.get(tag)?'valveOn':'valveOff')}</small></button>`).join('')}</div>
      <button class="plantLink" id="togglePlantValve">${state.plant} · ${t(valveStates.get(state.plant)?'closeDrain':'openDrain')}</button>
      <button class="plantLink" data-plant="overview">${icon('ArrowLeft')}${t('wastewater')}</button>`
    return
  }
  if(state.plant){
    $('#menu').innerHTML=`<div class="heading"><h2>${t('wastewater')}</h2>${button('PanelLeftClose','collapse','collapse')}</div>
      <button class="plantLink" id="treatmentPhoto">${icon('Scan')}${t('treatmentPhoto')}${icon('MoveUpRight')}</button>
      <button class="plantLink" data-plant="${valveTags[0]}">${icon('Waypoints')}${t('processValves')}${icon('MoveUpRight')}</button>
      <div id="floors">${Object.keys(plantViews).map((key,i)=>`<button data-plant="${key}" aria-pressed="${state.plant===key}">
        <b>${i?String(i).padStart(2,'0'):icon('Building2')}</b>${t(key)}${icon('Next')}</button>`).join('')}</div>
      ${state.plant==='drainValve'?'<button class="plantLink" id="toggleDrain">XV-101 · '+t(state.drainOpen?'closeDrain':'openDrain')+'</button>':''}
      <button class="plantLink" id="plantBack">${icon('ArrowLeft')}${t('estate')}</button>`
    return
  }
  $('#menu').innerHTML=`<div class="heading"><h2>${t('levels')}</h2>${button('PanelLeftClose','collapse','collapse')}</div>
    <div id="floors">${floorKeys.map((key,i)=>`<button data-floor="${i}" aria-pressed="${state.floor===i}">
      <b>${i?'L'+i:icon('Building2')}</b><span>${t(key)}</span>${icon('Next')}</button>`).join('')}</div>
    ${plantLink()}
    <div class="sub"><h2>${t('departments')}</h2><small>08</small></div>
    <div id="rooms">${spaces.map(d=>`<button data-room="${d.id}" class="${d===meetingRoom?'shared':''}" style="--c:${d.color}">
      <span class="tile">${icon(d.icon)}</span><span>${t(d.name)}${d===meetingRoom?`<em>${meetingSeats.length} ${t('seatUnit')}</em>`:''}</span><small>L${d.level}</small></button>`).join('')}</div>
    <button id="status" class="${playing?'running':''}"><i></i>${t(playing?'online':'paused')}${icon(playing?'Pause':'Play')}</button>`
}
function node(key){
  return `<button data-role="${key}">${t(key)}</button>`
}
const execChart=()=>`<div class="exec">${node('chairman')}${node('ceo')}<div class="branches">${management.map(({key})=>node(key)).join('')}</div></div>`
function managerLink(d){
  const offset=management.findIndex(group=>group.key===d.reportsTo)-1.5
  return `<div class="elbow" style="width:calc((100% + 5px) * ${Math.abs(offset)/4});transform:scaleX(${Math.sign(offset)})"></div>`
}
const team=()=>`<div class="chain">${node('manager')}${node('assistant')}${node('supervisor')}
    <div class="branches">${['leader','officer','specialist'].map(node).join('')}</div>
    <div class="workers">${node('operators')}${node('staff')}</div></div>`
function highlight(root=dialog.open?dialog:document){
  const path=new Set(reportingPath(departments[chartRoom],role))
  root.querySelectorAll('[data-role]').forEach(el=>{
    el.classList.toggle('inPath',path.has(el.dataset.role))
    el.setAttribute('aria-pressed',String(el.dataset.role===role))
  })
  if(state.lines&&root!==dialog){
    const selected=management.find(group=>group.key===role)
    paths.forEach(path=>path.classList.toggle('muted',!!selected&&path.dataset.parent!==role))
  }
}
function renderDrawer(){
  detail.hidden=state.id===-1
  if(detail.hidden)return
  const d=spaces[state.id]
  if(d===meetingRoom){
    detail.innerHTML=`<div class="heading"><button id="back" data-floor="2">${icon('ArrowLeft')}${t('mezzanine')}</button>${button('X','collapse','collapseDetail')}</div>
      <div class="title" style="--c:${d.color}"><span class="tile">${icon(d.icon)}</span>
      <h2>${t(d.name)}</h2><small>L2</small></div>
      <div class="meetingInfo">${icon('UsersRound')} ${meetingSeats.length} ${t('seatUnit')} <span>${d.width} × ${d.depth} m</span></div>
      <div class="meetingViews"><button id="room3D" aria-pressed="${!state.top}">${icon('Box')}${t('view')}</button>
      <button id="roomPlan" aria-pressed="${state.top}">${icon('Grid2X2')}${t('top')}</button></div>
      <div class="detailFoot neighbors"><button data-room="4">${icon('ChevronLeft')}${t('procurement')}</button>
      <button data-room="6">${t('finance')}${icon('ChevronRight')}</button></div>`
    return
  }
  const photo=interiors[state.id]
  const drainKeys=Object.keys(mixingDrainViews)
  const drainView=d.id===2&&drainKeys.includes(state.equipment)
  const drainOptions=d.id===2?`<optgroup label="${t('drainPiping')}">${drainKeys.map(key=>
    `<option value="${key}" ${state.equipment===key?'selected':''}>${t(key)}</option>`).join('')}</optgroup>`:''
  if(drainView){
    detail.innerHTML=`<div class="heading"><button id="returnMix">${icon('ArrowLeft')}${t('mixing')}</button>${button('X','collapse','collapseDetail')}</div>
      <div class="scroll drainPanel"><h2>${t('drainPiping')}</h2>
      <label class="equipmentView">${icon('Waypoints')}${t('view')}
        <select id="equipmentView"><option value="">${t('overview')}</option>${drainOptions}</select>
      </label>
      <p>${t('drainGuide')}</p>
      ${drainKeys.map((key,i)=>`<button class="plantLink" data-station="${key}" aria-pressed="${state.equipment===key}">
        ${i?'0'+i:icon('Waypoints')} ${t(key)}${icon('ChevronRight')}</button>`).join('')}
      <button class="plantLink" id="toggleDrain">XV-101 · ${t(state.drainOpen?'closeDrain':'openDrain')}</button></div>`
    return
  }
  if(state.inspect){
    detail.innerHTML=`<div class="heading"><button id="returnMix">${icon('ArrowLeft')}${t('mixing')}</button>${button('X','close','exitMixer')}</div>
      <div class="scroll equipment"><h2>${t('vessel')}</h2><strong>6,000 L <span>SUS304</span></strong>
      <div class="mixerMode"><button id="exterior" aria-pressed="${!state.inside}">${t('exterior')}</button>
      <button id="agitator" aria-pressed="${state.inside&&!state.spraying}">${t('agitator')}</button>
      <button id="sprayBalls" aria-pressed="${!!state.spraying}">${t('sprayBalls')}</button></div>
      <p>${t(state.spraying?'sprayInfo':state.inside?'mixerInside':'mixerSkin')}</p>
      <dl>${[['diameter','1.80 m'],['straightHeight','2.50 m'],['thermalGap','50 mm']].map(([k,v])=>
          `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <button id="mixerPlay">${icon(playing?'Pause':'Play')}${t(playing?'pause':'play')}</button></div>`
    return
  }
  detail.innerHTML=`<div class="heading"><button id="back">${icon('ArrowLeft')}${t('departments')}</button>${button('X','collapse','collapseDetail')}</div>
    <div class="title" style="--c:${d.color}"><span class="tile">${icon(d.icon)}</span>
    <h2>${t(d.teamName)}</h2><small>L${d.level}</small></div>
    ${photo?`<button id="interior" aria-haspopup="dialog"><img alt="">${t(photo.title)}${icon('MoveUpRight')}</button>
      <label class="equipmentView">${icon('Box')}${t('view')}
        <select id="equipmentView"><option value="">${t('overview')}</option>
          ${inspections[d.id].map(([key],i)=>`<option value="${key}" ${state.equipment===key?'selected':''}>${d.id===1&&i<5?'0'+(i+1)+' · ':''}${t(key)}</option>`).join('')}
          ${drainOptions}
        </select>
      </label>`:''}
    ${d.id===2?`<button data-station="cip">${icon('Box')}${t('cip')}${icon('MoveUpRight')}</button>
      <button class="plantLink" data-station="spraySupply">${icon('Waypoints')}${t('spraySupply')}${icon('MoveUpRight')}</button>
      <button class="plantLink" data-station="drainRoute">${icon('Waypoints')}${t('drainPiping')}${icon('MoveUpRight')}</button>
      <button id="inspectMixer">${icon('FlaskConical')}${t('inspectMixer')} · 6,000 L ${icon('MoveUpRight')}</button>`:''}
    <div class="scroll">${execChart()}${managerLink(d)}${team()}<p>${t('choose')}</p></div>
    <div class="detailFoot">${button('ChevronLeft','prev','prev')}<button id="fullChart">${icon('Network')}${t('chart')}</button>${button('ChevronRight','next','next')}</div>`
  if(photo)$('#interior img').src=photo.url
}
function modal(type,title,content){
  dialog.className=type
  dialog.innerHTML=`<div class="heading"><h2>${t(title)}</h2>${button('X','close','close')}</div>${content}`
  decorate();highlight(dialog)
  if(!dialog.open)dialog.showModal()
}
function org(){
  const d=departments[chartRoom]
  const cards=management.map(({key,teams})=>`<div class="reports" style="--count:${teams.length}" role="group" aria-label="${t('reportsTo')} ${t(key)}">
    ${teams.map(a=>`<button style="--c:${a.color}" data-dept="${a.id}" aria-pressed="${a===d}">${icon(a.icon)}${t(a.teamName)}<small>${t('manager')}<span> · ${t(key)}</span></small></button>`).join('')}
  </div>`).join('')
  modal('chart','chart',`${execChart()}
    <div class="managers">${cards}</div>
    <div class="branchDetail"><button id="visit">${t(d.teamName)}${icon('MoveUpRight')}</button><div class="reportingTo">${t('reportsTo')} <b>${t(d.reportsTo)}</b></div>${team()}</div><p>${t('choose')}</p>`)
}
function help(){
  modal('help','help',`<p>${t('instructions')}</p><dl>
    <dt>${t('departments')}</dt><dd>1 – 8</dd>
    <dt>${t('meeting')}</dt><dd>9</dd>
    <dt>${t('plus')} / ${t('minus')}</dt><dd>+ / −</dd>
    <dt>${t('reset')}</dt><dd>Home</dd>
    <dt>${t('all')}</dt><dd>Esc</dd></dl><p>${t(state.logistics?'freightHelp':'timeHelp')}</p><p>${t('about')}</p>`)
}
let markers=[],paths=[]
function renderLabels(){
  if(state.logistics){
    labels.innerHTML=codes.map(code=>`<button class="marker freight" data-track="${code}" style="--c:${freightColors[code]}" aria-label="${t('follow')} · ${t(code)}">${icon('Truck')}${code}</button>`).join('')
    markers=[...labels.children]
    return
  }
  if(state.plant||state.estate){
    labels.innerHTML=state.plant?'':`<button class="marker" data-floor="0"><i></i><strong>TKN Beverage Factory</strong></button>
      <button class="marker" data-plant="overview" style="--c:#008b89"><i></i><strong>${t('wastewater')}</strong></button>`
    markers=[...labels.children]
    return
  }
  labels.innerHTML=`<svg id="links" aria-hidden="true"></svg><div id="leaders">${execChart()}</div>`+
    [...spaces.map(d=>d.name),'bridge',...executives].map((key,i)=>{
      const d=spaces[i],boss=state.lines&&d?.reportsTo
      const title=t(boss?d.teamName:key)
      const label=boss?`${title} ${t('manager')}, ${t('reportsTo')} ${t(boss)}`:title
      return `<button class="marker" ${d?'data-room="'+i+'"':key==='bridge'?'data-floor="3"':'data-exec="'+key+'"'}
        style="--c:${d?.color??'#0f2b46'}" aria-label="${label}"><i></i><span><strong>${title}</strong>${boss?`<small>${t('manager')} · ${t(boss)}</small>`:''}</span></button>`
    }).join('')
  markers=[...labels.querySelectorAll('.marker')]
  paths=departments.map(d=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path')
    path.dataset.parent=d.reportsTo
    $('#links').append(path);return path
  })
}
// Spread crowded mezzanine badges horizontally in camera order. Their pins
// stay on the projected rooms even when the labels are wider than the rooms.
function mezzanineLabels(points,dims,width,height,gap){
  const row=new Map()
  if(state.plant||state.top||state.lines||state.estate||state.logistics||state.id>=0)return row
  const rooms=mezzanine.map(d=>d.id).filter(i=>{
    const p=points[i]
    return p&&p[0]>=0&&p[0]<=width&&p[1]>=gap&&p[1]<=height+gap
  }).sort((a,b)=>points[a][0]-points[b][0])
  if(rooms.length<2)return row
  if(!rooms.some((i,k)=>{
    if(!k)return false
    const j=rooms[k-1]
    return points[i][0]-points[j][0]<dims[i][0]+dims[j][0]+6&&
      Math.abs(points[i][1]-points[j][1])<dims[i][1]+6
  }))return row
  const left=points[rooms[0]][0],right=points[rooms.at(-1)][0]
  const spacing=6*(rooms.length-1)
  const naturalWidth=rooms.reduce((sum,i)=>sum+2*dims[i][0],0)
  const scale=Math.min(1,(width-8-spacing)/naturalWidth)
  const span=naturalWidth*scale+spacing
  let cursor=Math.max(4,Math.min(width-span-4,(left+right-span)/2))
  for(const i of rooms){
    const [mw,mh]=dims[i]
    row.set(i,[cursor+mw*scale,Math.max(mh+6,points[i][1]-gap),mw*scale,scale])
    cursor+=2*mw*scale+6
  }
  return row
}
function position(points,hover){
  if(!points){
    markers.forEach((m,i)=>m.classList.toggle('hot',i===hover))
    return
  }
  positions=points
  const width=labels.clientWidth,height=labels.clientHeight
  const origins={}
  let sy=0
  if(state.lines){
    const box=labels.getBoundingClientRect()
    for(const el of labels.querySelectorAll('#leaders .branches button')){
      const r=el.getBoundingClientRect()
      origins[el.dataset.role]=r.left+r.width/2-box.left
      sy=r.bottom-box.top
    }
  }
  const dims=markers.map(el=>[el.offsetWidth/2,el.offsetHeight])
  const gap=mobile.matches?15:21
  const row=mezzanineLabels(points,dims,width,height,gap)
  const occupied=[...row.values()]
  markers.forEach((m,i)=>{
    let [x,y,below]=points[i]||[-1,-1]
    const [mw,mh]=dims[i]
    below=state.logistics&&below&&y+gap+mh<height
    m.classList.toggle('below',!!below)
    y+=below?gap+mh:-gap
    const hr=spaces[i]?.name==='hr'&&!state.lines&&!state.logistics&&!state.estate
    const pinX=x
    let scale=1
    let hide=!points[i]||x<0||x>width||y>height||y<0||(i===spaces.length&&(state.floor===3||state.lines))||(state.lines&&i===meetingRoom.id)
    if(row.has(i)){
      [x,y,,scale]=row.get(i)
    }else if(!hide){
      x=Math.min(width-mw-4,Math.max(mw+4,x))
      y=Math.max(mh+6,y,state.lines?sy+mh+15:0)
      // Keep lower-floor badges clear of the mezzanine pin tips.
      if(spaces[i]?.level===1)for(const room of row.keys()){
        const [px,py]=points[room]
        if(Math.abs(x-px)<mw+5&&y>=py-5&&y-mh<py+4)y=py+mh+4
      }
      for(let n=0;n<10;n++){
        const hit=occupied.find(([a,b,c])=>Math.abs(x-a)<mw+c+5&&Math.abs(y-b)<mh+5)
        if(!hit)break
        if(row.size&&i===spaces.length&&hit[1]>=2*mh+12){
          y=hit[1]-mh-6
          continue
        }
        // Leave the cabinet pin in place when Mixing crowds the HR label.
        if(hr&&hit[0]-hit[2]-2*mw-6>=4){
          x=hit[0]-hit[2]-mw-6
          continue
        }
        y=hit[1]+mh+6
      }
      occupied.push([x,y,mw])
    }
    m.style.visibility=hide?'hidden':'visible'
    if(spaces[i]?.name==='hr'||spaces[i]?.level===2){
      const dx=(hr||row.has(i))&&!hide?(pinX-x)/scale:0
      const dy=mobile.matches?12:17
      m.style.setProperty('--pin-offset',dx+'px')
      m.style.setProperty('--stem-length',Math.hypot(dx,dy)+'px')
      m.style.setProperty('--stem-rotation',-Math.atan2(dx,dy)+'rad')
    }
    m.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`+(scale<1?` scaleX(${scale})`:'')
    if(state.lines&&i<departments.length){
      const sx=origins[departments[i].reportsTo]
      paths[i].style.display=hide?'none':''
      const end=y-mh+2,mid=sy+Math.max(11,(end-sy)*.42)
      paths[i].setAttribute('d',`M${sx},${sy} C${sx},${mid} ${x},${mid-14} ${x},${end}`)
    }
  })
}
function layout(){
  if(state.floor||state.lines||state.exploded||state.estate||state.logistics)state.plant=null
  if(state.floor||state.top||state.lines||state.exploded||state.estate)state.logistics=false
  if(!state.logistics)state.follow=false
  if(body.classList.contains('logistics')!==state.logistics){
    body.classList.toggle('logistics',state.logistics)
    minutes=state.logistics?simulation:preview??localMinutes()
    showTime()
    view?.setTime(minutes)
  }
  if(state.id!==2)state.inspect=false
  if(!state.inspect)state.spraying=false
  if(state.id<0||state.inspect)state.equipment=''
  if(state.floor||state.top||state.lines||state.exploded)state.estate=false
  body.classList.toggle('collapsed',collapsed)
  body.classList.toggle('focused',state.id!==-1)
  body.classList.toggle('hierarchy',state.lines)
  body.classList.toggle('noTags',!tags)
}
function render(fly=false,instant=false){
  layout();controls();menu();renderDrawer();renderLabels();decorate();highlight()
  if(positions)position(positions)
  if(fly)view?.fly(state,instant)
}
function choose(id){
  if(id<0)return floor(0)
  if(departments[id])chartRoom=id
  role='operators'
  Object.assign(state,{id,floor:spaces[id].level,lines:false,exploded:false,inspect:false,equipment:''})
  collapsed=false;render(true)
}
function floor(n,estate=false,plant=null){
  Object.assign(state,{id:-1,floor:n,lines:false,exploded:false,estate,logistics:false,plant})
  collapsed=compact.matches;render(true)
}
function reset(){state.top=false;floor(0)}
function showPlant(key='overview'){state.top=false;floor(0,false,key)}
function language(l){
  lang=l;t=translator(lang);document.documentElement.lang=lang
  try{localStorage.setItem('tkn.language',l)}catch{}
  initClock();view?.translate(t);render()
}
function togglePlay(){playing=!playing;view?.play(playing);render()}
function showInterior(inside,spraying=false){
  const reframe=state.spraying!==spraying
  Object.assign(state,{inside,spraying})
  if(reframe){state.top=false;render(true)}
  else view.cutaway(inside)
  renderDrawer();decorate()
  $(spraying?'#sprayBalls':inside?'#agitator':'#exterior').focus({preventScroll:true})
}
const actions={
  treatmentPhoto(){
    modal('interiorPhoto','treatmentPhoto','<img>')
    const image=dialog.querySelector('img')
    image.alt=t('wastewater')
    image.src=treatmentReference
  },
  interior(){
    const {title,url}=interiors[state.id]
    if(state.id===1){
      // Percent bounds include each hanging sign and the machine below it.
      const bounds=[[13,27,13,32],[28,33,12,31],[42,38,13,32],[57,44,14,32],[72,44,20,33]]
      const targets=bounds.map(([x,y,w,h],i)=>{
        const [key]=inspections[1][i]
        const name=`0${i+1} · ${t(key)} · ${t('view')}`
        return `<button data-station="${key}" title="${name}" aria-label="${name}"
          style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`
      }).join('')
      modal('interiorPhoto packingPhoto',title,`<div class="stationMap"><img>${targets}</div>
        <div class="packingActions"><span>${t('selectStation')}</span><button data-station="">${icon('Box')}${t('view')}</button></div>`)
    }else modal('interiorPhoto',title,'<img>')
    const photo=dialog.querySelector('img')
    photo.alt=t(title)
    photo.src=url
  },
  inspectMixer(){Object.assign(state,{inspect:true,inside:false,top:false});render(true)},
  returnMix:()=>choose(2),exitMixer:()=>choose(2),
  exterior:()=>showInterior(false),agitator:()=>showInterior(true),sprayBalls:()=>showInterior(true,true),
  clock:()=>openClock(timePanel.hidden),
  closeClock(){openClock(false);clock.focus()},
  localTime:()=>updateTime(null),
  collapse(){collapsed=true;layout()},collapseDetail(){collapsed=true;layout()},expand(){collapsed=false;layout()},
  lines(){
    Object.assign(state,{lines:!state.lines,id:-1,floor:0})
    if(state.lines)role='ceo'
    collapsed=compact.matches
    render(true)
  },
  explode(){
    Object.assign(state,{exploded:!state.exploded,id:-1,floor:0})
    collapsed=compact.matches;render(true)
  },
  play:togglePlay,status:togglePlay,mixerPlay:togglePlay,simPlay:togglePlay,
  tags(){tags=!tags;layout();controls();decorate();if(positions)position(positions)},
  perspective(){state.top=false;state.estate=false;state.logistics=false;render(true)},plan(){state.top=true;render(true)},
  estate(){state.top=false;floor(0,true)},
  togglePlantValve(){
    const tag=state.plant,open=!valveStates.get(tag)
    valveStates.set(tag,open)
    view.setPlantValve(tag,open)
    menu();decorate()
    $('#togglePlantValve').focus({preventScroll:true})
  },
  toggleDrain(){
    state.drainOpen=!state.drainOpen
    view.setDrainOpen(state.drainOpen)
    $('#toggleDrain').textContent='XV-101 · '+t(state.drainOpen?'closeDrain':'openDrain')
  },
  plantBack(){actions.estate()},
  logistics(){
    Object.assign(state,{id:-1,floor:0,top:false,lines:false,exploded:false,estate:false,logistics:true,follow:false})
    collapsed=mobile.matches
    render(true)
  },
  follow(){state.follow=!state.follow;view?.track(null);render(true)},
  factoryMenu:reset,
  reset,plus:()=>view?.zoomBy(1.22),minus:()=>view?.zoomBy(1/1.22),
  fullscreen:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),
  roomPlan(){actions.plan()},room3D(){actions.perspective()},
  org(){if(departments[state.id])chartRoom=state.id;role='operators';org()},
  fullChart(){chartRoom=state.id;org()},close:()=>dialog.close(),help,
  visit(){dialog.close();choose(chartRoom)},
  prev:()=>choose((state.id+7)%8),next:()=>choose((state.id+1)%8),
  back:()=>floor(0)
}
function focusEquipment(key){
  const route=state.id===2&&(mixingDrainViews[state.equipment]||mixingDrainViews[key])
  state.equipment=key
  state.top=false
  if(route)return render(true)
  $('#equipmentView').value=key
  controls();decorate();view?.fly(state)
}
detail.addEventListener('change',e=>{
  if(e.target.id==='equipmentView')focusEquipment(e.target.value)
})
document.addEventListener('click',e=>{
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }
  const el=e.target.closest('button')
  if(!el)return
  const ds=el.dataset
  if(ds.plant)return showPlant(ds.plant)
  if(ds.station!==undefined){
    dialog.close()
    focusEquipment(ds.station)
    return
  }
  if(ds.rate){speed=+ds.rate;view?.rate(speed);menu();decorate();return}
  if(ds.track){view?.track(ds.track);state.follow=true;render(true);return}
  if(ds.trip){
    const job=dispatchAt(minutes,ds.trip)
    view?.seek(mod(job.next-(ds.trip==='FG'?6:3),1440))
    return
  }
  if(ds.minute!==undefined)return updateTime(+ds.minute)
  if(ds.room!==undefined)return choose(+ds.room)
  if(ds.floor!==undefined)return floor(+ds.floor)
  if(ds.lang)return language(ds.lang)
  if(ds.role||ds.exec){
    role=ds.role||ds.exec
    const group=management.find(group=>group.key===role)
    if(ds.exec||(dialog.open&&group&&departments[chartRoom].reportsTo!==role)){
      if(group&&departments[chartRoom].reportsTo!==role)chartRoom=group.teams[0].id
      org()
      dialog.querySelector(`[data-role="${role}"]`).focus({preventScroll:true})
    }else highlight()
    return
  }
  if(ds.dept!==undefined){
    chartRoom=+ds.dept;role='operators';org()
    dialog.querySelector('[data-dept][aria-pressed="true"]').focus({preventScroll:true})
    return
  }
  actions[el.id]?.()
})
dialog.addEventListener('close',()=>{
  if(departments[state.id])chartRoom=state.id
  role=state.lines?'ceo':'operators'
  highlight()
})
document.addEventListener('fullscreenchange',()=>{controls();decorate()})
window.addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Escape'&&!timePanel.hidden){actions.closeClock();return}
  if(e.target.id==='timeSlider')return
  if(e.key==='Escape'&&state.id===1&&state.equipment)return focusEquipment('')
  if(e.key==='Escape')state.inspect||state.equipment?choose(state.id):floor(0)
  if(e.key==='Home')reset()
  if(e.key==='+'||e.key==='=')actions.plus()
  if(e.key==='-')actions.minus()
  if(/^[1-9]$/.test(e.key))choose(+e.key-1)
})
compact.onchange=()=>{collapsed=compact.matches&&state.id===-1;layout()}
$('#loading').textContent=t('loading')
language(lang)
viewport($('#stage'),{
  onPlant:showPlant,
  onInterior:actions.interior,
  onEquipment:focusEquipment,
  onMinute(value){simulation=minutes=value;showTime()},
  onSelect:choose,onMove:position,error:()=>t('error'),
  onRotate(){state.top=false;controls();if(state.id===meetingRoom.id)renderDrawer();decorate()},
  ready(api){
    view=api;view.translate(t);view.play(playing);view.setTime(minutes)
    render(true,true)
    $('#loading')?.remove()
    document.fonts.ready.then(()=>positions&&position(positions))
  }
})
