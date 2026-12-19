var COMM=["free","suggest","qna"],IMG=/\.(png|jpe?g|gif|webp)$/i,CUR="home",UID=null,DB=null,AS=null,ADMIN=false,SAVING=false,SUPABASE=null,GALLERY_FILTER="all",GALLERY_CATEGORIES=[["children","아이들"],["volunteer","봉사"],["support","후원"]],D={posts:[],community:[]};var MEMBER={signedIn:false,isAdmin:false,nickname:"",nicknameLoaded:false,nicknameLoading:false,posts:null,applications:null,profile:null,profileError:"",postsError:"",appsError:"",loading:false,loaded:false,notice:"",noticeRoute:"",status:""},MEMBER_PAGES=["login","signup","mypage"],COMMUNITY_BOARDS=["free","suggest","qna"];
var POST_PAGES={},POST_PAGE_SIZE=10;
function $(i){return document.getElementById(i)}
function todayKST(){var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),o={};p.forEach(function(x){o[x.type]=x.value});return o.year+"-"+o.month+"-"+o.day}
function rowsFor(k){return D.posts.concat(D.community).filter(function(x){return x.b==k}).sort(function(a,b){return b.ts-a.ts})}
function postPage(k,rows){var total=Math.ceil(rows.length/POST_PAGE_SIZE),page=Math.max(1,Math.min(POST_PAGES[k]||1,total||1));POST_PAGES[k]=page;return {rows:rows.slice((page-1)*POST_PAGE_SIZE,page*POST_PAGE_SIZE),page:page,total:total}}
function postPagination(k,page){if(page.total<=1)return "";var start=Math.max(1,Math.min(page.page-2,page.total-4)),end=Math.min(page.total,start+4),h='<nav class="post-pagination" aria-label="게시글 페이지">';h+='<button type="button" data-post-page="'+(page.page-1)+'" aria-label="이전 페이지"'+(page.page===1?' disabled':'')+'>‹</button>';for(var i=start;i<=end;i++)h+='<button type="button" data-post-page="'+i+'" aria-label="'+i+'페이지"'+(i===page.page?' aria-current="page"':'')+'>'+i+'</button>';return h+'<button type="button" data-post-page="'+(page.page+1)+'" aria-label="다음 페이지"'+(page.page===page.total?' disabled':'')+'>›</button></nav>'}
function canDeletePost(x){return ADMIN&&!x.s&&!!x.id&&["posts","community"].indexOf(x.col)>-1}
function deleteControl(x){return canDeletePost(x)?'<td><button class="btn s" type="button" data-post-edit data-post-id="'+E(x.id)+'" aria-label="글 수정">수정</button> <button class="btn s danger" type="button" data-post-delete data-post-collection="'+E(x.col)+'" data-post-id="'+E(x.id)+'" aria-label="글 삭제">삭제</button></td>':""}
function postAttachments(x){return Array.isArray(x.attachments)?x.attachments.filter(function(f){return f&&typeof f==="object"}):(x.f?[{url:x.f,name:x.fn||"첨부파일"}]:[])}
function safeAttachmentUrl(url){return typeof url==="string"&&/^https:\/\/[^/?#\s\\]+(?:[/?#]|$)/i.test(url)?url:""}
function postButton(x,k){return '<button type="button" class="post-link" data-post-id="'+E(x.id)+'" data-post-board="'+E(k)+'">'+E(x.t)+'</button>'}
function tbl(r){if(!r.length)return '<p class="note">아직 등록된 게시글이 없습니다.</p>';return '<div class="wrap"><table class="board-table"><tr><th>제목</th><th>작성자</th><th>날짜</th>'+(ADMIN?'<th>관리</th>':'')+'</tr>'+r.map(function(x){return '<tr><td>'+postButton(x,x.b||CUR)+(postAttachments(x).length?' <span class="attachment-mark">📎 첨부 '+postAttachments(x).length+'</span>':'')+'</td><td>'+E(x.w||"관리자")+'</td><td>'+E(x.d||"")+'</td>'+(ADMIN?(deleteControl(x)||'<td></td>'):'')+'</tr>'}).join("")+'</table></div>'}
function list(k){return '<div class="wrap"><table>'+rowsFor(k).slice(0,4).map(function(x){return '<tr><td>'+postButton(x,k)+'</td><td>'+E(x.d||"")+'</td></tr>'}).join("")+'</table></div>'}
function formHtml(k){var visitor=!ADMIN&&COMM.indexOf(k)>-1;if(!DB||(!ADMIN&&!visitor))return"";return '<details class="box post-form"><summary>'+(visitor?'✏️ 글쓰기':'✏️ 관리자 글 등록')+'</summary><div class="form-fields"><label for="wn">작성자</label><input id="wn" maxlength="60" value="'+(visitor?E(MEMBER.signedIn?(MEMBER.nickname||""):""):'관리자')+'"><label for="wt">제목</label><input id="wt" maxlength="120" placeholder="제목을 입력해 주세요"><label for="wb">내용</label><textarea id="wb" rows="7" maxlength="10000" placeholder="게시글 내용을 입력해 주세요"></textarea>'+(visitor?'<p class="file-help">게시글은 누구나 볼 수 있습니다. 연락처 등 개인정보를 입력하지 말아 주세요. 로그인한 회원은 마이페이지에서 본인이 쓴 글을 삭제할 수 있습니다.</p>':'')+(k==="gallery"?'<label for="wcat">사진 분류</label><select id="wcat">'+GALLERY_CATEGORIES.map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join("")+'</select>':'')+(!visitor?(AS?'<label for="wf">PDF·이미지 첨부</label><input id="wf" type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp" multiple aria-describedby="file-help"><p id="file-help" class="file-help">첨부파일은 공개됩니다. 게시 권한과 개인정보를 확인해 주세요. PDF 또는 이미지 최대 10개, 파일당 50MB까지 선택할 수 있습니다.</p>':'<p class="note">파일 저장소가 연결되지 않아 첨부할 수 없습니다.</p>'):'')+'<button id="ws" type="button" class="btn s" onclick="savePost(\''+k+'\')">글 등록</button></div></details><div class="post-status" id="wm" role="status"></div>'}
async function savePost(k){
var titleInput=$("wt"),t=titleInput.value.trim(),m=$("wm"),community=COMM.indexOf(k)>-1,operatorPages=["greeting","about","program","meal","gallery","donate","volunteer"],submit=$("ws");
if(!DB){m.textContent="저장 서비스에 연결되지 않았습니다.";return}
if((!ADMIN&&!community)||!((k in B)||operatorPages.indexOf(k)>-1)){m.textContent="이 게시판에 글을 등록할 권한이 없습니다.";return}
if(!t){m.textContent="제목을 입력해 주세요.";return}
var w=$("wn").value.trim()||"익명",c=$("wb").value;
if(t.length>120||w.length>60||c.length>10000){m.textContent="제목·작성자·내용의 길이를 확인해 주세요.";return}
var input=$("wf"),files=input?Array.from(input.files):[],allowed={"application/pdf":/\.pdf$/i,"image/png":/\.png$/i,"image/jpeg":/\.jpe?g$/i,"image/gif":/\.gif$/i,"image/webp":/\.webp$/i};
if(files.length>10||files.some(function(f){return !allowed[f.type]||!allowed[f.type].test(f.name)||f.size<=0||f.size>50*1024*1024})){m.textContent="PDF 또는 이미지 파일을 최대 10개, 파일당 50MB 이하로 선택해 주세요.";return}
if(ADMIN&&files.length&&!AS){m.textContent="파일 저장소가 연결되지 않았습니다.";return}
var o={b:k,t:t,w:w,d:todayKST(),c:c,ts:Date.now()};
if(k==="gallery"){o.category=$("wcat").value;if(!GALLERY_CATEGORIES.some(function(x){return x[0]===o.category})){m.textContent="사진 분류를 선택해 주세요.";return}}
if(SAVING){m.textContent="등록 중입니다. 잠시 기다려 주세요.";return}SAVING=true;if(submit)submit.disabled=true;
try{
if(!ADMIN){if(!SUPABASE)throw new Error("Community service unavailable");await SUPABASE.submitCommunityPost({board:k,title:t,author:w,content:c})}
else{if(files.length){o.attachments=[];for(var i=0;i<files.length;i++){m.textContent="첨부파일 업로드 중 ("+(i+1)+"/"+files.length+")";var u=await AS.upload(files[i]);if(!u||!safeAttachmentUrl(u.url))throw new Error("Invalid attachment URL");o.attachments.push({url:u.url,name:files[i].name})}}
await DB.collection(community?"community":"posts").doc("p"+o.ts).set(o)}
m.textContent="등록되었습니다.";POST_PAGES[k]=1;if($("wt")===titleInput){titleInput.value="";$("wb").value="";if(input)input.value="";if((location.hash||"#home").slice(1)===k){route(true);if($("wm"))$("wm").textContent="등록되었습니다."}}
}catch(e){console.error("게시글 등록 실패",e);m.textContent="등록하지 못했습니다. 연결 상태와 입력 내용을 확인한 후 다시 시도해 주세요."}
finally{SAVING=false;if(submit)submit.disabled=false}
}
function showPost(id){
var r=rowsFor(CUR).filter(function(x){return x.id==id})[0];if(!r)return;
var h='<article class="box post-detail"><div class="post-detail-head"><span class="post-board-name">'+E(T[CUR])+'</span><h2>'+E(r.t)+'</h2><div class="sub">'+E(r.w||"관리자")+' · '+E(r.d||"")+'</div></div><div class="post-body">'+E(r.c||"")+'</div>';
var files=postAttachments(r),images=files.filter(function(f){return IMG.test(f.name||"")}),documents=files.filter(function(f){return !IMG.test(f.name||"")});
if(images.length)h+='<div class="attachments">'+images.map(function(f){var url=safeAttachmentUrl(f.url);return url?'<img src="'+E(url)+'" alt="'+E(f.name||"첨부 이미지")+'" loading="lazy">':'<p role="status">이미지를 표시할 수 없습니다.</p>'}).join("")+'</div>';
if(documents.length)h+='<section class="attachments"><h3>첨부파일 <span>'+documents.length+'</span></h3><ul>'+documents.map(function(f){var url=safeAttachmentUrl(f.url),name=E(f.name||"첨부파일");if(!url)return '<li>첨부파일을 열 수 없습니다: '+name+'</li>';return '<li><a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">📎 '+name+' <span>열기 ↗</span></a></li>'}).join("")+'</ul></section>';
h+='<div class="post-actions"><a class="btn s" href="#'+CUR+'" data-post-back>목록으로</a>'+(canDeletePost(r)?' <button class="btn s" type="button" data-post-edit data-post-id="'+E(r.id)+'">수정</button> <button class="btn s danger" type="button" data-post-delete data-post-collection="'+E(r.col)+'" data-post-id="'+E(r.id)+'" aria-label="글 삭제">삭제</button>':'')+'</div></article>';$("app").innerHTML=shell(CUR,h);window.scrollTo(0,0)}
function editPost(id){
var r=rowsFor(CUR).filter(function(x){return x.id===id})[0];if(!r||!canDeletePost(r))return;
var h='<article class="box post-detail"><h2>게시글 수정</h2><label for="et">제목</label><input id="et" maxlength="120" value="'+E(r.t)+'"><label for="ed">날짜</label><input id="ed" type="date" required value="'+E(r.d||"")+'"><label for="eb">내용</label><textarea id="eb" rows="7" maxlength="10000">'+E(r.c||"")+'</textarea>';
if(CUR==="gallery")h+='<label for="ecat">사진 분류</label><select id="ecat">'+GALLERY_CATEGORIES.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===galleryCategory(r.category)?' selected':'')+'>'+x[1]+'</option>'}).join("")+'</select>';
h+='<p class="file-help">기존 첨부파일은 유지됩니다.</p><div class="post-actions"><button id="es" class="btn s" type="button" data-edit-save data-post-collection="'+E(r.col)+'" data-post-id="'+E(r.id)+'">저장</button><button class="btn s" type="button" data-edit-cancel data-post-id="'+E(r.id)+'">취소</button></div><div id="em" role="status"></div></article>';
$("app").innerHTML=shell(CUR,h);$("et").focus()
}
async function saveEdit(collection,id){
var m=$("em");if(!ADMIN){if(m)m.textContent="운영자 권한이 필요합니다.";return}
var r=rowsFor(CUR).filter(function(x){return x.id===id&&x.col===collection})[0];
if(!DB||!r||!canDeletePost(r)){if(m)m.textContent="수정할 게시글을 찾을 수 없습니다.";return}
var t=$("et").value.trim(),d=$("ed").value,c=$("eb").value,button=$("es");
if(!t||t.length>120||c.length>10000){m.textContent="제목과 내용의 길이를 확인해 주세요.";return}
var date=new Date(d+"T00:00:00Z");if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d.slice(0,4)==="0000"||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==d){m.textContent="올바른 날짜를 선택해 주세요.";return}
var update={t:t,c:c,d:d};if(CUR==="gallery"){var category=$("ecat").value;if(!GALLERY_CATEGORIES.some(function(x){return x[0]===category})){m.textContent="사진 분류를 선택해 주세요.";return}update.category=category}
if(SAVING)return;SAVING=true;if(button)button.disabled=true;m.textContent="저장 중…";
try{await DB.collection(collection).doc(id).update(update);route(true);var status=$("wm");if(status)status.textContent="수정되었습니다."}
catch(e){m.textContent="수정하지 못했습니다. 연결 상태와 권한을 확인한 후 다시 시도해 주세요."}
finally{SAVING=false;if(button)button.disabled=false}
}
async function del(b,c,id){if(!ADMIN){if(b)b.textContent="운영자 권한이 필요합니다.";return}if(!DB||!b||!b.dataset||["posts","community"].indexOf(c)<0||!id){if(b)b.textContent="삭제할 수 없습니다.";return}if(!b.dataset.s){b.dataset.s=1;b.textContent="한 번 더 눌러 삭제";return}b.disabled=true;b.textContent="삭제 중…";try{await DB.collection(c).doc(id).delete();route(true)}catch(e){b.disabled=false;b.dataset.s="";b.textContent="삭제 실패 - 다시 시도"}}
function galleryCategory(category){return GALLERY_CATEGORIES.some(function(x){return x[0]===category})?category:"children"}
function galleryCategoryName(category){var found=GALLERY_CATEGORIES.filter(function(x){return x[0]===galleryCategory(category)})[0];return found[1]}
function grid(r){return '<div class="grid">'+r.map(function(x){var image=postAttachments(x).filter(function(f){return IMG.test(f.name||"")&&safeAttachmentUrl(f.url)})[0];return '<div class="card gallery-card">'+(image?'<img class="gallery-image" src="'+E(image.url)+'" alt="'+E(x.t)+'" loading="lazy">':'<div class="tile" style="background:var(--pr2)">'+(x.emoji||"📷")+'</div>')+'<span class="tag">'+galleryCategoryName(x.category)+'</span><h3>'+postButton(x,"gallery")+'</h3><p>'+E(x.d||"")+(postAttachments(x).length?' · 첨부 '+postAttachments(x).length:'')+'</p></div>'}).join("")+'</div>'}
function postResults(k){var r=rowsFor(k),page=postPage(k,r);return '<div class="board-heading"><h2>게시글</h2><span>전체 '+r.length+'건</span></div>'+tbl(page.rows)+postPagination(k,page)}
function postsSection(k){return '<section class="posts-section"><div id="post-results">'+postResults(k)+'</div>'+formHtml(k)+'</section>'}
["greeting","about","donate"].forEach(function(k){var o=V[k];V[k]=function(){return o()+postsSection(k)}});
["program","meal"].forEach(function(k){V[k]=function(){return shell(k,postsSection(k))}});
function galleryResults(){var r=rowsFor("gallery"),visible=GALLERY_FILTER==="all"?r:r.filter(function(x){return galleryCategory(x.category)===GALLERY_FILTER}),page=postPage("gallery",visible);var filters=[["all","전체"]].concat(GALLERY_CATEGORIES);return '<div class="gallery-filters" role="group" aria-label="갤러리 분류">'+filters.map(function(x){return '<button class="gallery-filter" type="button" data-gallery-filter="'+x[0]+'" aria-pressed="'+(GALLERY_FILTER===x[0]?'true':'false')+'">'+x[1]+'</button>'}).join("")+'</div><p class="board-count">게시글 '+visible.length+'건</p>'+(visible.length?grid(page.rows)+postPagination("gallery",page):'<p class="note" role="status">이 분류에 등록된 사진이 없습니다.</p>')}
function galleryPage(){return shell("gallery",'<div id="gallery-results">'+galleryResults()+'</div><section class="posts-section">'+formHtml("gallery")+'</section>')}
V.gallery=galleryPage;
function boardPage(k){return shell(k,'<div id="post-results">'+postResults(k)+'</div>'+formHtml(k))}
var APPLICATIONS={volunteer:{rows:[],page:0,loading:false,error:""},donation:{rows:[],page:0,loading:false,error:""}},APPLICATION_SAVING={volunteer:false,donation:false};
function volunteer(){var h='<div class="grid">'+[["📚","학습 멘토링"],["🍚","급식 보조"],["🧹","환경 정리"],["🎨","예체능 활동"]].map(function(c){return '<div class="card"><div class="i">'+c[0]+'</div><h3>'+c[1]+'</h3></div>'}).join("")+'</div><div class="box" style="margin-top:24px"><h3>봉사 신청</h3><p>신청 후 담당자가 연락드립니다.</p><div class="two"><div><label for="vn">이름</label><input id="vn" maxlength="60" autocomplete="name" required></div><div><label for="vp">연락처</label><input id="vp" type="tel" maxlength="24" autocomplete="tel" required></div></div><div class="two"><div><label for="vd">희망 날짜 (선택)</label><input id="vd" type="date"></div><div><label for="vc">인원</label><input id="vc" type="number" min="1" max="100" value="1"></div></div><label for="vf">봉사 분야</label><select id="vf"><option>학습 멘토링</option><option>급식 보조</option><option>환경 정리</option><option>예체능 활동</option><option>기타</option></select>'+applicationConsent("va")+'<button id="vs" class="btn s" type="button" onclick="sendVol()">신청하기</button><div class="note" id="vr" role="status"></div></div>';if(ADMIN)h+=applicationList("volunteer");return shell("volunteer",h)}
async function submitApplication(kind){
var volunteerKind=kind==="volunteer",prefix=volunteerKind?"v":"d",m=$(prefix+"r"),button=$(prefix+"s"),nameInput=$(prefix+"n"),phoneInput=$(prefix+"p"),consent=$(prefix+"a"),messageInput=volunteerKind?null:$("dm"),n=nameInput.value.trim(),p=phoneInput.value.trim(),category=$(volunteerKind?"vf":"dt").value;
if(!n||n.length>60||!/^[0-9+() -]{9,24}$/.test(p)||p.replace(/\D/g,"").length<9){m.textContent="이름과 연락처를 확인해 주세요.";return}
if(!consent.checked){m.textContent="개인정보 수집 및 이용에 동의해 주세요.";return}
var people=volunteerKind?Number($("vc").value):null,date=volunteerKind?$("vd").value:"",message=volunteerKind?"":messageInput.value.trim();
if((volunteerKind&&(["학습 멘토링","급식 보조","환경 정리","예체능 활동","기타"].indexOf(category)<0||!Number.isInteger(people)||people<1||people>100||(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))))||(!volunteerKind&&(["결연후원","시설후원"].indexOf(category)<0||message.length>500))){m.textContent="신청 내용을 확인해 주세요.";return}
if(!SUPABASE){m.textContent="신청 서비스에 연결되지 않았습니다. 전화로 문의해 주세요.";return}
if(APPLICATION_SAVING[kind])return;APPLICATION_SAVING[kind]=true;button.disabled=true;m.textContent="신청 접수 중…";
try{await SUPABASE.submitApplication({kind:kind,name:n,phone:p,category:category,people:people,preferredDate:date||null,message:message});m.textContent="신청이 접수되었습니다. 담당자가 연락드리겠습니다.";nameInput.value="";phoneInput.value="";consent.checked=false;if(messageInput)messageInput.value=""}
catch(error){console.error("신청 접수 실패",error);m.textContent="신청을 접수하지 못했습니다. 잠시 후 다시 시도하거나 전화로 문의해 주세요."}
finally{APPLICATION_SAVING[kind]=false;button.disabled=false}
}
function sendVol(){return submitApplication("volunteer")}
function donate(){return submitApplication("donation")}
function applicationList(kind){var state=APPLICATIONS[kind],rows=state.rows.slice(0,50);return '<section class="posts-section"><h2 class="t">'+(kind==="volunteer"?"봉사":"후원")+' 신청 내역 (관리자)</h2><div id="'+kind+'-admin-status" role="status">'+E(state.error||(state.loading?"불러오는 중…":""))+'</div>'+(rows.length?'<div class="wrap"><table><tr><th>접수일</th><th>이름</th><th>연락처</th><th>신청 내용</th><th>상태</th><th>관리</th></tr>'+rows.map(function(x){var detail=x.category+(kind==="volunteer"?" · "+x.people+"명"+(x.preferred_date?" · "+x.preferred_date:""):(x.message?" · "+x.message:""));return '<tr><td>'+E(String(x.created_at).slice(0,10))+'</td><td>'+E(x.name)+'</td><td>'+E(x.phone)+'</td><td>'+E(detail)+'</td><td>'+E(x.status)+'</td><td><button class="btn s" type="button" data-application-toggle="'+E(x.id)+'" data-kind="'+kind+'" data-next-status="'+(x.status==="처리완료"?"접수":"처리완료")+'">'+(x.status==="처리완료"?"접수로 변경":"처리완료")+'</button> <button class="btn s danger" type="button" data-application-delete="'+E(x.id)+'" data-kind="'+kind+'">삭제</button></td></tr>'}).join("")+'</table></div>':(!state.loading&&!state.error?'<p class="sub">아직 신청 내역이 없습니다.</p>':""))+'<button class="btn s" type="button" data-application-page="'+(state.page-1)+'" data-kind="'+kind+'"'+(state.page===0?' disabled':'')+'>이전</button> <span>'+(state.page+1)+'쪽</span> <button class="btn s" type="button" data-application-page="'+(state.page+1)+'" data-kind="'+kind+'"'+(state.rows.length<=50?' disabled':'')+'>다음</button> <button class="btn s" type="button" data-application-refresh data-kind="'+kind+'">새로고침</button></section>'}
var donationPage=V.donate;V.donate=function(){return donationPage()+(ADMIN?applicationList("donation"):"")};
function route(keep){var k=(location.hash||"#home").slice(1);if(k!=="admin"&&k!=="volunteer"&&MEMBER_PAGES.indexOf(k)<0&&!(k in V)&&!(k in B))k="home";CUR=k;if(MEMBER.notice&&MEMBER.noticeRoute&&k!==MEMBER.noticeRoute){MEMBER.notice="";MEMBER.noticeRoute=""}var adminPage=k==="admin",memberRoute=MEMBER_PAGES.indexOf(k)>-1;$("admin-panel").hidden=!adminPage;$("app").hidden=adminPage;$("admin-actions").hidden=!ADMIN;if(memberRoute){$("app").innerHTML=renderMemberPage(k);if(k==="mypage"&&MEMBER.signedIn&&!MEMBER.loading&&!MEMBER.loaded)loadMemberData()}else if(!adminPage)$("app").innerHTML=k=="volunteer"?volunteer()+postsSection(k):(k in V)?V[k]():boardPage(k);if(MEMBER.signedIn&&!MEMBER.nicknameLoaded&&COMMUNITY_BOARDS.indexOf(k)>-1)ensureMemberNickname();document.querySelector("nav").classList.remove("on");if(keep!==true)window.scrollTo(0,0)}
$("app").addEventListener("click",function(event){var filter=event.target.closest("[data-gallery-filter]");if(filter){GALLERY_FILTER=filter.dataset.galleryFilter;POST_PAGES.gallery=1;$("gallery-results").innerHTML=galleryResults();$("gallery-results").querySelector('[data-gallery-filter="'+GALLERY_FILTER+'"]').focus();return}var page=event.target.closest("[data-post-page]");if(page){var number=Number(page.dataset.postPage);if(!Number.isInteger(number)||number<1||page.disabled)return;POST_PAGES[CUR]=number;var results=$(CUR==="gallery"?"gallery-results":"post-results");results.innerHTML=CUR==="gallery"?galleryResults():postResults(CUR);var current=results.querySelector('[aria-current="page"]');if(current)current.focus();return}var back=event.target.closest("[data-post-back]");if(back){if(location.hash==="#"+CUR){event.preventDefault();route(true)}return}var edit=event.target.closest("[data-post-edit]");if(edit){editPost(edit.dataset.postId);return}var save=event.target.closest("[data-edit-save]");if(save){saveEdit(save.dataset.postCollection,save.dataset.postId);return}var cancel=event.target.closest("[data-edit-cancel]");if(cancel){showPost(cancel.dataset.postId);return}var button=event.target.closest("[data-post-delete]");if(button){event.stopPropagation();del(button,button.dataset.postCollection,button.dataset.postId);return}var post=event.target.closest("[data-post-id]");if(post){CUR=post.dataset.postBoard||CUR;showPost(post.dataset.postId)}});
function refreshApplicationList(kind){var status=$(kind+"-admin-status"),section=status&&status.closest("section");if(section&&ADMIN)section.outerHTML=applicationList(kind)}
async function loadApplications(kind,page){if(!ADMIN||!SUPABASE||!APPLICATIONS[kind]||!Number.isInteger(page)||page<0)return;var state=APPLICATIONS[kind],generation=(state.generation||0)+1;state.generation=generation;state.loading=true;state.error="";state.page=page;state.rows=[];refreshApplicationList(kind);try{var rows=await SUPABASE.listApplications(kind,page);if(ADMIN&&state.generation===generation)state.rows=rows}catch(error){if(ADMIN&&state.generation===generation){console.error("신청 조회 실패",error);state.rows=[];state.error="신청 내역을 불러오지 못했습니다. 권한과 연결 상태를 확인해 주세요."}}finally{if(state.generation===generation){state.loading=false;refreshApplicationList(kind)}}}
async function changeApplication(button,remove){if(!ADMIN||!SUPABASE||!APPLICATIONS[button.dataset.kind])return;var kind=button.dataset.kind,id=remove?button.dataset.applicationDelete:button.dataset.applicationToggle;if(!/^\d+$/.test(id))return;if(remove&&!window.confirm("이 신청을 삭제하시겠습니까?"))return;button.disabled=true;var status=$(kind+"-admin-status");if(status)status.textContent="처리 중…";try{if(remove)await SUPABASE.deleteApplication(id);else await SUPABASE.updateApplication(id,button.dataset.nextStatus);await loadApplications(kind,APPLICATIONS[kind].page)}catch(error){console.error("신청 처리 실패",error);if(status)status.textContent="처리하지 못했습니다. 권한과 연결 상태를 확인해 주세요.";button.disabled=false}}
$("app").addEventListener("click",function(event){var toggle=event.target.closest("[data-application-toggle]");if(toggle){changeApplication(toggle,false);return}var remove=event.target.closest("[data-application-delete]");if(remove){changeApplication(remove,true);return}var page=event.target.closest("[data-application-page]");if(page){loadApplications(page.dataset.kind,Number(page.dataset.applicationPage));return}var refresh=event.target.closest("[data-application-refresh]");if(refresh)loadApplications(refresh.dataset.kind,APPLICATIONS[refresh.dataset.kind].page)});
function sub(c){DB.collection(c).onSnapshot(function(s){D[c]=s.docs.map(function(x){var o=x.data();o.id=x.id;o.col=c;return o});var a=document.activeElement;if(SAVING||document.querySelector(".post-form[open]")||document.querySelector(".post-detail")||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&location.hash!=="#home"))return;route(true)},function(error){console.error("게시글을 불러오지 못했습니다.",error);$("app").insertAdjacentHTML("afterbegin",'<div class="note" role="alert">게시글을 불러오지 못했습니다. 연결 상태와 권한을 확인해 주세요.</div>')})}
async function init(){try{DB=await claude.use("db")}catch(e){}try{var u=await claude.use("user");ADMIN=u?!!(await u.canEdit()):false;UID=u?await u.id():null}catch(e){}try{AS=await claude.use("assets")}catch(e){}if(ADMIN)document.querySelector(".logo").insertAdjacentHTML("beforeend",'<span class="tag" style="margin-left:8px">관리자</span>');if(DB)["posts","community"].forEach(sub);route(true)}
function setupSupabase(){
SUPABASE=window.createSupabaseAdapter();DB=SUPABASE;AS=SUPABASE;["posts","community"].forEach(sub);
var form=$("admin-login"),status=$("admin-status"),logout=$("admin-logout"),submit=$("admin-submit"),github=$("admin-github"),google=$("admin-google"),invite=$("admin-invite"),signup=$("admin-signup");
async function showAdmin(){ADMIN=true;resetMemberState();renderAuthNav();form.hidden=true;logout.hidden=false;if(!document.querySelector(".logo .tag"))document.querySelector(".logo").insertAdjacentHTML("beforeend",'<span class="tag" style="margin-left:8px">관리자</span>');status.textContent="관리자로 로그인했습니다. 새로고침하면 다시 로그인해야 합니다.";route(true);await Promise.all([loadApplications("volunteer",0),loadApplications("donation",0)])}
var callback=new URLSearchParams(location.search),code=callback.get("code"),authError=new URLSearchParams(location.hash.slice(1)).get("error");
if(code){
callback.delete("code");
var cleanUrl=location.pathname+(callback.toString()?"?"+callback.toString():"");
var oauthIntent=(SUPABASE.getAuthIntent&&SUPABASE.getAuthIntent())||"admin";
if(oauthIntent==="member"){window.history.replaceState(null,"",cleanUrl+"#login");route(true);var memberLoginStatus=$("member-login-status");if(memberLoginStatus)memberLoginStatus.textContent="소셜 로그인 확인 중…"}
else{window.history.replaceState(null,"",cleanUrl+"#admin");route(true);status.textContent="소셜 로그인 확인 중…"}
SUPABASE.finishSocialSignIn(code).then(function(result){
var intent=(result&&result.intent)||oauthIntent;
if(intent==="member"){applyMemberSession(result);setMemberNotice("소셜 로그인으로 로그인했습니다.","mypage");window.history.replaceState(null,"",cleanUrl+"#mypage");route(true)}
else return showAdmin();
}).catch(function(error){
console.error("소셜 로그인 실패",error);
if(oauthIntent==="member"){setMemberNotice(error.message||"소셜 로그인에 실패했습니다. 다시 시도해 주세요.","login");window.history.replaceState(null,"",cleanUrl+"#login");route(true)}
else{window.history.replaceState(null,"",cleanUrl+"#admin");route(true);status.textContent=error.message||"소셜 로그인에 실패했습니다."}
});
}
else if(authError){
var failedIntent=(SUPABASE.getAuthIntent&&SUPABASE.getAuthIntent())||"admin";
SUPABASE.cancelGitHubSignIn();
if(failedIntent==="member"){setMemberNotice("소셜 로그인에 실패했습니다. 다시 시도해 주세요.","login");window.history.replaceState(null,"",location.pathname+location.search+"#login");route(true)}
else{window.history.replaceState(null,"",location.pathname+location.search+"#admin");route(true);status.textContent="소셜 로그인에 실패했습니다. 다시 시도해 주세요."}
}
if(SUPABASE.startInvitation(location.hash)){window.history.replaceState(null,"",location.pathname+location.search+"#admin");invite.hidden=false;form.hidden=true;status.textContent="관리자 비밀번호를 설정해 주세요.";route(true);invite.scrollIntoView()}
else if(new URLSearchParams(location.hash.slice(1)).get("type")==="signup"){
var signupIntent=SUPABASE.consumeSignupIntent?SUPABASE.consumeSignupIntent():null;
if(signupIntent==="member"){setMemberNotice("이메일 인증이 완료되었습니다. 회원 로그인에서 로그인해 주세요.","login");window.history.replaceState(null,"",location.pathname+location.search+"#login");route(true)}
else{window.history.replaceState(null,"",location.pathname+location.search+"#admin");status.textContent="이메일 인증 링크가 열렸습니다. 기존 관리자의 승인 후 로그인해 주세요.";route(true)}
}
$("admin-signup-open").addEventListener("click",function(){form.hidden=true;signup.hidden=false;status.textContent=""});
$("admin-signup-back").addEventListener("click",function(){signup.hidden=true;form.hidden=false;status.textContent="";$("signup-password").value="";$("signup-confirm").value=""});
signup.addEventListener("submit",async function(event){event.preventDefault();var password=$("signup-password"),confirm=$("signup-confirm"),button=$("signup-submit");if(password.value.length<12||password.value!==confirm.value||!$("signup-consent").checked){status.textContent="비밀번호와 개인정보 동의를 확인해 주세요.";return}button.disabled=true;status.textContent="가입 요청 중…";try{await SUPABASE.signUpAdmin($("signup-email").value.trim(),password.value);signup.hidden=true;form.hidden=false;status.textContent="가입 요청이 처리되었습니다. 인증 메일을 확인하고 기존 관리자에게 승인을 요청해 주세요."}catch(error){console.error("관리자 가입 요청 실패",error);status.textContent=error.message||"가입 요청을 보내지 못했습니다. 연결 상태를 확인해 주세요."}finally{password.value="";confirm.value="";button.disabled=false}});
invite.addEventListener("submit",async function(event){event.preventDefault();var password=$("invite-password"),confirm=$("invite-confirm"),button=$("invite-submit");if(password.value.length<12||password.value!==confirm.value){status.textContent="12자 이상의 비밀번호와 확인 값이 일치하는지 확인해 주세요.";return}button.disabled=true;status.textContent="비밀번호 설정 중…";try{await SUPABASE.finishInvitation(password.value);invite.hidden=true;form.hidden=false;status.textContent="비밀번호가 설정되었습니다. 관리자 계정으로 로그인해 주세요."}catch(error){console.error("비밀번호 설정 실패",error);status.textContent="비밀번호를 설정하지 못했습니다. 링크와 연결 상태를 확인해 주세요."}finally{password.value="";confirm.value="";button.disabled=false}});
github.addEventListener("click",async function(){github.disabled=true;status.textContent="GitHub 로그인으로 이동 중…";try{window.location.assign(await SUPABASE.startGitHubSignIn())}catch(error){console.error("GitHub 로그인 시작 실패",error);status.textContent="GitHub 로그인을 시작하지 못했습니다. 다시 시도해 주세요.";github.disabled=false}});
google.addEventListener("click",async function(){google.disabled=true;status.textContent="Google 로그인으로 이동 중…";try{window.location.assign(await SUPABASE.startGoogleSignIn())}catch(error){console.error("Google 로그인 시작 실패",error);status.textContent="Google 로그인을 시작하지 못했습니다. 다시 시도해 주세요.";google.disabled=false}});
form.addEventListener("submit",async function(event){event.preventDefault();submit.disabled=true;status.textContent="로그인 중…";try{await SUPABASE.signIn($("admin-email").value.trim(),$("admin-password").value);await showAdmin()}catch(error){console.error("관리자 로그인 실패",error);status.textContent=error.message||"로그인하지 못했습니다."}finally{$("admin-password").value="";submit.disabled=false}});
logout.addEventListener("click",async function(){logout.disabled=true;try{await SUPABASE.signOut();status.textContent="로그아웃했습니다."}catch(error){console.error("로그아웃 실패",error);status.textContent="서버 로그아웃을 확인하지 못했습니다. 다시 로그인하려면 페이지를 새로고침해 주세요."}finally{var adminTag=document.querySelector(".logo .tag");if(adminTag)adminTag.remove();ADMIN=false;["volunteer","donation"].forEach(function(kind){var state=APPLICATIONS[kind];state.rows=[];state.page=0;state.error="";state.loading=false;state.generation=(state.generation||0)+1});form.hidden=false;logout.hidden=true;logout.disabled=false;route(true)}});
}

function memberShell(title,desc,body){return '<div class="pg member-pg"><p class="member-eyebrow">일반 회원</p><h1>'+title+'</h1><div class="d">'+desc+'</div><section id="member-panel" class="member-panel" aria-label="'+title+'">'+body+'</section></div>'}
function setMemberNotice(text,routeName){MEMBER.notice=text;MEMBER.noticeRoute=routeName||"login"}
function memberNoticeHtml(k){if(!MEMBER.notice||(MEMBER.noticeRoute&&MEMBER.noticeRoute!==k))return "";return '<p class="note member-notice" role="status">'+E(MEMBER.notice)+'</p>'}
function memberOAuthButtons(){return '<div class="member-divider"><span>소셜 계정으로 계속하기</span></div><button class="btn s member-social" type="button" data-member-oauth="google">Google로 계속하기</button><button class="btn s member-social" type="button" data-member-oauth="kakao">Kakao로 계속하기</button><button class="btn s member-social" type="button" data-member-oauth="github">GitHub로 계속하기</button><p class="file-help member-naver-note">네이버 로그인은 현재 지원하지 않습니다. (추후 지원 예정)</p>'}
function memberLoginHtml(){var notice=memberNoticeHtml("login");var signed=MEMBER.signedIn?'<p class="note" role="status">이미 회원으로 로그인되어 있습니다. <a href="#mypage">마이페이지로 이동</a></p>':"";return memberShell("회원 로그인","커뮤니티 글과 봉사·후원 신청 내역을 확인하는 일반 회원 로그인입니다. 관리자 계정 로그인과는 별도입니다.",notice+signed+'<div class="box member-card"><p class="member-lead">일반 회원 계정으로 로그인하세요. <b>관리자 페이지 로그인과는 별도</b>입니다.</p><form id="member-login-form"><label for="member-login-email">이메일</label><input id="member-login-email" type="email" maxlength="254" autocomplete="username" required><label for="member-login-password">비밀번호</label><input id="member-login-password" type="password" autocomplete="current-password" required><button id="member-login-submit" class="btn s" type="submit">회원 로그인</button><p class="member-status" id="member-login-status" role="status"></p></form>'+memberOAuthButtons()+'<p class="member-switch">아직 회원이 아니신가요? <a href="#signup">회원가입</a></p></div>')}
function memberSignupHtml(){var notice=memberNoticeHtml("signup");return memberShell("회원가입","일반 회원 계정을 만들어 커뮤니티 글 작성, 닉네임 관리, 신청 내역 확인을 이용하세요.",notice+'<div class="box member-card"><p class="member-lead">봉사·후원 신청과 커뮤니티 활동에 사용할 회원 계정을 만듭니다. <b>관리자 계정 가입과는 별도</b>입니다.</p><form id="member-signup-form"><label for="member-signup-nickname">닉네임 (1~30자)</label><input id="member-signup-nickname" type="text" maxlength="30" autocomplete="nickname" placeholder="게시판에 표시할 닉네임" required><label for="member-signup-email">이메일</label><input id="member-signup-email" type="email" maxlength="254" autocomplete="email" required><label for="member-signup-password">비밀번호 (12자 이상)</label><input id="member-signup-password" type="password" minlength="12" autocomplete="new-password" required><label for="member-signup-confirm">비밀번호 확인</label><input id="member-signup-confirm" type="password" minlength="12" autocomplete="new-password" required><details class="intro-details"><summary>개인정보 이용 안내 보기</summary><p>회원 가입과 로그인을 위해 이메일 주소와 닉네임이 <b>미국 소재 Supabase</b>(클라우드 데이터베이스)에 저장됩니다.</p><p>회원 탈퇴나 정보 삭제를 원하시면 기관(전화 <a class="tel-link" href="tel:0417355309">041-735-5309</a>)으로 문의해 주세요. 담당자 확인 후 삭제 처리합니다.</p></details><label class="admin-consent"><input id="member-signup-consent" type="checkbox" required> 이메일과 닉네임이 미국 소재 Supabase에 저장되고 회원 기능 제공을 위해 이용되는 것에 동의합니다. (필수)</label><button id="member-signup-submit" class="btn s" type="submit">회원가입</button><p class="member-status" id="member-signup-status" role="status"></p></form>'+memberOAuthButtons()+'<p class="member-switch">이미 회원이신가요? <a href="#login">로그인</a></p></div>')}
function memberBoardName(b){return T[b]||b||""}
function memberProfileHtml(){
if(MEMBER.profileError)return '<p class="note" role="status">'+E(MEMBER.profileError)+'</p>';
if(MEMBER.loading&&!MEMBER.nicknameLoaded)return '<p class="sub" role="status">불러오는 중…</p>';
var current=MEMBER.nicknameLoaded?MEMBER.nickname:(MEMBER.profile&&MEMBER.profile.nickname)||"";
return '<form id="member-nickname-form" class="member-nickname-form"><label for="member-nickname">닉네임 (1~30자)</label><div class="member-nickname-row"><input id="member-nickname" type="text" maxlength="30" autocomplete="nickname" value="'+E(current)+'" placeholder="닉네임을 입력해 주세요" required><button id="member-nickname-submit" class="btn s" type="submit">닉네임 저장</button></div><p class="file-help">커뮤니티 게시판 글쓰기 작성자에 이 닉네임이 자동으로 입력됩니다.</p><p class="member-status" id="member-nickname-status" role="status"></p></form>';
}
function memberMyPostsHtml(){
if(MEMBER.postsError)return '<p class="note" role="status">'+E(MEMBER.postsError)+'</p>';
if(MEMBER.loading&&MEMBER.posts===null)return '<p class="sub" role="status">불러오는 중…</p>';
var list=MEMBER.posts||[];
if(!list.length)return '<p class="sub">아직 작성한 커뮤니티 글이 없습니다.</p>';
return '<div class="wrap"><table><thead><tr><th scope="col">게시판</th><th scope="col">제목</th><th scope="col">작성일</th><th scope="col">관리</th></tr></thead><tbody>'+list.map(function(x){return '<tr><td>'+E(memberBoardName(x.b))+'</td><td><button type="button" class="post-link" data-post-id="'+E(x.id)+'" data-post-board="'+E(x.b)+'">'+E(x.t)+'</button></td><td>'+E(x.d||"")+'</td><td><button class="btn s danger" type="button" data-member-delete-post="'+E(x.id)+'" aria-label="글 삭제">삭제</button></td></tr>'}).join("")+'</tbody></table></div>';
}
function memberApplicationsHtml(){
if(MEMBER.appsError)return '<p class="note" role="status">'+E(MEMBER.appsError)+'</p>';
if(MEMBER.loading&&MEMBER.applications===null)return '<p class="sub" role="status">불러오는 중…</p>';
var list=MEMBER.applications||[];
if(!list.length)return '<p class="sub">온라인으로 접수한 봉사·후원 신청 내역이 없습니다. 로그인하지 않고 신청한 내역은 여기에 표시되지 않습니다.</p>';
return '<div class="wrap"><table><thead><tr><th scope="col">접수일</th><th scope="col">구분</th><th scope="col">신청 내용</th><th scope="col">상태</th></tr></thead><tbody>'+list.map(function(x){var kind=x.kind==="volunteer"?"봉사":"후원",detail=String(x.category||"");if(x.kind==="volunteer"&&x.people)detail+=" · "+x.people+"명";if(x.preferred_date)detail+=" · "+x.preferred_date;if(x.message)detail+=" · "+x.message;return '<tr><td>'+E(String(x.created_at||"").slice(0,10))+'</td><td>'+E(kind)+'</td><td>'+E(detail)+'</td><td>'+E(x.status||"")+'</td></tr>'}).join("")+'</tbody></table></div>';
}
function memberMypageHtml(){
var notice=memberNoticeHtml("mypage");
if(!MEMBER.signedIn)return memberShell("마이페이지","로그인한 회원의 글과 신청 내역, 닉네임을 관리하는 페이지입니다.",notice+'<div class="box member-card"><p class="member-lead">마이페이지는 로그인한 일반 회원만 이용할 수 있습니다.</p><p class="member-switch"><a class="btn s" href="#login">회원 로그인</a> <a class="btn s" href="#signup">회원가입</a></p></div>');
var status=MEMBER.status?('<p class="member-status" id="member-mypage-status" role="status">'+E(MEMBER.status)+'</p>'):'<p class="member-status" id="member-mypage-status" role="status"></p>';
MEMBER.status="";
return memberShell("마이페이지","로그인한 회원의 닉네임, 내가 쓴 커뮤니티 글, 봉사·후원 신청 내역을 확인할 수 있습니다.",notice+'<div class="box member-card member-mypage"><div class="member-mypage-head"><p class="member-lead">회원으로 로그인되어 있습니다. 새로고침하면 로그인 정보가 초기화되므로 다시 로그인해 주세요.</p><div class="member-actions"><button class="btn s" type="button" data-member-refresh>새로고침</button><button class="btn s danger" type="button" data-member-logout>로그아웃</button></div></div>'+status+'<section class="member-section"><h2>닉네임</h2>'+memberProfileHtml()+'</section><section class="member-section"><h2>내가 쓴 커뮤니티 글</h2>'+memberMyPostsHtml()+'</section><section class="member-section"><h2>봉사·후원 신청 내역</h2>'+memberApplicationsHtml()+'</section></div>');
}
function renderMemberPage(k){if(k==="login")return memberLoginHtml();if(k==="signup")return memberSignupHtml();return memberMypageHtml()}
function renderAuthNav(){var nav=$("auth-nav");if(!nav)return;if(MEMBER.signedIn){nav.innerHTML='<a href="#mypage">마이페이지</a><button type="button" data-member-logout>로그아웃</button>'}else{nav.innerHTML='<a href="#login">로그인</a><a class="auth-signup" href="#signup">회원가입</a>'}}
function refreshMemberView(){if(MEMBER_PAGES.indexOf(CUR)<0||!$("app"))return;$("app").innerHTML=renderMemberPage(CUR)}
function goRoute(hash,keep){if(location.hash===hash)route(keep===true);else location.hash=hash}
function resetMemberState(){MEMBER.notice="";MEMBER.noticeRoute="";MEMBER.signedIn=false;MEMBER.isAdmin=false;MEMBER.nickname="";MEMBER.nicknameLoaded=false;MEMBER.nicknameLoading=false;MEMBER.posts=null;MEMBER.applications=null;MEMBER.profile=null;MEMBER.profileError="";MEMBER.postsError="";MEMBER.appsError="";MEMBER.loaded=false;MEMBER.loading=false}
function resetAdminUi(message){ADMIN=false;["volunteer","donation"].forEach(function(kind){var state=APPLICATIONS[kind];state.rows=[];state.page=0;state.error="";state.loading=false;state.generation=(state.generation||0)+1});var actions=$("admin-actions"),logout=$("admin-logout"),form=$("admin-login"),signup=$("admin-signup"),invite=$("admin-invite"),status=$("admin-status"),tag=document.querySelector(".logo .tag");if(actions)actions.hidden=true;if(logout){logout.hidden=true;logout.disabled=false}if(form)form.hidden=false;if(signup)signup.hidden=true;if(invite)invite.hidden=true;if(tag)tag.remove();if(message&&status)status.textContent=message}
function applyMemberSession(result){if(ADMIN)resetAdminUi("일반 회원 세션으로 전환되었습니다. 관리자 메뉴를 사용하려면 다시 로그인해 주세요.");MEMBER.signedIn=true;MEMBER.isAdmin=!!(result&&result.isAdmin);MEMBER.nickname=(result&&result.nickname)?String(result.nickname):"";MEMBER.nicknameLoaded=!!MEMBER.nickname;MEMBER.nicknameLoading=false;MEMBER.posts=null;MEMBER.applications=null;MEMBER.profile=null;MEMBER.profileError="";MEMBER.postsError="";MEMBER.appsError="";MEMBER.loaded=false;MEMBER.loading=false;renderAuthNav()}
function memberLoadError(error,label){if(error&&(error.status===400||error.status===404))return label+'을 불러오지 못했습니다. 회원 기능 설정이 아직 완료되지 않았을 수 있습니다. 관리자에게 문의해 주세요.';if(error&&(error.status===401||error.status===403))return '로그인이 만료되었거나 권한이 없습니다. 다시 로그인해 주세요.';return label+'을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
async function loadMemberData(force){
if(!SUPABASE||!MEMBER.signedIn||MEMBER.loading)return;
if(MEMBER.loaded&&!force)return;
MEMBER.loading=true;MEMBER.loaded=false;MEMBER.postsError="";MEMBER.appsError="";MEMBER.profileError="";
refreshMemberView();
var results=await Promise.all([
SUPABASE.listMyPosts().then(function(rows){return {rows:rows}},function(error){return {error:error}}),
SUPABASE.listMyApplications().then(function(rows){return {rows:rows}},function(error){return {error:error}}),
SUPABASE.getMyProfile().then(function(profile){return {profile:profile}},function(error){return {error:error}})
]);
if(!MEMBER.signedIn)return;
MEMBER.loading=false;MEMBER.loaded=true;
if(results[0].error){console.error("내 글 조회 실패",results[0].error);MEMBER.posts=null;MEMBER.postsError=memberLoadError(results[0].error,"작성한 글")}else MEMBER.posts=Array.isArray(results[0].rows)?results[0].rows:[];
if(results[1].error){console.error("신청 내역 조회 실패",results[1].error);MEMBER.applications=null;MEMBER.appsError=memberLoadError(results[1].error,"신청 내역")}else MEMBER.applications=Array.isArray(results[1].rows)?results[1].rows:[];
if(results[2].error){console.error("닉네임 조회 실패",results[2].error);MEMBER.profile=null;MEMBER.profileError=memberLoadError(results[2].error,"닉네임 정보")}else{MEMBER.profile=results[2].profile||null;MEMBER.nickname=MEMBER.profile&&MEMBER.profile.nickname?String(MEMBER.profile.nickname):(MEMBER.nickname||"");MEMBER.nicknameLoaded=true}
refreshMemberView();
}
async function ensureMemberNickname(){
if(!SUPABASE||!MEMBER.signedIn||MEMBER.nicknameLoaded||MEMBER.nicknameLoading)return;
MEMBER.nicknameLoading=true;
try{var profile=await SUPABASE.getMyProfile();if(profile&&profile.nickname){MEMBER.nickname=String(profile.nickname);MEMBER.profile=profile;MEMBER.profileError=""}MEMBER.nicknameLoaded=true}
catch(error){console.error("닉네임 불러오기 실패",error)}
finally{MEMBER.nicknameLoading=false}
var input=$("wn");if(input&&!input.value&&MEMBER.nickname&&MEMBER.signedIn&&!ADMIN)input.value=MEMBER.nickname;
}
async function memberLoginSubmit(){
var status=$("member-login-status"),button=$("member-login-submit"),emailInput=$("member-login-email"),passwordInput=$("member-login-password");
if(!SUPABASE){if(status)status.textContent="로그인 서비스에 연결되지 않았습니다.";return}
var email=emailInput?emailInput.value.trim():"",password=passwordInput?passwordInput.value:"";
if(!email||!password){if(status)status.textContent="이메일과 비밀번호를 입력해 주세요.";return}
if(button)button.disabled=true;if(status)status.textContent="로그인 중…";
try{var result=await SUPABASE.signInMember(email,password);applyMemberSession(result);setMemberNotice("회원으로 로그인했습니다.","mypage");goRoute("#mypage",true)}
catch(error){console.error("회원 로그인 실패",error);if(status)status.textContent=error.message||"로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.";if(button)button.disabled=false;if(passwordInput)passwordInput.value=""}
}
async function memberSignupSubmit(){
var status=$("member-signup-status"),button=$("member-signup-submit"),nicknameInput=$("member-signup-nickname"),emailInput=$("member-signup-email"),passwordInput=$("member-signup-password"),confirmInput=$("member-signup-confirm"),consent=$("member-signup-consent");
if(!SUPABASE){if(status)status.textContent="가입 서비스에 연결되지 않았습니다.";return}
var nickname=nicknameInput?nicknameInput.value.trim():"",email=emailInput?emailInput.value.trim():"",password=passwordInput?passwordInput.value:"",confirm=confirmInput?confirmInput.value:"";
if(nickname.length<1||nickname.length>30){if(status)status.textContent="닉네임은 1자 이상 30자 이하로 입력해 주세요.";return}
if(!email||password.length<12||password!==confirm){if(status)status.textContent="이메일과 12자 이상의 비밀번호, 비밀번호 확인 값을 확인해 주세요.";return}
if(!consent||!consent.checked){if(status)status.textContent="개인정보 이용 안내를 확인하고 동의해 주세요.";return}
if(button)button.disabled=true;if(status)status.textContent="가입 처리 중…";
try{var result=await SUPABASE.signUpMember(email,password,nickname);if(passwordInput)passwordInput.value="";if(confirmInput)confirmInput.value="";
if(result&&result.signedIn){applyMemberSession({isAdmin:result.isAdmin,nickname:result.nickname||nickname});setMemberNotice("회원가입이 완료되었습니다. 닉네임은 마이페이지에서 바꿀 수 있습니다.","mypage");goRoute("#mypage",true)}
else{setMemberNotice("가입 요청이 접수되었습니다. 이메일로 받은 인증 링크를 확인한 뒤 회원 로그인으로 로그인해 주세요.","login");goRoute("#login",true)}}
catch(error){console.error("회원가입 실패",error);if(status)status.textContent=(error&&error.status===422)?"가입하지 못했습니다. 이미 가입된 이메일이거나 비밀번호 조건(12자 이상)을 확인해 주세요.":(error&&error.message)||"회원가입을 하지 못했습니다. 잠시 후 다시 시도해 주세요."}
finally{if(button)button.disabled=false}
}
async function memberNicknameSubmit(){
var status=$("member-nickname-status"),button=$("member-nickname-submit"),input=$("member-nickname");
if(!SUPABASE||!MEMBER.signedIn){if(status)status.textContent="로그인이 필요합니다.";return}
var value=input?input.value.trim():"";
if(value.length<1||value.length>30){if(status)status.textContent="닉네임은 1자 이상 30자 이하로 입력해 주세요.";return}
if(button)button.disabled=true;if(status)status.textContent="저장 중…";
try{var saved=await SUPABASE.updateMyNickname(value);MEMBER.nickname=saved&&saved.nickname?String(saved.nickname):value;MEMBER.nicknameLoaded=true;if(MEMBER.profile)MEMBER.profile.nickname=MEMBER.nickname;if(input)input.value=MEMBER.nickname;if(status)status.textContent="닉네임이 저장되었습니다."}
catch(error){console.error("닉네임 저장 실패",error);if(status)status.textContent=(error&&error.status===400)?"닉네임은 1자 이상 30자 이하로 입력해 주세요.":(error&&error.message)||"닉네임을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요."}
finally{if(button)button.disabled=false}
}
async function memberLogout(button){
if(!SUPABASE)return;
if(button)button.disabled=true;
try{await SUPABASE.signOut()}catch(error){console.error("로그아웃 실패",error)}
resetMemberState();setMemberNotice("로그아웃되었습니다.","login");renderAuthNav();
var current=(location.hash||"").slice(1);
if(current==="mypage"||current==="login")goRoute("#login",true);else route(true);
}
async function startMemberOAuth(provider,button){
var status=$("member-login-status")||$("member-signup-status");
if(!SUPABASE){if(status)status.textContent="로그인 서비스에 연결되지 않았습니다.";return}
var names={google:"Google",kakao:"Kakao",github:"GitHub"},name=names[provider]||"소셜";
if(button)button.disabled=true;if(status)status.textContent=name+" 로그인으로 이동 중…";
try{var url=provider==="google"?await SUPABASE.startMemberGoogleSignIn():provider==="kakao"?await SUPABASE.startMemberKakaoSignIn():await SUPABASE.startMemberGitHubSignIn();window.location.assign(url)}
catch(error){console.error("소셜 로그인 시작 실패",error);if(status)status.textContent=name+" 로그인을 시작하지 못했습니다. 다시 시도해 주세요.";if(button)button.disabled=false}
}
async function deleteMemberPost(button){
if(!SUPABASE||!MEMBER.signedIn||!button)return;
var id=button.dataset.memberDeletePost;
if(!id||!/^p[0-9]{13}$/.test(id))return;
if(!window.confirm("이 글을 삭제하시겠습니까? 삭제 후에는 되돌릴 수 없습니다."))return;
button.disabled=true;button.textContent="삭제 중…";
try{await SUPABASE.deleteMyPost(id);MEMBER.posts=(MEMBER.posts||[]).filter(function(x){return x.id!==id});MEMBER.status="글을 삭제했습니다.";refreshMemberView()}
catch(error){console.error("글 삭제 실패",error);button.disabled=false;button.textContent="삭제";var status=$("member-mypage-status");if(status)status.textContent=(error&&error.status===403)?"본인이 작성한 글만 삭제할 수 있습니다.":"글을 삭제하지 못했습니다. 권한과 연결 상태를 확인해 주세요."}
}
function setupMemberAuth(){
document.addEventListener("click",function(event){
var target=event.target&&event.target.closest?event.target:null;if(!target)return;
var logout=target.closest("[data-member-logout]");if(logout){event.preventDefault();memberLogout(logout);return}
var oauth=target.closest("[data-member-oauth]");if(oauth){startMemberOAuth(oauth.dataset.memberOauth,oauth);return}
var remove=target.closest("[data-member-delete-post]");if(remove){deleteMemberPost(remove);return}
var refresh=target.closest("[data-member-refresh]");if(refresh){MEMBER.loaded=false;loadMemberData(true);return}
});
document.addEventListener("submit",function(event){
var form=event.target;if(!form||!form.id)return;
if(form.id==="member-login-form"){event.preventDefault();memberLoginSubmit();return}
if(form.id==="member-signup-form"){event.preventDefault();memberSignupSubmit();return}
if(form.id==="member-nickname-form"){event.preventDefault();memberNicknameSubmit();return}
});
}

setupMemberAuth();renderAuthNav();buildNav();route();if(window.createSupabaseAdapter)setupSupabase();else if(window.claude)init();
