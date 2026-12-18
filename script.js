var MENU=[["기관소개",[["greeting","원장님 말씀"],["about","시설소개"]]],
["알림마당",[["notice","공지사항"],["announce","시설공고"],["newsletter","소식지"],["archive","기타자료"]]],
["생활·교육",[["program","프로그램"],["meal","급식소식"],["nutrition","영양교육"],["gallery","갤러리"]]],
["소통마당",[["free","자유게시판"],["suggest","건의게시판"],["qna","질문게시판"],["volunteer-board","봉사 게시판"],["donation-board","후원 게시판"]]],
["참여·후원",[["volunteer","봉사신청"],["donate","후원안내"]]]];
var T={};MENU.forEach(function(g){g[1].forEach(function(m){T[m[0]]=m[1]})});
var B={
notice:{d:"애육원의 주요 소식을 안내합니다.",p:[]},
announce:{d:"입찰·채용·운영 관련 시설 공고입니다.",p:[]},
newsletter:{d:"분기별 소식지를 확인하세요.",p:[]},
archive:{d:"서식·규정·운영 자료 모음입니다.",p:[]},
nutrition:{d:"아이들의 건강한 식습관을 위한 영양교육 자료입니다.",p:[]},
"volunteer-board":{d:"봉사 관련 소식을 전합니다.",p:[]},
"donation-board":{d:"후원 관련 소식을 전합니다.",p:[]},
free:{d:"자유롭게 이야기를 나누는 공간입니다.",w:1,p:[]},
suggest:{d:"더 나은 애육원을 위한 건의를 남겨 주세요.",w:1,p:[]},
qna:{d:"궁금한 점을 질문해 주세요.",w:1,p:[]}};
function E(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function applicationConsent(id){return '<details class="intro-details"><summary>신청 접수 알림</summary><p>신청 후 담당자가 연락드립니다.</p><p>접수와 연락을 위해 이름, 연락처, 신청 내용을 수집합니다. 원본은 1년 후 삭제하며 백업은 별도 보관될 수 있습니다. 동의를 거부하면 온라인 신청이 어렵습니다. 문의·삭제: 041-735-5309</p></details><label class="admin-consent"><input id="'+id+'" type="checkbox" required> 개인정보 수집 및 이용에 동의합니다. (필수)</label>'}
function buildNav(){document.getElementById("nav").innerHTML=MENU.map(function(g){return '<div class="g"><button>'+g[0]+'</button><div class="dd">'+g[1].map(function(m){return '<a href="#'+m[0]+'">'+m[1]+'</a>'}).join("")+'</div></div>'}).join("")}
document.getElementById("nav").addEventListener("pointerover",function(event){if(event.pointerType!=="mouse"||!window.matchMedia("(min-width: 761px)").matches)return;var group=event.target.closest(".g"),active=document.activeElement;if(group&&active&&this.contains(active)&&active.closest(".g")!==group)active.blur()});
function shell(k,body){return '<div class="pg"><h1>'+T[k]+'</h1><div class="d">'+(k in B?B[k].d:"")+'</div>'+body+'</div>'}
function board(k,open){var b=B[k],h="";
if(open!=null){var p=b.p[open];return shell(k,'<div class="box"><h3>'+E(p.t)+'</h3><div class="sub">'+E(p.w)+' · '+p.d+'</div><p>'+E(p.b)+'</p><a class="btn s" href="#'+k+'">목록으로</a></div>')}
h+='<div class="wrap"><table><tr><th>번호</th><th>제목</th><th>작성자</th><th>날짜</th></tr>'+b.p.map(function(p,i){return '<tr class="r" onclick="show(\''+k+'\','+i+')"><td>'+(b.p.length-i)+'</td><td>'+E(p.t)+'</td><td>'+E(p.w)+'</td><td>'+p.d+'</td></tr>'}).join("")+'</table></div>';
if(!b.p.length)h+='<p class="note">아직 등록된 게시글이 없습니다.</p>';
return shell(k,h)}
function show(k,i){document.getElementById("app").innerHTML=board(k,i);window.scrollTo(0,0)}
function addPost(k){var t=document.getElementById("wt").value.trim();if(!t)return;var n=document.getElementById("wn").value.trim()||"익명";B[k].p.unshift({t:t,w:n,d:new Date().toISOString().slice(0,10),b:document.getElementById("wb").value});route()}
function home(){return '<section class="hero"><h1>아이들의 내일을 함께 키우는<br>논산애육원</h1><p>따뜻한 보호와 건강한 성장을 위해 사회복지법인 논산애육원이 함께합니다.</p><a class="btn" href="#donate">후원하기</a><a class="btn o" href="#about">시설소개</a></section>'+
'<div class="stats"><div class="stat"><b>1958년</b>개설</div><div class="stat"><b>아동양육시설</b>시설종별</div><div class="stat"><b>041-735-5309</b>대표전화</div><div class="stat"><b>오시는 길</b>충청남도 논산시 득안대로 1363<br>(강산동 62-7)</div></div>'+
'<h2 class="t">바로가기</h2><p class="sub">자주 찾는 메뉴입니다.</p><div class="grid quick-links">'+
[["greeting","💬","원장님 말씀","애육원의 인사말"],["about","🏠","시설소개","시설과 연혁 안내"],["program","🎨","프로그램","아이들의 성장 활동"],["meal","🍚","급식소식","이번 주 식단"],["gallery","📷","갤러리","따뜻한 일상의 순간"],["donate","💚","후원안내","함께하는 마음"]].map(function(c){return '<a class="card" href="#'+c[0]+'"><div class="i">'+c[1]+'</div><h3>'+c[2]+'</h3><p>'+c[3]+'</p></a>'}).join("")+'</div>'+
'<div class="two"><div><h2 class="t">공지사항</h2>'+list("notice")+'</div><div><h2 class="t">프로그램</h2>'+list("program")+'</div></div>'}
function list(k){return '<div class="wrap"><table>'+(B[k]?B[k].p:[]).slice(0,4).map(function(p,i){return '<tr class="r" onclick="show(\''+k+'\','+i+')"><td>'+E(p.t)+'</td><td>'+p.d+'</td></tr>'}).join("")+'</table></div>'}
var V={
home:home,
greeting:function(){return shell("greeting",'<div class="box"><h3>논산애육원을 찾아 주셔서 감사합니다.</h3></div>')},
about:function(){return shell("about",'<div class="grid"><div class="card"><div class="i">🎯</div><h3>설립 목적</h3><p>보호가 필요한 아동의 건강한 성장과 복지를 지원합니다.</p></div><div class="card"><div class="i">🏫</div><h3>시설 안내</h3><p>1964년 5월 5일 법인 설립 허가<br>입소 대상: 보호가 필요한 0세부터 18세까지의 아동</p></div><div class="card"><div class="i">📍</div><h3>오시는 길</h3><p>충청남도 논산시 득안대로 1363 (강산동 62-7)<br>전화 041-735-5309 · 팩스 041-735-9030</p></div></div>'+
'<h2 class="t">자료 속 시설 현황</h2><div class="box"><p>2022년 12월 자료: 정원 52명, 현원 45명</p><p>제공된 직원 현황 자료에는 30명이 기재되어 있으나 기준일은 확인되지 않았습니다.</p><p class="note">과거 자료이므로 현재 현황은 기관에 확인해 주세요.</p></div>'+
'<h2 class="t">시설 연혁</h2><p class="sub">제공된 연혁 자료를 바탕으로 정리했습니다. 최근 변경 사항은 확인이 필요합니다.</p><div class="wrap"><table><tr><th scope="col">날짜</th><th scope="col">내용</th></tr>'+
[["1958.03.03","논산영아원 개설"],["1964.05.05","재단법인 논산영아원 설립 허가"],["1964.09.29","시설 인가"],["1966.01.13","시설 대표자 변경"],["1968.07.12","영아시설에서 육아시설로 정관 변경"],["1968.09.03","명칭 및 목적 변경"],["1968.11.18","시설 인가 갱신"],["1973.04.11","사회복지법인으로 정관 변경"],["1976.02.28","정관상 주소 변경"],["1977.04.12","시설 인가 소재지 변경"],["1977.07.07","법인 설립허가증 정정"],["1982.07.16","시설 인가증 정정"],["1988.11.30","정원 80명에서 52명으로 변경 인가"],["1995.03.25","시설장 변경"],["1996.03.01","시설 인가증 교체"],["2014.08.26","정관 개정 변경 인가"],["2016.04.30","남자숙소 증축 준공"]].map(function(row){return '<tr><td>'+row[0]+'</td><td>'+row[1]+'</td></tr>'}).join("")+'</table></div>')},
program:function(){return shell("program",'<p class="note">아직 등록된 게시글이 없습니다.</p>')},
meal:function(){return shell("meal",'<p class="note">아직 등록된 게시글이 없습니다.</p>')},
gallery:function(){return shell("gallery",'<p class="note">아직 등록된 사진이 없습니다.</p>')},
donate:function(){return shell("donate",
'<div class="donation-guide"><section class="box donation-section"><h2>자원봉사</h2><p>여러분이 지니고 있는 기술과 재능으로 아동들을 지원합니다.</p><ul><li><b>노력봉사</b> : 시설 내 청소, 환경미화 등의 봉사</li><li><b>학습봉사</b> : 아동의 특기나 학습 능력 향상을 위한 학습프로그램 지원</li><li><b>기타봉사</b> : 아동의 여가시간 활용을 위한 체육활동, 음악활동 등의 지원</li></ul><a href="#volunteer" class="donation-link">봉사 신청 안내 보기 →</a></section>'+
'<section class="box donation-section"><h2>결연후원</h2><p>개인이나 단체가 아동을 정기적으로 지원합니다.</p></section>'+
'<section class="box donation-section"><h2>시설후원</h2><p>논산애육원 내에서 행해지는 프로그램과 시설 재정을 지원합니다.</p></section></div>'+
'<section class="box donation-accounts" id="donation-accounts"><h2>후원계좌</h2><dl><div><dt>농협</dt><dd>461011-51-006574</dd></div><div><dt>국민</dt><dd>453-01-0336-422</dd></div><div><dt>우리</dt><dd>1005-302-459241</dd></div></dl><p>입금 전 계좌 정보를 기관에 확인해 주세요. 문의: 041-735-5309</p><p>후원금품의 연말정산 및 세금공제에 관해서는 기관에 문의해 주세요. 개인정보 제공 및 이용 동의가 필요할 수 있습니다.</p></section>'+
'<section class="box donation-form"><h2>후원 신청</h2><p>신청 접수만 진행됩니다.</p><div class="two"><div><label for="dn">이름</label><input id="dn" maxlength="60" autocomplete="name" required></div><div><label for="dp">연락처</label><input id="dp" type="tel" maxlength="24" autocomplete="tel" required></div></div><label for="dt">후원 유형</label><select id="dt"><option>결연후원</option><option>시설후원</option></select><label for="dm">남기실 말씀 (선택)</label><textarea id="dm" rows="3" maxlength="500" aria-describedby="donation-message-help"></textarea><p id="donation-message-help" class="file-help">주민등록번호 등 추가 개인정보는 입력하지 말아 주세요.</p>'+applicationConsent("da")+'<button id="ds" class="btn s" type="button" onclick="donate()">신청하기</button><div id="dr" role="status"></div></section>')}};
function route(){var k=(location.hash||"#home").slice(1);if(!(k in V)&&!(k in B))k="home";document.getElementById("app").innerHTML=(k in V)?V[k]():board(k);document.querySelector("nav").classList.remove("on");window.scrollTo(0,0)}
buildNav();window.addEventListener("hashchange",function(){route()});route();
