import React, { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { collection, doc, getDoc, getDocs, query, where, updateDoc, setDoc } from 'firebase/firestore'
import { db, EPISODE_ID, firebaseReady } from './firebase.js'

const groups = [
  { title:'사전 플레이 안내', base:'flow00_beforePlay', items:['bp1','bp2','bp3','bp4','bp5','bp6','bp7','bp8'] },
  { title:'인트로', base:'flow01_intro', items:['op','pr1','pr2','start'] },
  { title:'게임 규칙', base:'flow02_gameRule', items:['htp1','htp2','htp3','warning1','warning2'] },
  { title:'지도', base:'flow03_map', items:['mapAll','mapChangdeokgung','mapBukchon','mapSsamjigil'] },
  { title:'위치 단서', base:'flow04_location', dynamic:true },
  { title:'퀴즈', base:'flow05_quiz', dynamic:true },
  { title:'정답', base:'flow06_answer', items:Array.from({length:19},(_,i)=>`a${i+1}`) },
  { title:'힌트', base:'flow07_clue', items:Array.from({length:19},(_,i)=>`c${i+1}`) },
  { title:'선택', base:'Flow08_choice', items:['ch1','ed1','ed2','ed3'] },
  { title:'엔딩', base:'Flow09_afterEnd', items:['crd1','ep1','grd'] },
  { title:'리뷰 노트', base:'Flow10_reviewNote', items:['crdN','note','notek1','notek2','notek3','notek4','notek5','notek6','noted1','noted2','noted3','noted4','noted5','noted6','notep1','notep2','notep3','notep4','notep5','notep6','epN',...Array.from({length:19},(_,i)=>`a${i+1}`),'mapAll','mapChangdeokgung','mapBukchon','mapSsamjigil'] }
]
const pathFor = (base, item) => `/${base}/${item}`
const knownPlaces = [
  {name:'박대기-1', path:'/flow04_location/l1', quiz:'Q1', note:'첫 번째 현장 단서'},
  {name:'창덕궁', path:'/flow03_map/mapChangdeokgung', note:'궁궐 구역'},
  {name:'북촌한옥마을', path:'/flow03_map/mapBukchon', note:'한옥 구역'},
  {name:'쌈지길', path:'/flow03_map/mapSsamjigil', note:'인사동 구역'}
]

function Shell({children}) {
  const loc = useLocation()
  return <div className="shell">
    <header><Link to="/" className="brand">EP01 <small>CASE FILE</small></Link><span className="route">{loc.pathname}</span></header>
    <main>{children}</main>
    <footer>EP01 · 플레이 진행 정보는 이 브라우저에 저장됩니다.</footer>
  </div>
}
function Page({title, description, children, next, back}) {
  const nav = useNavigate()
  return <section className="panel">
    <div className="eyebrow">EPISODE 01</div>
    <h1>{title}</h1>
    {description && <p className="lead">{description}</p>}
    {children}
    <div className="actions">
      {back && <button className="secondary" onClick={()=>nav(back)}>이전</button>}
      {next && <button onClick={()=>nav(next)}>다음</button>}
    </div>
  </section>
}
function Home() {
  return <Page title="사건 파일 EP01" description="플레이를 시작하거나 원하는 화면으로 이동하세요." next="/flow00_beforePlay/bp1">
    <div className="notice">원본 번들에서 확인된 페이지 경로를 기준으로 화면 구조를 먼저 복원한 개발용 버전입니다.</div>
    <h2>주요 기능</h2>
    <div className="tiles">
      <Link to="/flow00_beforePlay/bp1">사전 안내 시작</Link>
      <Link to="/flow03_map/mapAll">전체 지도</Link>
      <Link to="/Flow10_reviewNote/note">리뷰 노트</Link>
    </div>
    <details><summary>전체 화면 목록</summary>{groups.map(g=><div className="group" key={g.base}><b>{g.title}</b><div className="chips">{(g.items||[]).map(x=><Link key={x} to={pathFor(g.base,x)}>{x}</Link>)}</div></div>)}</details>
  </Page>
}
function Progress() {
  const [done,setDone] = useState(()=>JSON.parse(localStorage.getItem('ep01_done')||'[]'))
  const toggle = id => setDone(old=>{const n=old.includes(id)?old.filter(x=>x!==id):[...old,id];localStorage.setItem('ep01_done',JSON.stringify(n));return n})
  return <div className="notice"><b>진행 기록</b><p>{done.length}개 항목 완료</p><button className="secondary" onClick={()=>{localStorage.removeItem('ep01_done');setDone([])}}>진행 기록 초기화</button></div>
}
function GenericRoute() {
  const loc = useLocation(), nav=useNavigate()
  const parts=loc.pathname.split('/').filter(Boolean)
  const base=parts[0]||'', item=parts[1]||''
  const group=groups.find(g=>g.base.toLowerCase()===base.toLowerCase())
  const title=group?.title || 'EP01'
  const isMap=base.toLowerCase()==='flow03_map' || (base.toLowerCase()==='flow10_reviewnote' && item.startsWith('map'))
  const isClue=base.toLowerCase()==='flow07_clue'
  const isAnswer=base.toLowerCase()==='flow06_answer'
  const isLocation=base.toLowerCase()==='flow04_location'
  const isQuiz=base.toLowerCase()==='flow05_quiz'
  const label = item ? `${title} · ${item}` : title
  const next = base==='flow00_beforePlay' && item.startsWith('bp') ? pathFor(base,`bp${Math.min(8,Number(item.slice(2))+1)}`) :
    base==='flow01_intro' ? (item==='op'?pathFor(base,'pr1'):item==='pr1'?pathFor(base,'pr2'):item==='pr2'?pathFor(base,'start'):'/flow02_gameRule/htp1') :
    base==='flow02_gameRule' ? (item==='htp1'?pathFor(base,'htp2'):item==='htp2'?pathFor(base,'htp3'):item==='htp3'?pathFor(base,'warning1'):item==='warning1'?pathFor(base,'warning2'):'/flow03_map/mapAll') :
    base==='flow07_clue' ? `/flow05_quiz/q${item.slice(1)}` :
    base==='flow05_quiz' ? `/flow06_answer/a${item.replace(/\D/g,'')||1}` :
    base==='Flow08_choice' ? '/Flow09_afterEnd/ep1' : null
  return <Page title={label}
    description={isMap?'방문할 장소를 선택하세요. 지도 API 키가 연결되면 원본 지도 기능으로 교체할 수 있습니다.':isClue?'현장에서 확인한 단서를 기록하고 퀴즈로 이동하세요.':isAnswer?'정답 확인 화면입니다. 실제 정답 데이터와 판정 로직을 연결할 수 있도록 경로를 준비했습니다.':isLocation?'장소에 도착하면 해당 위치의 단서를 확인하세요.':isQuiz?'문제를 풀고 답을 제출하세요.':'원본 웹사이트에서 확인된 화면 경로입니다. 실제 문구와 자료는 원본 리소스가 확보되면 채워 넣습니다.'}>
    {isMap ? <MapChooser /> : isClue ? <CluePanel item={item} /> : isAnswer ? <AnswerPanel item={item}/> : isQuiz ? <QuizPanel item={item}/> : isLocation ? <LocationPanel item={item}/> : <Progress/>}
    {next && <button onClick={()=>nav(next)}>다음 단계</button>}
  </Page>
}
function MapChooser() {
  const nav=useNavigate()
  return <div className="mapbox">
    <div className="mapgrid"><span>북촌한옥마을</span><span>창덕궁</span><span>인사동</span><span>쌈지길</span></div>
    <p>추천 경로: 박대기-1 → 창덕궁 → 북촌한옥마을 → 쌈지길</p>
    <div className="tiles">{knownPlaces.map(p=><button key={p.name} className="secondary" onClick={()=>nav(p.path)}>{p.name}</button>)}</div>
  </div>
}
function CluePanel({item}) {
  const id=item.replace('c','')
  const [memo,setMemo]=useState(localStorage.getItem(`ep01_clue_${id}`)||'')
  return <div><label>현장 메모</label><textarea value={memo} onChange={e=>{setMemo(e.target.value);localStorage.setItem(`ep01_clue_${id}`,e.target.value)}} placeholder="현장에서 확인한 내용을 적어두세요."/><p className="muted">원본 번들에는 c1부터 c19까지의 단서 화면 경로가 확인됩니다.</p></div>
}
function AnswerPanel({item}) {
  const [answer,setAnswer]=useState('')
  const [sent,setSent]=useState(false)
  return <div><label>답안 입력</label><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="정답을 입력하세요"/><button onClick={()=>{setSent(true);localStorage.setItem(`ep01_answer_${item}`,answer)}}>답안 저장</button>{sent&&<p className="success">답안이 이 기기에 저장됐습니다. (정답 판정 서버는 아직 연결 전입니다.)</p>}</div>
}
function QuizPanel({item}) {
  const [answer,setAnswer]=useState('')
  return <div><label>퀴즈 답변</label><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="답을 입력하세요"/><button onClick={()=>{localStorage.setItem(`ep01_quiz_${item}`,answer);alert('답변을 임시 저장했습니다.')}}>제출</button></div>
}
function LocationPanel({item}) {
  return <div className="notice"><b>위치 코드: {item}</b><p>원본에서는 위치 코드에 따라 단서/퀴즈로 연결됩니다. 현장별 본문 데이터는 추가 추출이 필요합니다.</p><Link to={`/flow07_clue/c${Math.max(1,Number(item.replace(/\D/g,''))||1)}`}>연결된 단서 열기</Link></div>
}
function Diagnostics() {
  const [status,setStatus]=useState('확인 전')
  useEffect(()=>{ if(!db){setStatus('Firebase 환경변수 미설정');return}
    getDoc(doc(db,'GameData',EPISODE_ID)).then(s=>setStatus(s.exists()?'Firestore 연결 및 GameData 문서 확인':'Firestore 연결됨 · GameData 문서 없음')).catch(e=>setStatus(`Firestore 오류: ${e.message}`))
  },[])
  return <div className="notice"><b>연결 상태</b><p>Firebase: {firebaseReady?'설정됨':'설정 필요'}</p><p>{status}</p><p>Kakao 지도: {import.meta.env.VITE_KAKAO_JS_KEY?'키 설정됨':'JavaScript 키 필요'}</p></div>
}
export default function App() {
  return <Shell><Routes>
<Route
  path="/"
  element={<Navigate to="/flow04_location/l0" replace />}
/>
    <Route path="/__status" element={<Page title="연결 진단"><Diagnostics/></Page>}/>
    <Route path="*" element={<GenericRoute/>}/>
  </Routes></Shell>
}
