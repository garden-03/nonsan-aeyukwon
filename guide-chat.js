(function () {
  var form = document.getElementById("guide-form");
  var input = document.getElementById("guide-input");
  var messages = document.getElementById("guide-messages");
  var body = document.getElementById("guide-body");
  var guide = document.getElementById("guide");

  function answerFor(question) {
    if (/후원|기부|계좌|물품/.test(question)) {
      return {
        text: "후원 안내에서 후원 종류와 계좌를 확인하고, 후원 신청란을 작성해 주세요. 계좌 정보는 입금 전에 기관에 확인해 주세요.",
        label: "후원 안내 보기", href: "#donate"
      };
    }
    if (/봉사/.test(question)) {
      return {
        text: "봉사 신청 페이지에서 신청 내용을 작성해 주세요. 신청 후 담당자가 연락드립니다.",
        label: "봉사 신청 보기", href: "#volunteer"
      };
    }
    if (/주소|위치|오시는|찾아|어디|길/.test(question)) {
      return {
        text: "논산애육원 주소는 충청남도 논산시 득안대로 1363 (강산동 62-7)입니다.",
        label: "시설 안내 보기", href: "#about", map: true
      };
    }
    if (/전화|연락처/.test(question)) {
      return {
        text: "논산애육원 대표전화는 041-735-5309입니다.",
        label: "전화하기", href: "tel:0417355309"
      };
    }
    return {
      text: "이 질문은 안내하기 어렵습니다. 후원, 봉사, 위치, 전화번호를 질문하시거나 기관으로 문의해 주세요.",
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
}());
