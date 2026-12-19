(function () {
  var form = document.getElementById("guide-form");
  var input = document.getElementById("guide-input");
  var messages = document.getElementById("guide-messages");
  var body = document.getElementById("guide-body");
  var guide = document.getElementById("guide");
  var toggle = guide ? guide.querySelector(".guide-toggle") : null;
  var resetButton = document.getElementById("guide-reset");
  var closeButton = document.getElementById("guide-close");

  function answerFor(question) {
    var q = question;
    // 기부금 영수증 · 연말정산 · 세액공제 (후원보다 먼저 확인)
    if (/영수증|연말정산|세액공제|세금|공제/.test(q)) {
      return {
        text: "후원금품의 연말정산과 세금공제(기부금 영수증)에 관해서는 기관으로 문의해 주세요. 개인정보 제공 및 이용 동의가 필요할 수 있습니다.",
        label: "후원 안내 보기", href: "#donate"
      };
    }
    // 후원 · 기부 · 계좌 · 결연/시설후원
    if (/후원|기부|계좌|결연|물품/.test(q)) {
      return {
        text: "후원 종류는 결연후원과 시설후원이 있습니다. 후원 계좌는 농협 461011-51-006574, 국민 453-01-0336-422, 우리 1005-302-459241입니다. 입금 전 계좌 정보를 기관에 확인해 주세요. 후원 신청은 후원안내 페이지의 후원 신청란에서 작성할 수 있습니다.",
        label: "후원 안내 보기", href: "#donate"
      };
    }
    // 봉사 (종류 · 신청 · 단체/인원)
    if (/봉사/.test(q)) {
      return {
        text: "봉사 종류는 노력봉사(청소·환경미화), 학습봉사(학습프로그램 지원), 기타봉사(체육·음악활동 지원)가 있습니다. 봉사 신청 페이지에서 이름·연락처·희망 날짜·인원(1~100명)·분야를 입력해 신청해 주세요. 단체 봉사도 신청서에 인원을 적어 주시고, 세부 일정은 전화로 문의해 주세요. 신청 후 담당자가 연락드립니다.",
        label: "봉사 신청 보기", href: "#volunteer"
      };
    }
    // 오시는 길 · 주소 · 위치
    if (/주소|위치|오시는|찾아|어디|길|지도|약도/.test(q)) {
      return {
        text: "논산애육원 주소는 충청남도 논산시 득안대로 1363 (강산동 62-7)입니다.",
        label: "시설 안내 보기", href: "#about", map: true
      };
    }
    // 전화 · 팩스 · 연락처
    if (/전화|연락처|번호|팩스/.test(q)) {
      return {
        text: "논산애육원 대표전화는 041-735-5309, 팩스는 041-735-9030입니다.",
        label: "전화하기", href: "tel:0417355309"
      };
    }
    // 회원가입 · 로그인 · 마이페이지 · 닉네임 · 탈퇴
    if (/회원가입|가입/.test(q) && !/관리자/.test(q)) {
      return {
        text: "일반 회원가입은 헤더의 회원가입에서 이메일·닉네임·비밀번호(12자 이상)를 입력해 할 수 있습니다. Google·Kakao·GitHub 소셜 로그인도 이용할 수 있으며, 네이버 로그인은 현재 지원하지 않습니다. 가입하신 회원은 커뮤니티 글 작성, 마이페이지에서 닉네임 변경과 본인이 쓴 글 삭제, 봉사·후원 신청 내역 확인을 이용할 수 있습니다.",
        label: "회원가입 하러 가기", href: "#signup"
      };
    }
    if (/로그인/.test(q) && !/관리자/.test(q)) {
      return {
        text: "일반 회원 로그인은 헤더의 로그인에서 이메일과 비밀번호로 하거나 Google·Kakao·GitHub 소셜 로그인으로 할 수 있습니다. 관리자 로그인과는 별도입니다.",
        label: "회원 로그인 하러 가기", href: "#login"
      };
    }
    if (/마이페이지|닉네임|내가 쓴|내 글|신청 내역|회원 정보/.test(q)) {
      return {
        text: "마이페이지에서는 닉네임을 확인·수정하고, 내가 쓴 커뮤니티 글을 보거나 삭제하고, 봉사·후원 신청 내역(접수일·구분·상태)을 확인할 수 있습니다. 로그인한 회원만 이용할 수 있습니다.",
        label: "마이페이지 보기", href: "#mypage"
      };
    }
    if (/탈퇴|계정.*삭제|회원.*삭제|정보.*삭제/.test(q)) {
      return {
        text: "회원 탈퇴나 개인정보 삭제를 원하시면 기관(041-735-5309)으로 문의해 주세요. 담당자 확인 후 삭제 처리합니다.",
        label: "전화 문의", href: "tel:0417355309"
      };
    }
    if (/회원/.test(q) && !/관리자/.test(q)) {
      return {
        text: "회원가입은 헤더의 회원가입에서, 로그인은 로그인에서 할 수 있습니다. 로그인한 회원은 마이페이지에서 닉네임 변경, 내가 쓴 커뮤니티 글 확인·삭제, 봉사·후원 신청 내역 확인을 이용할 수 있습니다.",
        label: "회원 로그인 하러 가기", href: "#login"
      };
    }
    if (/관리자/.test(q)) {
      return {
        text: "관리자 페이지는 일반 회원 메뉴와 분리되어 있습니다. 관리자 계정은 기관 담당자의 승인을 거쳐 발급되며, 자세한 사항은 기관(041-735-5309)으로 문의해 주세요.",
        label: "전화 문의", href: "tel:0417355309"
      };
    }
    // 시설소개 · 연혁 · 설립연도
    if (/시설\s?소개|시설\s?안내|시설\s?정보|연혁|설립|1958|아동양육|법인|기관\s?소개|역사|^시설(\s*$|은|이|에 대해|은 어떤|어때|알려)/.test(q)) {
      return {
        text: "사회복지법인 논산애육원은 충청남도 논산시에 있는 아동양육시설입니다. 1958년 3월 3일 논산영아원으로 개설되었고, 시설소개 페이지에서 설립 목적·시설 안내·연혁을 확인할 수 있습니다.",
        label: "시설소개 보기", href: "#about"
      };
    }
    // 원장님 말씀
    if (/원장|인사말|말씀/.test(q)) {
      return {
        text: "원장님 말씀은 기관소개 > 원장님 말씀 페이지에서 확인하실 수 있습니다.",
        label: "원장님 말씀 보기", href: "#greeting"
      };
    }
    // 프로그램 · 행사
    if (/프로그램|행사|활동/.test(q)) {
      return {
        text: "프로그램 페이지에서 아이들의 성장 활동 게시글을 확인할 수 있습니다.",
        label: "프로그램 보기", href: "#program"
      };
    }
    // 급식 · 식단
    if (/급식|식단|메뉴|밥/.test(q)) {
      return {
        text: "급식소식 페이지에서 이번 주 식단 등 급식 게시글을 확인할 수 있습니다.",
        label: "급식소식 보기", href: "#meal"
      };
    }
    // 영양교육
    if (/영양/.test(q)) {
      return {
        text: "영양교육 페이지에서 아이들의 건강한 식습관을 위한 영양교육 자료를 확인할 수 있습니다.",
        label: "영양교육 보기", href: "#nutrition"
      };
    }
    // 갤러리
    if (/갤러리|사진|앨범/.test(q)) {
      return {
        text: "갤러리 페이지에서 아이들의 일상을 사진으로 확인하실 수 있습니다.",
        label: "갤러리 보기", href: "#gallery"
      };
    }
    // 공지사항 · 시설공고 · 소식지 · 기타자료
    if (/공지/.test(q)) {
      return {
        text: "공지사항 페이지에서 애육원의 주요 소식을 확인할 수 있습니다.",
        label: "공지사항 보기", href: "#notice"
      };
    }
    if (/공고|입찰|채용/.test(q)) {
      return {
        text: "시설공고 페이지에서 입찰·채용·운영 관련 시설 공고를 확인할 수 있습니다.",
        label: "시설공고 보기", href: "#announce"
      };
    }
    if (/소식지|뉴스레터/.test(q)) {
      return {
        text: "소식지 페이지에서 분기별 소식지를 확인할 수 있습니다.",
        label: "소식지 보기", href: "#newsletter"
      };
    }
    if (/기타자료|서식|규정|자료/.test(q)) {
      return {
        text: "기타자료 페이지에서 서식·규정·운영 자료를 확인할 수 있습니다.",
        label: "기타자료 보기", href: "#archive"
      };
    }
    // 소통마당 · 게시판
    if (/소통|게시판|자유|건의|질문|커뮤니티/.test(q)) {
      return {
        text: "소통마당에는 자유게시판, 건의게시판, 질문게시판이 있습니다. 게시글은 누구나 볼 수 있으니 연락처 등 개인정보는 입력하지 말아 주세요. 로그인한 회원은 마이페이지에서 본인이 쓴 글을 삭제할 수 있습니다.",
        label: "자유게시판 보기", href: "#free"
      };
    }
    // 인사말
    if (/^(안녕|하이|반가|헬로|hello|hi)/i.test(q.trim()) && q.trim().length <= 20) {
      return {
        text: "안녕하세요! 논산애육원 안내 도우미입니다. 후원, 봉사, 오시는 길, 프로그램, 회원가입 등 궁금한 점을 물어보세요.",
        label: "홈으로 가기", href: "#home"
      };
    }
    // 감사 인사
    if (/고마|감사|고맙|thank/i.test(q)) {
      return {
        text: "도움이 되었다니 다행입니다. 더 궁금한 점이 있으면 언제든 물어보세요.",
        label: "전화 문의", href: "tel:0417355309"
      };
    }
    return {
      text: "그 질문은 안내하기 어렵습니다. 후원·계좌, 봉사 신청, 오시는 길, 전화·팩스, 시설소개, 프로그램·급식·갤러리, 공지, 회원가입에 대해 질문하시거나 기관으로 문의해 주세요.",
      label: "041-735-5309 전화하기", href: "tel:0417355309"
    };
  }

  function send(question) {
    question = question.trim();
    if (!question) return;

    var userMessage = document.createElement("div");
    userMessage.className = "guide-message guide-message-user";
    userMessage.textContent = question;
    messages.append(userMessage);

    var answer = answerFor(question);
    var reply = document.createElement("div");
    reply.className = "guide-message guide-message-bot";
    var text = document.createElement("p");
    text.textContent = answer.text;
    var link = document.createElement("a");
    link.href = answer.href;
    link.textContent = answer.label;
    if (answer.href.charAt(0) === "#") {
      link.addEventListener("click", function () { guide.open = false; });
    }
    reply.append(text, link);
    if (answer.map) {
      var address = encodeURIComponent("충청남도 논산시 득안대로 1363");
      var notice = document.createElement("p");
      notice.className = "guide-map-notice";
      notice.textContent = "Google 지도에 IP 주소가 전달될 수 있습니다.";
      var map = document.createElement("iframe");
      map.className = "guide-map";
      map.title = "논산애육원 오시는 길 Google 지도";
      map.src = "https://maps.google.com/maps?q=" + address + "&output=embed";
      map.loading = "lazy";
      map.referrerPolicy = "no-referrer";
      var mapLink = document.createElement("a");
      mapLink.href = "https://www.google.com/maps/search/?api=1&query=" + address;
      mapLink.target = "_blank";
      mapLink.rel = "noopener noreferrer";
      mapLink.textContent = "Google 지도에서 열기";
      reply.append(notice, map, mapLink);
    }
    messages.append(reply);
    input.value = "";
    body.scrollTop = body.scrollHeight;
  }

  function closeGuide() {
    if (!guide) return;
    guide.open = false;
    if (toggle) toggle.focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    send(input.value);
  });
  document.querySelectorAll("[data-guide-question]").forEach(function (button) {
    button.addEventListener("click", function () {
      send(button.dataset.guideQuestion);
      input.focus();
    });
  });
  if (closeButton) {
    closeButton.addEventListener("click", closeGuide);
  }
  if (resetButton) {
    resetButton.addEventListener("click", function () {
      if (!messages) return;
      messages.innerHTML = "";
      input.value = "";
      var resetMessage = document.createElement("div");
      resetMessage.className = "guide-message guide-message-bot";
      resetMessage.textContent = "대화가 초기화되었습니다. 후원, 봉사, 오시는 길, 회원가입 등 궁금한 점을 질문해 주세요.";
      messages.append(resetMessage);
      body.scrollTop = body.scrollHeight;
      input.focus();
    });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && guide && guide.open) {
      event.preventDefault();
      closeGuide();
    }
  });
}());
